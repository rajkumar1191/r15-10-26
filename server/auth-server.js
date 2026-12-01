// Auth server for the student app (Module 12).
//
//   npm run server        -> json-server data API on :3000
//   npm run auth-server   -> this server on :4000
//   npm run dev           -> Vite on :5173, proxies /api/* to this server
//
// Endpoints
//   POST /api/auth/login    { username, password } -> { accessToken, user }
//                           + sets the refresh token as an httpOnly cookie
//   POST /api/auth/refresh  (uses the cookie)      -> new { accessToken, user }
//   POST /api/auth/logout   revokes the refresh token, clears the cookie
//   GET  /api/auth/me       (Bearer token)         -> { user }
//   *    /api/students...   checks the token + role, then forwards to json-server
//
// Plain Node "http" (no Express) so there are no extra packages to install.

import http from "node:http";
import crypto from "node:crypto";
import { signJwt, verifyJwt } from "./jwt.js";
import {
  findUserById,
  findUserByUsername,
  toPublicUser,
  verifyPassword,
} from "./users.js";

const PORT = 4000;
const DATA_API = "http://localhost:3000"; // json-server

// Secrets come from environment variables in real apps; never commit them.
const ACCESS_SECRET = process.env.ACCESS_SECRET ?? "dev-access-secret";
const REFRESH_SECRET = process.env.REFRESH_SECRET ?? "dev-refresh-secret";

const ACCESS_TOKEN_TTL = 2 * 60; // 2 minutes (short so you can see refresh happen)
const REFRESH_TOKEN_TTL = 30 * 60; // 30 minutes = max session without activity

// Refresh tokens that are still valid (by their unique id "jti").
// Logout and refresh remove the old one, so a stolen/used token stops working.
const activeRefreshTokens = new Set();

// Authorization: which roles may use which HTTP methods on /api/students
const STUDENT_API_ROLES = {
  GET: ["admin", "teacher", "student"],
  POST: ["admin", "teacher"],
  PUT: ["admin", "teacher"],
  PATCH: ["admin", "teacher"],
  DELETE: ["admin"],
};

// ---------------------------------------------------------------- helpers

const sendJson = (res, status, data, headers = {}) => {
  res.writeHead(status, { "Content-Type": "application/json", ...headers });
  res.end(data === undefined ? "" : JSON.stringify(data));
};

const readBody = async (req) => {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
};

const parseCookies = (header = "") =>
  Object.fromEntries(
    header
      .split(";")
      .map((cookie) => cookie.trim().split("="))
      .filter(([name]) => name)
      .map(([name, ...value]) => [name, decodeURIComponent(value.join("="))]),
  );

// httpOnly  -> JavaScript in the browser cannot read it (safe from XSS)
// SameSite  -> not sent with requests started by other sites (CSRF protection)
// Path      -> only sent to /api/auth/*, not to every request
// In production also add "Secure" (HTTPS only).
const refreshCookie = (token, maxAge) =>
  `refreshToken=${token}; HttpOnly; SameSite=Strict; Path=/api/auth; Max-Age=${maxAge}`;

const issueTokens = (res, user) => {
  const accessToken = signJwt(
    { sub: String(user.id), username: user.username, name: user.name, role: user.role },
    ACCESS_SECRET,
    ACCESS_TOKEN_TTL,
  );

  const jti = crypto.randomUUID();
  const refreshToken = signJwt({ sub: String(user.id), jti }, REFRESH_SECRET, REFRESH_TOKEN_TTL);
  activeRefreshTokens.add(jti);

  sendJson(
    res,
    200,
    { accessToken, user: toPublicUser(user) },
    { "Set-Cookie": refreshCookie(refreshToken, REFRESH_TOKEN_TTL) },
  );
};

// Authentication: read "Authorization: Bearer <token>" and verify it
const authenticate = (req) => {
  const [scheme, token] = (req.headers.authorization ?? "").split(" ");
  if (scheme !== "Bearer" || !token) throw new Error("Missing access token");
  return verifyJwt(token, ACCESS_SECRET);
};

// ----------------------------------------------------------------- routes

async function handleLogin(req, res) {
  let body;
  try {
    body = JSON.parse(await readBody(req));
  } catch {
    return sendJson(res, 400, { message: "Invalid JSON" });
  }

  const user = findUserByUsername(body.username);
  // Same message for "no such user" and "wrong password": don't reveal
  // which usernames exist.
  if (!user || !verifyPassword(String(body.password ?? ""), user.password)) {
    return sendJson(res, 401, { message: "Invalid username or password" });
  }
  issueTokens(res, user);
}

function handleRefresh(req, res) {
  const token = parseCookies(req.headers.cookie).refreshToken;
  try {
    const claims = verifyJwt(token, REFRESH_SECRET);
    if (!activeRefreshTokens.has(claims.jti)) throw new Error("Token revoked");

    // Rotation: each refresh token can be used only once
    activeRefreshTokens.delete(claims.jti);

    const user = findUserById(claims.sub);
    if (!user) throw new Error("User not found");
    issueTokens(res, user);
  } catch (error) {
    sendJson(
      res,
      401,
      { message: `Session expired (${error.message})` },
      { "Set-Cookie": refreshCookie("", 0) },
    );
  }
}

function handleLogout(req, res) {
  const token = parseCookies(req.headers.cookie).refreshToken;
  try {
    activeRefreshTokens.delete(verifyJwt(token, REFRESH_SECRET).jti);
  } catch {
    // already invalid - nothing to revoke
  }
  res.writeHead(204, { "Set-Cookie": refreshCookie("", 0) });
  res.end();
}

function handleMe(req, res) {
  try {
    const claims = authenticate(req);
    const user = findUserById(claims.sub);
    if (!user) return sendJson(res, 401, { message: "User not found" });
    sendJson(res, 200, { user: toPublicUser(user) });
  } catch (error) {
    sendJson(res, 401, { message: error.message });
  }
}

async function handleStudents(req, res) {
  // 401 Unauthorized = "who are you?" (no / invalid / expired token)
  let claims;
  try {
    claims = authenticate(req);
  } catch (error) {
    return sendJson(res, 401, { message: error.message });
  }

  // 403 Forbidden = "I know who you are, but you may not do this"
  const allowed = STUDENT_API_ROLES[req.method] ?? [];
  if (!allowed.includes(claims.role)) {
    return sendJson(res, 403, {
      message: `Role "${claims.role}" cannot ${req.method} students`,
    });
  }

  // Forward to json-server (strip the /api prefix)
  try {
    const hasBody = !["GET", "HEAD"].includes(req.method);
    const response = await fetch(DATA_API + req.url.replace(/^\/api/, ""), {
      method: req.method,
      headers: { "Content-Type": "application/json" },
      body: hasBody ? await readBody(req) : undefined,
    });
    res.writeHead(response.status, {
      "Content-Type": response.headers.get("content-type") ?? "application/json",
    });
    res.end(await response.text());
  } catch {
    sendJson(res, 502, {
      message: "Data API not reachable - is json-server running on port 3000?",
    });
  }
}

// ----------------------------------------------------------------- server

const server = http.createServer(async (req, res) => {
  const path = req.url.split("?")[0];

  try {
    if (req.method === "POST" && path === "/api/auth/login") return await handleLogin(req, res);
    if (req.method === "POST" && path === "/api/auth/refresh") return handleRefresh(req, res);
    if (req.method === "POST" && path === "/api/auth/logout") return handleLogout(req, res);
    if (req.method === "GET" && path === "/api/auth/me") return handleMe(req, res);
    if (path === "/api/students" || path.startsWith("/api/students/")) {
      return await handleStudents(req, res);
    }
    sendJson(res, 404, { message: "Not found" });
  } catch (error) {
    console.error(error);
    sendJson(res, 500, { message: "Server error" });
  }
});

server.listen(PORT, () => {
  console.log(`Auth server on http://localhost:${PORT}`);
  console.log("Demo users: admin/admin123, teacher/teacher123, student/student123");
});

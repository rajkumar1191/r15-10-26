import crypto from "node:crypto";

// A JWT is three base64url parts joined with dots:
//
//   header.payload.signature
//   {"alg":"HS256","typ":"JWT"} . {"sub":"1","role":"admin","exp":...} . HMAC
//
// - header + payload are only ENCODED, not encrypted: anyone can read them.
//   Never put passwords or secrets in a JWT.
// - signature = HMAC-SHA256(header.payload, secret). Only the server knows the
//   secret, so a client cannot change the payload (e.g. role) without
//   breaking the signature.
//
// Written by hand here so you can see how it works. In real projects use a
// library such as "jsonwebtoken" or "jose".

const encode = (object) => Buffer.from(JSON.stringify(object)).toString("base64url");
const decode = (part) => JSON.parse(Buffer.from(part, "base64url").toString("utf8"));

const sign = (data, secret) =>
  crypto.createHmac("sha256", secret).update(data).digest();

export function signJwt(payload, secret, expiresInSeconds) {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: "HS256", typ: "JWT" };
  const body = { ...payload, iat: now, exp: now + expiresInSeconds };

  const data = `${encode(header)}.${encode(body)}`;
  return `${data}.${sign(data, secret).toString("base64url")}`;
}

export function verifyJwt(token, secret) {
  const parts = typeof token === "string" ? token.split(".") : [];
  if (parts.length !== 3) throw new Error("Malformed token");

  const [header, payload, signature] = parts;
  if (decode(header).alg !== "HS256") throw new Error("Unsupported algorithm");

  // Recalculate the signature and compare (timing-safe comparison)
  const expected = sign(`${header}.${payload}`, secret);
  const actual = Buffer.from(signature, "base64url");
  if (
    actual.length !== expected.length ||
    !crypto.timingSafeEqual(actual, expected)
  ) {
    throw new Error("Invalid signature");
  }

  const claims = decode(payload);
  if (claims.exp <= Math.floor(Date.now() / 1000)) {
    throw new Error("Token expired");
  }
  return claims;
}

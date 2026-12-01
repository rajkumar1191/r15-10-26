import api, { refreshAccessToken } from "./api";
import { clearAccessToken, setAccessToken } from "../auth/tokenStore";

// Login: send credentials, keep the access token in memory.
// The server also sets the refresh token cookie (we never touch it).
export async function login(username, password) {
  const { data } = await api.post("/auth/login", { username, password });
  setAccessToken(data.accessToken);
  return data.user;
}

// Session restore on page load: if a valid refresh cookie exists we get a new
// access token and the user, without asking for the password again.
export async function restoreSession() {
  const data = await refreshAccessToken();
  return data.user;
}

// Logout: the server revokes the refresh token and clears the cookie;
// we forget the access token.
export async function logout() {
  try {
    await api.post("/auth/logout");
  } finally {
    clearAccessToken();
  }
}

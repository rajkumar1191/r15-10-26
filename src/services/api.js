import axios from "axios";
import {
  getAccessToken,
  notifySessionExpired,
  setAccessToken,
} from "../auth/tokenStore";

// "/api" is proxied by Vite to the auth server on :4000 (see vite.config.js),
// so the browser sees one origin and the refresh cookie just works.
const api = axios.create({
  baseURL: "/api",
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor: attach the access token to every request
//   Authorization: Bearer eyJhbGciOi...
api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Get a new access token using the httpOnly refresh cookie.
// If several requests fail at the same moment, they share ONE refresh call.
let refreshPromise = null;

export function refreshAccessToken() {
  refreshPromise ??= axios
    .post("/api/auth/refresh") // plain axios: skip our interceptors
    .then((response) => {
      setAccessToken(response.data.accessToken);
      return response.data; // { accessToken, user }
    })
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
}

// Response interceptor: when the access token has expired (401), refresh it
// once and repeat the original request. If refreshing fails too, the session
// is over -> AuthProvider logs the user out.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const isAuthCall = original?.url?.startsWith("/auth/");

    if (error.response?.status === 401 && original && !original._retry && !isAuthCall) {
      original._retry = true; // avoid an endless loop
      try {
        await refreshAccessToken();
        return api(original); // retry with the new token
      } catch (refreshError) {
        notifySessionExpired();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);

// Prefer the server's message ({ message }) over axios' generic one
export const getErrorMessage = (error) =>
  error.response?.data?.message ?? error.message;

export default api;

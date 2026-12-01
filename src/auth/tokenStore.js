// Token storage: the ACCESS token is kept in memory (a plain variable).
//
//   + JavaScript injected by an XSS attack can't find it in localStorage
//   + it disappears when the tab closes / page refreshes
//   - so after a refresh we get a new one from /auth/refresh, which uses the
//     httpOnly refresh-token cookie (the browser sends it automatically and
//     JavaScript can never read it).
//
// This lives outside React so the axios interceptor (not a component) can
// read it.

let accessToken = null;
let onSessionExpired = () => {};

export const getAccessToken = () => accessToken;

export const setAccessToken = (token) => {
  accessToken = token;
};

export const clearAccessToken = () => {
  accessToken = null;
};

// AuthProvider registers what should happen when the session can't be renewed
export const setSessionExpiredHandler = (handler) => {
  onSessionExpired = handler;
};

export const notifySessionExpired = () => {
  accessToken = null;
  onSessionExpired();
};

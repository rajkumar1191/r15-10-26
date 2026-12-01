import { useCallback, useEffect, useMemo, useState } from "react";
import { AuthContext } from "./AuthContext";
import * as authService from "../services/authService";
import { setSessionExpiredHandler } from "../auth/tokenStore";
import { hasPermission } from "../auth/permissions";

// Tabs of the same app talk to each other: logout in one tab logs out all.
const channel =
  typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("auth") : null;

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null); // { id, username, name, role }
  // "checking" while we try to restore the session on page load, so
  // ProtectedRoute doesn't redirect to /login too early.
  const [status, setStatus] = useState("checking"); // checking | authenticated | guest
  const [sessionMessage, setSessionMessage] = useState("");

  const endSession = useCallback((message = "") => {
    setUser(null);
    setStatus("guest");
    setSessionMessage(message);
  }, []);

  // 1. Session restore: page load / refresh
  useEffect(() => {
    let ignore = false;
    authService
      .restoreSession()
      .then((restoredUser) => {
        if (ignore) return;
        setUser(restoredUser);
        setStatus("authenticated");
      })
      .catch(() => {
        if (!ignore) setStatus("guest"); // no valid refresh cookie
      });
    return () => {
      ignore = true;
    };
  }, []);

  // 2. Session expiry: the interceptor could not refresh the token
  useEffect(() => {
    setSessionExpiredHandler(() =>
      endSession("Your session has expired. Please log in again."),
    );
  }, [endSession]);

  // 3. Logout from another tab
  useEffect(() => {
    if (!channel) return;
    const onMessage = (event) => {
      if (event.data === "logout") endSession("You logged out in another tab.");
    };
    channel.addEventListener("message", onMessage);
    return () => channel.removeEventListener("message", onMessage);
  }, [endSession]);

  const login = useCallback(async (username, password) => {
    const loggedInUser = await authService.login(username, password);
    setUser(loggedInUser);
    setStatus("authenticated");
    setSessionMessage("");
    return loggedInUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // even if the server is unreachable, log out locally
    }
    channel?.postMessage("logout");
    endSession();
  }, [endSession]);

  // can("students:delete") -> true / false for the current user
  const can = useCallback((permission) => hasPermission(user, permission), [user]);

  const value = useMemo(
    () => ({ user, status, sessionMessage, login, logout, can }),
    [user, status, sessionMessage, login, logout, can],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
};

export default AuthProvider;

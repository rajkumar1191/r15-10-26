import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext";
import Unauthorized from "./Unauthorized";

// Protected route (layout route without a path):
//   <ProtectedRoute />                          -> any logged-in user
//   <ProtectedRoute permission="students:delete" /> -> users with that permission
//
//   still checking the session -> wait (don't redirect yet)
//   not logged in              -> 401: go to /login, remember where we were
//   logged in, no permission   -> 403: show "not allowed"
//   otherwise                  -> render the child route (<Outlet />)
const ProtectedRoute = ({ permission }) => {
  const { user, status, can } = useAuth();
  const location = useLocation();

  if (status === "checking") {
    return <p>Checking session...</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (permission && !can(permission)) {
    return <Unauthorized permission={permission} />;
  }

  return <Outlet />;
};

export default ProtectedRoute;

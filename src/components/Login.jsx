import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../services/api";

const DEMO_USERS = [
  { username: "admin", password: "admin123", role: "admin - everything" },
  { username: "teacher", password: "teacher123", role: "teacher - no delete" },
  { username: "student", password: "student123", role: "student - read only" },
];

// Login flow:
//   1. user submits username + password
//   2. POST /api/auth/login -> server checks the password hash
//   3. server returns { accessToken, user } and sets the refresh cookie
//   4. token kept in memory, user stored in AuthContext
//   5. navigate to the page the user originally wanted
const Login = () => {
  const [credentials, setCredentials] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { user, status, sessionMessage, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // ProtectedRoute put the page the user originally asked for in state.from
  const from = location.state?.from?.pathname || "/students";

  if (status === "checking") return <p>Checking session...</p>;

  // Already logged in? No need to show the form.
  if (user) {
    return <Navigate to={from} replace />;
  }

  const handleChange = (event) => {
    setCredentials({ ...credentials, [event.target.name]: event.target.value });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(credentials.username.trim(), credentials.password);
      // replace: true -> pressing Back won't return to the login page
      navigate(from, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <h2>Login</h2>
      {sessionMessage && <p className="notification error">{sessionMessage}</p>}
      <p>You must log in to view {from}</p>

      <input
        type="text"
        name="username"
        placeholder="Username"
        autoComplete="username"
        value={credentials.username}
        onChange={handleChange}
      />
      <input
        type="password"
        name="password"
        placeholder="Password"
        autoComplete="current-password"
        value={credentials.password}
        onChange={handleChange}
      />
      <button className="button" type="submit" disabled={submitting}>
        {submitting ? "Logging in..." : "Login"}
      </button>
      {error && <p className="notification error">{error}</p>}

      <h4>Demo accounts</h4>
      <ul>
        {DEMO_USERS.map((demo) => (
          <li key={demo.username}>
            <button
              type="button"
              onClick={() => setCredentials({ username: demo.username, password: demo.password })}
            >
              {demo.username} / {demo.password}
            </button>{" "}
            {demo.role}
          </li>
        ))}
      </ul>
    </form>
  );
};

export default Login;

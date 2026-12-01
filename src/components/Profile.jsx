import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { getAccessToken } from "../auth/tokenStore";
import { refreshAccessToken } from "../services/api";
import { ROLE_PERMISSIONS } from "../auth/permissions";
import { decodeJwt } from "../utils/jwt";

// Shows what is inside the access token and when it expires.
// Leave this page open for 2 minutes and use the app: the axios interceptor
// refreshes the token automatically.
const Profile = () => {
  const { user } = useAuth();
  const [now, setNow] = useState(() => Date.now());

  // Re-render every second for the countdown
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const token = getAccessToken();
  const decoded = decodeJwt(token);
  const secondsLeft = decoded
    ? Math.max(0, Math.round(decoded.payload.exp - now / 1000))
    : 0;

  return (
    <section>
      <h2>Profile</h2>
      <p>
        {user.name} ({user.username}) - role: <strong>{user.role}</strong>
      </p>
      <p>Permissions: {ROLE_PERMISSIONS[user.role].join(", ")}</p>

      <h3>Access token (JWT)</h3>
      <p>
        Expires in: <strong>{secondsLeft}s</strong>{" "}
        {secondsLeft === 0 && "(expired - the next API call will refresh it)"}
      </p>
      <button onClick={() => refreshAccessToken().catch(() => {})}>
        Refresh token now
      </button>

      <p>Encoded (header.payload.signature):</p>
      <pre className="token">{token}</pre>
      <p>Decoded header and payload:</p>
      <pre className="token">{JSON.stringify(decoded, null, 2)}</pre>
    </section>
  );
};

export default Profile;

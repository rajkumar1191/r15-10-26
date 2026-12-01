import { Link } from "react-router";
import { useAuth } from "../context/AuthContext";

// 403 page: the user IS logged in, but their role lacks the permission
const Unauthorized = ({ permission }) => {
  const { user } = useAuth();

  return (
    <section>
      <h2>403 - Access denied</h2>
      <p>
        Your role <strong>{user?.role}</strong> does not have the
        permission <code>{permission}</code>.
      </p>
      <Link to="/">Go Home</Link>
    </section>
  );
};

export default Unauthorized;

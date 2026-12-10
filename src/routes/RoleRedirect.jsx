
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import LoadingScreen from "../components/LoadingScreen";

export default function RoleRedirect() {
  const { user, profile, loading } = useAuth();

  if (loading) return <LoadingScreen />;

  if (!user) return <Navigate to="/" replace />;

  if (!profile) return <Navigate to="/unauthorized" replace />;

  if (profile.status === "pending") {
    return <Navigate to="/pending-approval" replace />;
  }

  if (profile.status !== "approved") {
    return <Navigate to="/unauthorized" replace />;
  }

  const destinations = {
    manager: "/manager",
    storekeeper: "/storekeeper",
    cook: "/cook",
    chiefCook: "/chief-cook",
    supplier: "/supplier",
  };

  return (
    <Navigate
      to={destinations[profile.role] || "/unauthorized"}
      replace
    />
  );
}

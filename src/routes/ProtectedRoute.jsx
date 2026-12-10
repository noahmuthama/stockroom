
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import LoadingScreen from "../components/LoadingScreen";

export default function ProtectedRoute({ allowedRoles = [], children }) {
  const { user, profile, loading, profileError } = useAuth();

  // Wait until Firebase authentication and profile loading finish.
  if (loading) {
    return <LoadingScreen />;
  }

  // User must be authenticated.
  if (!user) {
    return <Navigate to="/" replace />;
  }

  // Show a meaningful error instead of rendering a blank page.
  if (profileError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf7f0] p-6">
        <div className="max-w-md rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-red-800">
            Unable to load your profile
          </h2>
          <p className="mt-3 text-sm text-gray-600">
            StockRoom could not retrieve your account information.
          </p>
          <p className="mt-2 break-words text-xs text-red-600">
            {profileError}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-5 rounded-lg bg-[#87320d] px-5 py-2 text-sm font-semibold text-white"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!profile) {
    return <Navigate to="/unauthorized" replace />;
  }

  // Only approved accounts can enter their dashboards.
  if (profile.status !== "approved") {
    if (profile.status === "pending") {
      return <Navigate to="/pending-approval" replace />;
    }

    return <Navigate to="/unauthorized" replace />;
  }

  // Verify the role stored in Firestore.
  if (!allowedRoles.includes(profile.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  // IMPORTANT: Render the dashboard passed from App.jsx.
  return children;
}

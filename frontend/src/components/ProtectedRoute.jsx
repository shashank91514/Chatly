// Route guard component that restricts private pages (Chats, Search, Profile, Settings) to logged-in users
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * Displays a loading spinner while the stored JWT is being verified, redirects guests to /login,
 * or renders the matched child route via <Outlet /> when authenticated.
 */
const ProtectedRoute = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F2EDE5] text-[#292827]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-2 border-[#D6AD78] border-t-[#292827] animate-spin" />
          <p className="text-sm font-medium text-[#827B73]">Loading Chatly...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;

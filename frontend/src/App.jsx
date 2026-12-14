// Root router and global context setup (AuthProvider + ChatProvider)
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ChatProvider } from "./context/ChatContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Search from "./pages/Search";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";

/**
 * Route guard for public auth pages (/login and /register).
 * Redirects already-logged-in users straight to the chat dashboard ("/").
 */
const GuestOnlyRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return null;
  if (isAuthenticated) return <Navigate to="/" replace />;
  return children;
};

/**
 * Main App component: wraps all routes inside BrowserRouter, AuthProvider, and ChatProvider.
 */
function App() {
  return (
    <BrowserRouter>
      {/* AuthProvider manages JWT login state; ChatProvider consumes auth state for Socket.IO */}
      <AuthProvider>
        <ChatProvider>
          <Routes>
            {/* Public authentication routes */}
            <Route
              path="/login"
              element={
                <GuestOnlyRoute>
                  <Login />
                </GuestOnlyRoute>
              }
            />
            <Route
              path="/register"
              element={
                <GuestOnlyRoute>
                  <Register />
                </GuestOnlyRoute>
              }
            />

            {/* Private routes accessible only when authenticated */}
            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/search" element={<Search />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/settings" element={<Settings />} />
            </Route>

            {/* Fallback route redirects unknown URLs back to "/" */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ChatProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;

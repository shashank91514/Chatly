// React Context managing authentication state (logged-in user, JWT token, login, register, logout, and profile updates)
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { loginRequest, registerRequest } from "../services/authService";
import { getMyProfileRequest, updateMyProfileRequest } from "../services/userService";
import { disconnectSocket } from "../services/socketService";

const AuthContext = createContext(null);

/**
 * Provides authentication state and actions to the entire React component tree.
 * Restores saved credentials from localStorage on page reload and verifies the token with GET /api/users/me.
 */
export const AuthProvider = ({ children }) => {
  // Initialize user from localStorage so UI renders immediately on refresh while token is verified
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("chatly_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem("chatly_token") || null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem("chatly_token")));

  // Clears session storage, closes Socket.IO connection, and resets auth state
  const logout = useCallback(() => {
    disconnectSocket();
    localStorage.removeItem("chatly_token");
    localStorage.removeItem("chatly_user");
    setToken(null);
    setUser(null);
  }, []);

  // Fetches the latest profile from the backend to confirm the stored JWT is still valid
  const refreshProfile = useCallback(async () => {
    const activeToken = localStorage.getItem("chatly_token");
    if (!activeToken) {
      setLoading(false);
      return;
    }
    try {
      const data = await getMyProfileRequest();
      setUser(data.user);
      localStorage.setItem("chatly_user", JSON.stringify(data.user));
    } catch {
      // Log out automatically if the token is expired or invalid
      logout();
    } finally {
      setLoading(false);
    }
  }, [logout]);

  // Verify stored token once on initial app mount
  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  // Listen for 401 unauthorized events dispatched by the Axios interceptor in api.js
  useEffect(() => {
    const handleUnauthorized = () => logout();
    window.addEventListener("chatly:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("chatly:unauthorized", handleUnauthorized);
  }, [logout]);

  // Authenticates user, saves JWT and user profile to localStorage, and updates context state
  const login = async (credentials) => {
    const data = await loginRequest(credentials);
    localStorage.setItem("chatly_token", data.token);
    localStorage.setItem("chatly_user", JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  // Creates a new user account via POST /api/auth/register
  const register = async (payload) => {
    const data = await registerRequest(payload);
    return data.user;
  };

  // Updates profile fields via PUT /api/users/me and syncs the updated user to localStorage
  const updateProfile = async (payload) => {
    const data = await updateMyProfileRequest(payload);
    setUser(data.user);
    localStorage.setItem("chatly_user", JSON.stringify(data.user));
    return data.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
        login,
        register,
        logout,
        updateProfile,
        refreshProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

/** Custom hook to access AuthContext safely inside components */
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
};

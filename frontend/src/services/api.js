// Shared Axios HTTP client configured with base API URL, automatic JWT header injection, and 401 handling
import axios from "axios";

// Read backend API URL from Vite environment variables (falls back to local dev server)
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json"
  }
});

// Request interceptor: automatically attaches the saved JWT token to every outgoing API call
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("chatly_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: if any protected endpoint returns 401 Unauthorized, clear local auth
// and notify AuthContext via a custom browser event to log the user out cleanly
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const isAuthEndpoint = error.config?.url?.includes("/auth/");
      if (!isAuthEndpoint) {
        localStorage.removeItem("chatly_token");
        localStorage.removeItem("chatly_user");
        window.dispatchEvent(new Event("chatly:unauthorized"));
      }
    }
    return Promise.reject(error);
  }
);

export default api;

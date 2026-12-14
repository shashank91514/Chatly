// HTTP helper functions for fetching users, searching, and managing user profiles/passwords
import api from "./api";

/** Fetches the currently authenticated user's profile (GET /api/users/me) */
export const getMyProfileRequest = async () => {
  const { data } = await api.get("/users/me");
  return data;
};

/** Fetches all other registered users with last message preview and unread counts (GET /api/users) */
export const getUsersRequest = async (params = {}) => {
  const { data } = await api.get("/users", { params });
  return data;
};

/** Searches registered users by name or email (GET /api/users/search?q=...) */
export const searchUsersRequest = async (q) => {
  const { data } = await api.get("/users/search", { params: { q } });
  return data;
};

/** Fetches a specific user's public profile by ID (GET /api/users/:id) */
export const getUserProfileRequest = async (userId) => {
  const { data } = await api.get(`/users/${userId}`);
  return data;
};

/** Updates the logged-in user's name, email, or bio (PUT /api/users/me) */
export const updateMyProfileRequest = async (payload) => {
  const { data } = await api.put("/users/me", payload);
  return data;
};

/** Updates the logged-in user's password after verifying currentPassword (PUT /api/users/me/password) */
export const updateMyPasswordRequest = async (payload) => {
  const { data } = await api.put("/users/me/password", payload);
  return data;
};

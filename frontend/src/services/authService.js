// HTTP helper functions for user registration and login
import api from "./api";

/** Sends registration form data to POST /api/auth/register */
export const registerRequest = async ({ name, email, password }) => {
  const { data } = await api.post("/auth/register", { name, email, password });
  return data;
};

/** Sends login credentials to POST /api/auth/login and returns user + JWT token */
export const loginRequest = async ({ email, password }) => {
  const { data } = await api.post("/auth/login", { email, password });
  return data;
};

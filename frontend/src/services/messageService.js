// HTTP helper functions for message history, HTTP fallback sending, read receipts, and deletion
import api from "./api";

/** Fetches one-to-one message history with userId and marks unread incoming messages read */
export const getConversationMessagesRequest = async (userId, params = {}) => {
  const { data } = await api.get(`/messages/${userId}`, { params });
  return data;
};

/** Fallback HTTP endpoint to send a message if the Socket.IO connection is temporarily offline */
export const sendMessageHttpRequest = async (payload) => {
  const { data } = await api.post("/messages", payload);
  return data;
};

/** Explicitly marks all messages from userId as read (PATCH /api/messages/:userId/read) */
export const markConversationReadRequest = async (userId) => {
  const { data } = await api.patch(`/messages/${userId}/read`);
  return data;
};

/** Deletes an authorized message over HTTP (DELETE /api/messages/:messageId) */
export const deleteMessageHttpRequest = async (messageId) => {
  const { data } = await api.delete(`/messages/${messageId}`);
  return data;
};

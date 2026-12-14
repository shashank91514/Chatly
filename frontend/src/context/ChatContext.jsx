// React Context managing real-time chat state: user list, active conversation, message history,
// Socket.IO connection lifecycle, typing indicators, delivery/read receipts, and message deletion
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState
} from "react";
import { useAuth } from "./AuthContext";
import { getUsersRequest } from "../services/userService";
import {
  deleteMessageHttpRequest,
  getConversationMessagesRequest,
  sendMessageHttpRequest
} from "../services/messageService";
import { connectSocket, disconnectSocket, getSocket } from "../services/socketService";

const ChatContext = createContext(null);

/** Generates a unique client-side ID attached to each outgoing message for duplicate prevention */
const createClientMessageId = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `msg_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
};

/**
 * Provides real-time messaging state and Socket.IO actions across Dashboard, Search, and Settings.
 */
export const ChatProvider = ({ children }) => {
  const { user, token, isAuthenticated } = useAuth();
  const currentUserId = user?._id;

  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(null);
  // Maps partnerId -> array of message objects for already-loaded conversations
  const [messagesByUser, setMessagesByUser] = useState({});
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [onlineUserIds, setOnlineUserIds] = useState(new Set());
  const [typingUserIds, setTypingUserIds] = useState(new Set());
  const [socketConnected, setSocketConnected] = useState(false);
  const [chatError, setChatError] = useState(null);

  // Refs allow Socket.IO event listeners to read the latest selectedUserId/messages without re-binding listeners
  const selectedUserIdRef = useRef(selectedUserId);
  const messagesByUserRef = useRef(messagesByUser);
  const typingTimeoutsRef = useRef(new Map());

  useEffect(() => {
    selectedUserIdRef.current = selectedUserId;
  }, [selectedUserId]);

  useEffect(() => {
    messagesByUserRef.current = messagesByUser;
  }, [messagesByUser]);

  // Sorts the sidebar chat list with the most recent conversation at the top, then alphabetically
  const sortUsersList = useCallback((list) => {
    return [...list].sort((a, b) => {
      const aTime = a.lastMessage ? new Date(a.lastMessage.createdAt).getTime() : 0;
      const bTime = b.lastMessage ? new Date(b.lastMessage.createdAt).getTime() : 0;
      if (bTime !== aTime) return bTime - aTime;
      return a.name.localeCompare(b.name);
    });
  }, []);

  // Fetches all other registered users along with their last message preview and unread counts
  const loadUsers = useCallback(async (search = "") => {
    if (!token) return;
    setUsersLoading(true);
    try {
      const data = await getUsersRequest(search ? { search } : {});
      setUsers(data.users || []);
    } catch (error) {
      setChatError(error.response?.data?.message || "Failed to load conversations");
    } finally {
      setUsersLoading(false);
    }
  }, [token]);

  // Loads message history for a selected partner and clears their unread badge locally
  const loadConversation = useCallback(async (partnerId) => {
    if (!partnerId || !token) return;
    setMessagesLoading(true);
    setChatError(null);
    try {
      const data = await getConversationMessagesRequest(partnerId);
      setMessagesByUser((prev) => ({
        ...prev,
        [partnerId]: data.messages || []
      }));
      setUsers((prev) =>
        prev.map((u) => (u._id === partnerId ? { ...u, unreadCount: 0 } : u))
      );
    } catch (error) {
      setChatError(error.response?.data?.message || "Failed to load conversation");
    } finally {
      setMessagesLoading(false);
    }
  }, [token]);

  // Selects a conversation partner (from ChatList or Search) and fetches their chat history
  const selectUser = useCallback(
    async (userOrId) => {
      const targetId = typeof userOrId === "string" ? userOrId : userOrId?._id || null;
      setSelectedUserId(targetId);
      if (targetId) {
        if (typeof userOrId === "object" && userOrId?._id) {
          setUsers((prev) => {
            if (prev.some((u) => u._id === userOrId._id)) return prev;
            return sortUsersList([...prev, userOrId]);
          });
        }
        await loadConversation(targetId);
      }
    },
    [loadConversation, sortUsersList]
  );

  // Connect Socket.IO & register real-time listeners when authenticated
  useEffect(() => {
    // When logged out, tear down socket and reset all chat state
    if (!isAuthenticated || !token || !currentUserId) {
      disconnectSocket();
      setUsers([]);
      setSelectedUserId(null);
      setMessagesByUser({});
      setOnlineUserIds(new Set());
      setTypingUserIds(new Set());
      setSocketConnected(false);
      return;
    }

    loadUsers();

    // Open JWT-authenticated Socket.IO connection
    const socket = connectSocket(token);

    // On initial connect or automatic reconnect, re-sync user list and active chat history
    const handleConnect = () => {
      setSocketConnected(true);
      loadUsers();
      if (selectedUserIdRef.current) {
        loadConversation(selectedUserIdRef.current);
      }
    };

    const handleDisconnect = () => {
      setSocketConnected(false);
    };

    // Populates the initial set of online user IDs received right after connecting
    const handleOnlineUsers = (ids) => {
      setOnlineUserIds(new Set(ids || []));
    };

    // Updates presence state when another user comes online
    const handleUserOnline = ({ userId }) => {
      setOnlineUserIds((prev) => {
        const next = new Set(prev);
        next.add(userId);
        return next;
      });
      setUsers((prev) =>
        prev.map((u) => (u._id === userId ? { ...u, isOnline: true } : u))
      );
    };

    // Updates presence state and lastSeen timestamp when another user goes offline
    const handleUserOffline = ({ userId, lastSeen }) => {
      setOnlineUserIds((prev) => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
      setTypingUserIds((prev) => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
      setUsers((prev) =>
        prev.map((u) => (u._id === userId ? { ...u, isOnline: false, lastSeen } : u))
      );
    };

    // Handles incoming real-time messages (or messages synced from our own other tabs)
    const handleReceiveMessage = (message) => {
      const senderId = String(message.sender);
      const receiverId = String(message.receiver);
      const partnerId = senderId === String(currentUserId) ? receiverId : senderId;
      const isIncoming = senderId !== String(currentUserId);
      const isOpenChat = selectedUserIdRef.current === partnerId;

      // Append to conversation history if loaded, deduplicating by _id or clientMessageId
      setMessagesByUser((prev) => {
        const existingList = prev[partnerId];
        if (!existingList) return prev;
        const alreadyExists = existingList.some(
          (m) =>
            m._id === message._id ||
            (message.clientMessageId && m.clientMessageId === message.clientMessageId)
        );
        if (alreadyExists) {
          return {
            ...prev,
            [partnerId]: existingList.map((m) =>
              m._id === message._id ||
              (message.clientMessageId && m.clientMessageId === message.clientMessageId)
                ? message
                : m
            )
          };
        }
        return {
          ...prev,
          [partnerId]: [...existingList, message]
        };
      });

      // Update sidebar preview, unread counter, and re-sort conversation to the top
      setUsers((prev) => {
        const updated = prev.map((u) => {
          if (u._id !== partnerId) return u;
          return {
            ...u,
            lastMessage: message,
            unreadCount:
              isIncoming && !isOpenChat ? (u.unreadCount || 0) + 1 : isOpenChat ? 0 : u.unreadCount || 0
          };
        });
        return sortUsersList(updated);
      });

      // If this chat is currently open on screen, immediately emit a read receipt to the sender
      if (isIncoming && isOpenChat) {
        socket.emit("markAsRead", { senderId: partnerId });
      }
    };

    // Updates sent messages -> "delivered" when an offline recipient connects
    const handleMessagesDelivered = ({ receiverId, messageIds, deliveredAt }) => {
      const idSet = new Set(messageIds || []);
      setMessagesByUser((prev) => {
        const list = prev[receiverId];
        if (!list) return prev;
        return {
          ...prev,
          [receiverId]: list.map((m) =>
            idSet.has(String(m._id)) && m.status === "sent"
              ? { ...m, status: "delivered", deliveredAt }
              : m
          )
        };
      });
      setUsers((prev) =>
        prev.map((u) =>
          u._id === receiverId && u.lastMessage && idSet.has(String(u.lastMessage._id))
            ? { ...u, lastMessage: { ...u.lastMessage, status: "delivered" } }
            : u
        )
      );
    };

    // Updates sent/delivered messages -> "read" when the recipient reads them
    const handleMessagesRead = ({ readerId, senderId, messageIds, readAt }) => {
      const idSet = new Set(messageIds || []);
      const partnerId =
        String(readerId) === String(currentUserId) ? String(senderId) : String(readerId);

      setMessagesByUser((prev) => {
        const list = prev[partnerId];
        if (!list) return prev;
        return {
          ...prev,
          [partnerId]: list.map((m) =>
            idSet.has(String(m._id)) ? { ...m, status: "read", readAt } : m
          )
        };
      });

      setUsers((prev) =>
        prev.map((u) => {
          if (u._id !== partnerId) return u;
          const updatedLast =
            u.lastMessage && idSet.has(String(u.lastMessage._id))
              ? { ...u.lastMessage, status: "read" }
              : u.lastMessage;
          return {
            ...u,
            lastMessage: updatedLast,
            unreadCount: String(readerId) === String(currentUserId) ? 0 : u.unreadCount
          };
        })
      );
    };

    // Clears typing state and its auto-expiry timer for a given user
    const clearTypingFor = (senderId) => {
      setTypingUserIds((prev) => {
        const next = new Set(prev);
        next.delete(senderId);
        return next;
      });
      const existingTimeout = typingTimeoutsRef.current.get(senderId);
      if (existingTimeout) {
        clearTimeout(existingTimeout);
        typingTimeoutsRef.current.delete(senderId);
      }
    };

    // Shows typing indicator and sets a 4s fallback timer in case stopTyping is missed
    const handleUserTyping = ({ senderId }) => {
      setTypingUserIds((prev) => {
        const next = new Set(prev);
        next.add(senderId);
        return next;
      });
      const existingTimeout = typingTimeoutsRef.current.get(senderId);
      if (existingTimeout) clearTimeout(existingTimeout);
      const timeout = setTimeout(() => clearTypingFor(senderId), 4000);
      typingTimeoutsRef.current.set(senderId, timeout);
    };

    const handleUserStoppedTyping = ({ senderId }) => {
      clearTypingFor(senderId);
    };

    // Removes a deleted message from local state and updates the sidebar preview if needed
    const handleMessageDeleted = ({ messageId, senderId, receiverId }) => {
      const partnerId =
        String(senderId) === String(currentUserId) ? String(receiverId) : String(senderId);

      const hasLoadedHistory = Boolean(messagesByUserRef.current[partnerId]);
      let nextLastMessage = null;
      setMessagesByUser((prev) => {
        const list = prev[partnerId];
        if (!list) return prev;
        const filtered = list.filter((m) => String(m._id) !== String(messageId));
        nextLastMessage = filtered.length > 0 ? filtered[filtered.length - 1] : null;
        return {
          ...prev,
          [partnerId]: filtered
        };
      });

      if (!hasLoadedHistory) {
        loadUsers();
        return;
      }

      setUsers((prev) =>
        sortUsersList(
          prev.map((u) => {
            if (u._id !== partnerId) return u;
            if (u.lastMessage && String(u.lastMessage._id) === String(messageId)) {
              return { ...u, lastMessage: nextLastMessage };
            }
            return u;
          })
        )
      );
    };

    // Subscribe to all backend Socket.IO events
    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("onlineUsers", handleOnlineUsers);
    socket.on("userOnline", handleUserOnline);
    socket.on("userOffline", handleUserOffline);
    socket.on("receiveMessage", handleReceiveMessage);
    socket.on("messagesDelivered", handleMessagesDelivered);
    socket.on("messagesRead", handleMessagesRead);
    socket.on("userTyping", handleUserTyping);
    socket.on("userStoppedTyping", handleUserStoppedTyping);
    socket.on("messageDeleted", handleMessageDeleted);

    if (socket.connected) {
      setSocketConnected(true);
    }

    // Cleanup all socket listeners and typing timers when unmounting or logging out
    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("onlineUsers", handleOnlineUsers);
      socket.off("userOnline", handleUserOnline);
      socket.off("userOffline", handleUserOffline);
      socket.off("receiveMessage", handleReceiveMessage);
      socket.off("messagesDelivered", handleMessagesDelivered);
      socket.off("messagesRead", handleMessagesRead);
      socket.off("userTyping", handleUserTyping);
      socket.off("userStoppedTyping", handleUserStoppedTyping);
      socket.off("messageDeleted", handleMessageDeleted);
      typingTimeoutsRef.current.forEach((t) => clearTimeout(t));
      typingTimeoutsRef.current.clear();
    };
  }, [isAuthenticated, token, currentUserId, loadUsers, loadConversation, sortUsersList]);

  /**
   * Sends a message optimistically for instant UI feedback, then emits "sendMessage" over Socket.IO
   * (or falls back to POST /api/messages if the socket is temporarily offline).
   */
  const sendMessage = useCallback(
    async (receiverId, text) => {
      const trimmed = String(text || "").trim();
      if (!trimmed || !receiverId) return null;

      const clientMessageId = createClientMessageId();
      const optimisticId = `temp_${clientMessageId}`;
      const optimisticMsg = {
        _id: optimisticId,
        sender: currentUserId,
        receiver: receiverId,
        text: trimmed,
        status: "sent",
        clientMessageId,
        createdAt: new Date().toISOString(),
        pending: true
      };

      setMessagesByUser((prev) => ({
        ...prev,
        [receiverId]: [...(prev[receiverId] || []), optimisticMsg]
      }));

      setUsers((prev) =>
        sortUsersList(
          prev.map((u) => (u._id === receiverId ? { ...u, lastMessage: optimisticMsg } : u))
        )
      );

      // Replace temporary optimistic bubble with the saved MongoDB message returned by the server
      const reconcileMessage = (savedMsg) => {
        setMessagesByUser((prev) => {
          const list = prev[receiverId] || [];
          const hasReal = list.some((m) => m._id === savedMsg._id);
          const nextList = hasReal
            ? list.filter((m) => m._id !== optimisticId)
            : list.map((m) => (m._id === optimisticId ? savedMsg : m));
          return { ...prev, [receiverId]: nextList };
        });

        setUsers((prev) =>
          sortUsersList(
            prev.map((u) => (u._id === receiverId ? { ...u, lastMessage: savedMsg } : u))
          )
        );
      };

      const socket = getSocket();
      if (socket && socket.connected) {
        return new Promise((resolve, reject) => {
          socket.emit(
            "sendMessage",
            { receiverId, text: trimmed, clientMessageId },
            (res) => {
              if (res?.success && res.message) {
                reconcileMessage(res.message);
                resolve(res.message);
              } else {
                setMessagesByUser((prev) => ({
                  ...prev,
                  [receiverId]: (prev[receiverId] || []).filter((m) => m._id !== optimisticId)
                }));
                const msg = res?.message || "Failed to send message";
                setChatError(msg);
                reject(new Error(msg));
              }
            }
          );
        });
      }

      try {
        const data = await sendMessageHttpRequest({
          receiverId,
          text: trimmed,
          clientMessageId
        });
        reconcileMessage(data.message);
        return data.message;
      } catch (error) {
        setMessagesByUser((prev) => ({
          ...prev,
          [receiverId]: (prev[receiverId] || []).filter((m) => m._id !== optimisticId)
        }));
        const msg = error.response?.data?.message || "Failed to send message";
        setChatError(msg);
        throw error;
      }
    },
    [currentUserId, sortUsersList]
  );

  /** Deletes a message via Socket.IO (or HTTP fallback if disconnected) */
  const deleteMessage = useCallback(async (messageId) => {
    const socket = getSocket();
    if (socket && socket.connected) {
      return new Promise((resolve, reject) => {
        socket.emit("deleteMessage", { messageId }, (res) => {
          if (res?.success) {
            resolve(res);
          } else {
            const msg = res?.message || "Failed to delete message";
            setChatError(msg);
            reject(new Error(msg));
          }
        });
      });
    }

    const data = await deleteMessageHttpRequest(messageId);
    return data;
  }, []);

  /** Notifies the server that the current user started typing to receiverId */
  const emitTyping = useCallback((receiverId) => {
    const socket = getSocket();
    if (socket && socket.connected && receiverId) {
      socket.emit("typing", { receiverId });
    }
  }, []);

  /** Notifies the server that the current user stopped typing to receiverId */
  const emitStopTyping = useCallback((receiverId) => {
    const socket = getSocket();
    if (socket && socket.connected && receiverId) {
      socket.emit("stopTyping", { receiverId });
    }
  }, []);

  const selectedUser = users.find((u) => u._id === selectedUserId) || null;
  const activeMessages = selectedUserId ? messagesByUser[selectedUserId] || [] : [];

  return (
    <ChatContext.Provider
      value={{
        users,
        usersLoading,
        selectedUser,
        selectedUserId,
        activeMessages,
        messagesLoading,
        onlineUserIds,
        typingUserIds,
        socketConnected,
        chatError,
        setChatError,
        loadUsers,
        selectUser,
        sendMessage,
        deleteMessage,
        emitTyping,
        emitStopTyping
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => {
  const ctx = useContext(ChatContext);
  if (!ctx) {
    throw new Error("useChat must be used within a ChatProvider");
  }
  return ctx;
};

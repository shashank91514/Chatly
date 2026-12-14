// Single conversation row inside the Column 2 ChatList sidebar
import { Check, CheckCheck } from "lucide-react";
import UserAvatar from "./UserAvatar";
import { formatChatListTime } from "../utils/formatters";
import { useAuth } from "../context/AuthContext";

/**
 * Displays a user's avatar, online status dot, name, last message preview (with delivery/read checkmarks),
 * last message time, live typing indicator, and unread message count badge.
 */
const ChatListItem = ({
  chatUser,
  isSelected,
  isOnline,
  isTyping,
  onSelect
}) => {
  const { user: currentUser } = useAuth();
  const lastMsg = chatUser.lastMessage;
  // Determine whether the latest message was sent by the current user to show checkmarks
  const isOwnLastMsg = lastMsg && String(lastMsg.sender) === String(currentUser?._id);

  return (
    <button
      type="button"
      onClick={() => onSelect(chatUser)}
      className={`w-full text-left flex items-center gap-3.5 px-4 py-3.5 rounded-2xl transition-all duration-150 cursor-pointer ${
        isSelected
          ? "bg-[#FFFFFF] shadow-sm ring-1 ring-[#D6AD78]/60"
          : "hover:bg-[#FFFFFF]/70"
      }`}
    >
      <UserAvatar name={chatUser.name} isOnline={isOnline} size="md" />

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#292827] truncate">
            {chatUser.name}
          </h3>
          {lastMsg?.createdAt && (
            <span
              className={`text-[11px] shrink-0 ${
                chatUser.unreadCount > 0 ? "font-semibold text-[#D6AD78]" : "text-[#827B73]"
              }`}
            >
              {formatChatListTime(lastMsg.createdAt)}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 mt-1">
          <div className="min-w-0 flex items-center gap-1 flex-1">
            {isTyping ? (
              <span className="text-xs font-medium text-[#D6AD78] italic truncate">
                typing...
              </span>
            ) : lastMsg ? (
              <>
                {isOwnLastMsg && (
                  <span className="shrink-0">
                    {lastMsg.status === "read" ? (
                      <CheckCheck className="w-3.5 h-3.5 text-[#D6AD78]" />
                    ) : lastMsg.status === "delivered" ? (
                      <CheckCheck className="w-3.5 h-3.5 text-[#827B73]" />
                    ) : (
                      <Check className="w-3.5 h-3.5 text-[#827B73]" />
                    )}
                  </span>
                )}
                <p
                  className={`text-xs truncate ${
                    chatUser.unreadCount > 0
                      ? "font-medium text-[#292827]"
                      : "text-[#827B73]"
                  }`}
                >
                  {lastMsg.text}
                </p>
              </>
            ) : (
              <p className="text-xs text-[#827B73]/80 truncate">
                {chatUser.bio || "Start a conversation"}
              </p>
            )}
          </div>

          {chatUser.unreadCount > 0 && (
            <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#D6AD78] text-[#292827] text-[11px] font-bold flex items-center justify-center shrink-0">
              {chatUser.unreadCount > 99 ? "99+" : chatUser.unreadCount}
            </span>
          )}
        </div>
      </div>
    </button>
  );
};

export default ChatListItem;

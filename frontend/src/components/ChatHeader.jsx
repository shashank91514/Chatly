// Top bar of the active ChatWindow: shows selected user's avatar, name, online/lastSeen/typing status,
// socket reconnection badge, and a mobile-only Back button to return to the chat list
import { ArrowLeft, WifiOff } from "lucide-react";
import UserAvatar from "./UserAvatar";
import { formatLastSeen } from "../utils/formatters";

const ChatHeader = ({
  user,
  isOnline,
  isTyping,
  socketConnected,
  onBack
}) => {
  return (
    <header className="px-4 sm:px-6 py-3.5 bg-[#F7F4EF] border-b border-[#E6DFD3] flex items-center justify-between gap-3 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="md:hidden p-2 -ml-2 rounded-xl text-[#292827] hover:bg-[#EBD7BB]/40 transition-colors cursor-pointer"
            aria-label="Back to chats"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        )}

        <UserAvatar name={user.name} isOnline={isOnline} size="md" />

        <div className="min-w-0">
          <h3 className="text-base font-semibold text-[#292827] truncate">
            {user.name}
          </h3>
          <p className="text-xs truncate">
            {isTyping ? (
              <span className="text-[#D6AD78] font-medium">Typing...</span>
            ) : isOnline ? (
              <span className="text-emerald-700 font-medium">Online</span>
            ) : (
              <span className="text-[#827B73]">{formatLastSeen(user.lastSeen)}</span>
            )}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {!socketConnected && (
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#353331] text-[#D6AD78] text-[11px] font-medium"
            title="Reconnecting to real-time server"
          >
            <WifiOff className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reconnecting</span>
          </span>
        )}
        <span
          className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
            isOnline
              ? "bg-emerald-50/70 border-emerald-200 text-emerald-800"
              : "bg-[#FFFFFF] border-[#E6DFD3] text-[#827B73]"
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isOnline ? "bg-emerald-500" : "bg-[#827B73]"
            }`}
          />
          {isOnline ? "Active now" : "Offline"}
        </span>
      </div>
    </header>
  );
};

export default ChatHeader;

// Column 2 Conversation/User List: warm off-white (#F7F4EF) panel showing registered users and search
import { useMemo, useState } from "react";
import { Search, Users } from "lucide-react";
import { useChat } from "../context/ChatContext";
import ChatListItem from "./ChatListItem";

/**
 * Lists all available chat partners with instant client-side search filtering,
 * loading skeletons, online user counter, and empty-state guidance.
 */
const ChatList = () => {
  const {
    users,
    usersLoading,
    selectedUserId,
    onlineUserIds,
    typingUserIds,
    selectUser
  } = useChat();
  const [searchQuery, setSearchQuery] = useState("");

  // Filter users by name or email whenever searchQuery or users changes
  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
    );
  }, [users, searchQuery]);

  return (
    <section className="flex flex-col h-full bg-[#F7F4EF] border-r border-[#E6DFD3]">
      {/* Header */}
      <div className="px-5 pt-6 pb-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold text-[#292827] tracking-tight">Chats</h2>
            <p className="text-xs text-[#827B73] mt-0.5">
              {onlineUserIds.size} {onlineUserIds.size === 1 ? "person" : "people"} online
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#EBD7BB]/60 text-[#292827] text-xs font-medium">
            {users.length}
          </span>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#827B73] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search conversations or users..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E6DFD3] text-sm text-[#292827] placeholder:text-[#827B73]/80 focus:outline-none focus:ring-2 focus:ring-[#D6AD78]/50 focus:border-[#D6AD78] transition-all"
          />
        </div>
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto px-3 pb-20 md:pb-4 space-y-1">
        {usersLoading && users.length === 0 ? (
          <div className="space-y-2.5 px-2 pt-2">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="flex items-center gap-3 p-3 rounded-2xl bg-[#FFFFFF]/60 animate-pulse"
              >
                <div className="w-11 h-11 rounded-full bg-[#EBD7BB]/60" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-28 rounded bg-[#E6DFD3]" />
                  <div className="h-3 w-40 rounded bg-[#E6DFD3]/70" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-14 px-6">
            <div className="w-12 h-12 rounded-2xl bg-[#EBD7BB]/50 text-[#292827] flex items-center justify-center mb-3">
              <Users className="w-5 h-5" />
            </div>
            <p className="text-sm font-medium text-[#292827]">
              {searchQuery ? "No matching users" : "No users found yet"}
            </p>
            <p className="text-xs text-[#827B73] mt-1">
              {searchQuery
                ? "Try searching with a different name or email."
                : "Registered users will appear here so you can start chatting."}
            </p>
          </div>
        ) : (
          filteredUsers.map((chatUser) => {
            const isOnline =
              onlineUserIds.has(chatUser._id) || Boolean(chatUser.isOnline);
            return (
              <ChatListItem
                key={chatUser._id}
                chatUser={chatUser}
                isSelected={selectedUserId === chatUser._id}
                isOnline={isOnline}
                isTyping={typingUserIds.has(chatUser._id)}
                onSelect={selectUser}
              />
            );
          })
        )}
      </div>
    </section>
  );
};

export default ChatList;

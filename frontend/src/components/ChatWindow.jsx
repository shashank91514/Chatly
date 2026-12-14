// Column 3 Main Chat Window: cream/ivory (#F2EDE5) conversation panel combining ChatHeader,
// scrollable MessageBubble history, TypingIndicator, and MessageInput
import { useEffect, useRef } from "react";
import { MessageSquareHeart, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useChat } from "../context/ChatContext";
import ChatHeader from "./ChatHeader";
import MessageBubble from "./MessageBubble";
import MessageInput from "./MessageInput";
import TypingIndicator from "./TypingIndicator";

const ChatWindow = () => {
  const { user: currentUser } = useAuth();
  const {
    selectedUser,
    activeMessages,
    messagesLoading,
    onlineUserIds,
    typingUserIds,
    socketConnected,
    chatError,
    setChatError,
    selectUser,
    sendMessage,
    deleteMessage,
    emitTyping,
    emitStopTyping
  } = useChat();

  // Anchor element at the bottom of the message list used for auto-scrolling
  const messagesEndRef = useRef(null);

  const isSelectedOnline = selectedUser
    ? onlineUserIds.has(selectedUser._id) || Boolean(selectedUser.isOnline)
    : false;
  const isSelectedTyping = selectedUser ? typingUserIds.has(selectedUser._id) : false;

  // Automatically scroll to the newest message whenever messages arrive or typing state changes
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeMessages.length, isSelectedTyping, selectedUser?._id]);

  // Empty welcome card shown on desktop when no conversation has been selected yet
  if (!selectedUser) {
    return (
      <section className="h-full bg-[#F2EDE5] flex flex-col items-center justify-center p-8 text-center">
        <div className="max-w-sm bg-[#F7F4EF] border border-[#E6DFD3] rounded-3xl p-8 shadow-sm">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#292827] text-[#D6AD78] flex items-center justify-center mb-5 shadow-xs">
            <MessageSquareHeart className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-[#292827]">Welcome to Chatly</h2>
          <p className="text-sm text-[#827B73] mt-2 leading-relaxed">
            Select a conversation from the left panel or search for a user to start a
            private, real-time one-to-one chat.
          </p>
          <div className="mt-5 pt-4 border-t border-[#E6DFD3] flex items-center justify-center gap-2 text-xs text-[#827B73]">
            <ShieldCheck className="w-4 h-4 text-[#D6AD78]" />
            <span>Protected by JWT & real-time delivery receipts</span>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="flex flex-col h-full bg-[#F2EDE5]">
      <ChatHeader
        user={selectedUser}
        isOnline={isSelectedOnline}
        isTyping={isSelectedTyping}
        socketConnected={socketConnected}
        onBack={() => selectUser(null)}
      />

      {chatError && (
        <div className="mx-4 sm:mx-6 mt-3 px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center justify-between gap-2">
          <span>{chatError}</span>
          <button
            type="button"
            onClick={() => setChatError(null)}
            className="font-semibold hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-3">
        {messagesLoading && activeMessages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="flex flex-col items-center gap-2">
              <div className="w-8 h-8 rounded-full border-2 border-[#D6AD78] border-t-[#292827] animate-spin" />
              <p className="text-xs text-[#827B73]">Loading conversation...</p>
            </div>
          </div>
        ) : activeMessages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-6">
            <div className="px-5 py-4 rounded-2xl bg-[#F7F4EF] border border-[#E6DFD3] shadow-xs max-w-xs">
              <p className="text-sm font-medium text-[#292827]">
                Say hello to {selectedUser.name}
              </p>
              <p className="text-xs text-[#827B73] mt-1">
                Messages are persisted securely and delivered in real time.
              </p>
            </div>
          </div>
        ) : (
          activeMessages.map((msg) => (
            <MessageBubble
              key={msg._id}
              message={msg}
              isOwn={String(msg.sender) === String(currentUser?._id)}
              onDelete={deleteMessage}
            />
          ))
        )}

        {isSelectedTyping && <TypingIndicator userName={selectedUser.name} />}
        <div ref={messagesEndRef} />
      </div>

      <MessageInput
        receiverId={selectedUser._id}
        onSend={sendMessage}
        onTyping={emitTyping}
        onStopTyping={emitStopTyping}
      />
    </section>
  );
};

export default ChatWindow;

// Bottom message composer bar: handles text input, debounced typing/stopTyping socket events, and message sending
import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";

const MessageInput = ({ receiverId, onSend, onTyping, onStopTyping }) => {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  // Refs track the 1.5s inactivity timer and whether a "typing" event is currently active
  const typingTimeoutRef = useRef(null);
  const isTypingRef = useRef(false);

  // Reset draft input and clear any active typing state whenever the user switches conversations
  useEffect(() => {
    setText("");
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    if (isTypingRef.current && receiverId) {
      onStopTyping(receiverId);
      isTypingRef.current = false;
    }
  }, [receiverId, onStopTyping]);

  // Clean up any pending timer when the component unmounts
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  }, []);

  // Emits "typing" on first keystroke and schedules "stopTyping" after 1.5s of inactivity
  const handleTextChange = (e) => {
    const val = e.target.value;
    setText(val);

    if (!receiverId) return;

    if (val.trim()) {
      if (!isTypingRef.current) {
        isTypingRef.current = true;
        onTyping(receiverId);
      }
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        if (isTypingRef.current) {
          isTypingRef.current = false;
          onStopTyping(receiverId);
        }
      }, 1500);
    } else if (isTypingRef.current) {
      isTypingRef.current = false;
      onStopTyping(receiverId);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    }
  };

  // Stops typing indicator, clears input immediately, and sends the message (restores text on failure)
  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sending || !receiverId) return;

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    if (isTypingRef.current) {
      isTypingRef.current = false;
      onStopTyping(receiverId);
    }

    setText("");
    setSending(true);
    try {
      await onSend(receiverId, trimmed);
    } catch {
      setText(trimmed);
    } finally {
      setSending(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="px-4 sm:px-6 py-3.5 bg-[#F7F4EF] border-t border-[#E6DFD3] shrink-0"
    >
      <div className="flex items-center gap-2.5 bg-[#FFFFFF] border border-[#E6DFD3] rounded-2xl px-3.5 py-2 shadow-xs focus-within:ring-2 focus-within:ring-[#D6AD78]/50 focus-within:border-[#D6AD78] transition-all">
        <input
          type="text"
          value={text}
          onChange={handleTextChange}
          placeholder="Write a message..."
          maxLength={2000}
          className="flex-1 bg-transparent text-sm text-[#292827] placeholder:text-[#827B73]/80 focus:outline-none py-1"
        />

        <button
          type="submit"
          disabled={!text.trim() || sending}
          aria-label="Send message"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#292827] text-[#D6AD78] text-sm font-medium hover:bg-[#353331] disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shrink-0"
        >
          <span className="hidden sm:inline">Send</span>
          <Send className="w-4 h-4" />
        </button>
      </div>
    </form>
  );
};

export default MessageInput;

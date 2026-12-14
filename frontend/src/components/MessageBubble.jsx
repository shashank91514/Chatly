// Renders a single chat message bubble (soft beige for sent messages, white for received)
// along with timestamp, sent/delivered/read status icons, and sender-only delete button
import { useState } from "react";
import { Check, CheckCheck, Trash2 } from "lucide-react";
import { formatMessageTime } from "../utils/formatters";

const MessageBubble = ({ message, isOwn, onDelete }) => {
  const [deleting, setDeleting] = useState(false);

  // Triggers message deletion via ChatContext (ignores clicks while pending or already deleting)
  const handleDelete = async () => {
    if (deleting || message.pending) return;
    setDeleting(true);
    try {
      await onDelete(message._id);
    } catch {
      setDeleting(false);
    }
  };

  return (
    <div
      className={`group flex items-end gap-2 ${
        isOwn ? "justify-end" : "justify-start"
      }`}
    >
      {isOwn && !message.pending && (
        <button
          type="button"
          onClick={handleDelete}
          disabled={deleting}
          title="Delete message"
          aria-label="Delete message"
          className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1.5 rounded-lg text-[#827B73] hover:text-red-700 hover:bg-[#FFFFFF]/80 transition-all cursor-pointer disabled:opacity-40"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )}

      <div
        className={`max-w-[80%] sm:max-w-[68%] px-4 py-2.5 rounded-2xl shadow-xs transition-opacity ${
          deleting ? "opacity-50" : "opacity-100"
        } ${
          isOwn
            ? "bg-[#EBD7BB] text-[#292827] rounded-br-sm border border-[#DFC6A2]"
            : "bg-[#FFFFFF] text-[#292827] rounded-bl-sm border border-[#E6DFD3]"
        }`}
      >
        <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
          {message.text}
        </p>

        <div
          className={`flex items-center gap-1.5 mt-1 ${
            isOwn ? "justify-end" : "justify-start"
          }`}
        >
          <span className="text-[10px] text-[#827B73]">
            {formatMessageTime(message.createdAt)}
          </span>

          {isOwn && (
            <span
              className="inline-flex items-center"
              title={
                message.pending
                  ? "Sending..."
                  : message.status === "read"
                  ? "Read"
                  : message.status === "delivered"
                  ? "Delivered"
                  : "Sent"
              }
            >
              {message.status === "read" ? (
                <CheckCheck className="w-3.5 h-3.5 text-[#9B723A]" />
              ) : message.status === "delivered" ? (
                <CheckCheck className="w-3.5 h-3.5 text-[#827B73]" />
              ) : (
                <Check className="w-3.5 h-3.5 text-[#827B73]" />
              )}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;

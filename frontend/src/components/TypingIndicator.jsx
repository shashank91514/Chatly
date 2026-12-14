/**
 * Animated three-dot indicator rendered inside the chat thread when the partner is actively typing.
 */
const TypingIndicator = ({ userName }) => {
  return (
    <div className="flex items-end gap-2 max-w-[80%]">
      <div className="px-4 py-2.5 rounded-2xl rounded-bl-sm bg-[#FFFFFF] border border-[#E6DFD3]/80 shadow-xs inline-flex items-center gap-2">
        <div className="flex items-center gap-1">
          <span className="typing-dot w-1.5 h-1.5 rounded-full bg-[#D6AD78]" />
          <span className="typing-dot w-1.5 h-1.5 rounded-full bg-[#D6AD78]" />
          <span className="typing-dot w-1.5 h-1.5 rounded-full bg-[#D6AD78]" />
        </div>
        {userName && (
          <span className="text-[11px] text-[#827B73]">{userName} is typing</span>
        )}
      </div>
    </div>
  );
};

export default TypingIndicator;

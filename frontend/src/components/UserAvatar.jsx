// Reusable circular initials avatar component with an optional online/offline presence dot
import { getInitials } from "../utils/formatters";

// Predefined avatar dimensions for sidebar, chat list, chat header, and profile views
const SIZE_CLASSES = {
  sm: "w-9 h-9 text-xs",
  md: "w-11 h-11 text-sm",
  lg: "w-14 h-14 text-base",
  xl: "w-20 h-20 text-xl"
};

// Matching indicator dot sizes scaled to each avatar size
const DOT_SIZES = {
  sm: "w-2.5 h-2.5",
  md: "w-3 h-3",
  lg: "w-3.5 h-3.5",
  xl: "w-4 h-4"
};

/**
 * Renders a user's initials inside a styled circle (dark charcoal or champagne gold)
 * and optionally displays an online (emerald) or offline (muted grey) status dot.
 */
const UserAvatar = ({
  name,
  isOnline = false,
  showStatus = true,
  size = "md",
  variant = "dark"
}) => {
  const bgClass =
    variant === "gold"
      ? "bg-[#D6AD78] text-[#292827]"
      : "bg-[#353331] text-[#F7F4EF]";

  return (
    <div className="relative inline-flex shrink-0">
      <div
        className={`${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${bgClass} rounded-full flex items-center justify-center font-semibold tracking-wide border border-[#D6AD78]/30 shadow-xs select-none`}
      >
        {getInitials(name)}
      </div>
      {showStatus && (
        <span
          title={isOnline ? "Online" : "Offline"}
          className={`absolute bottom-0 right-0 ${DOT_SIZES[size] || DOT_SIZES.md} rounded-full ring-2 ring-[#F7F4EF] transition-colors ${
            isOnline ? "bg-emerald-500" : "bg-[#827B73]/45"
          }`}
        />
      )}
    </div>
  );
};

export default UserAvatar;

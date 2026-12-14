/**
 * Extracts up to 2 uppercase initials from a user's full name for avatar fallbacks
 * (e.g. "Alice Vance" -> "AV", "Alice" -> "AL").
 */
export const getInitials = (name = "") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

/**
 * Formats a message timestamp as a short local time (e.g. "03:45 PM").
 */
export const formatMessageTime = (dateValue) => {
  if (!dateValue) return "";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

/**
 * Formats the last message timestamp in the chat sidebar:
 * shows time if today, "Yesterday" if yesterday, or a short date (e.g. "Dec 12") otherwise.
 */
export const formatChatListTime = (dateValue) => {
  if (!dateValue) return "";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const isSameDay =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  if (isSameDay) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear();

  if (isYesterday) {
    return "Yesterday";
  }

  return date.toLocaleDateString([], { month: "short", day: "numeric" });
};

/**
 * Converts a user's `lastSeen` Date into a human-friendly status label
 * (e.g. "Last seen just now", "Last seen 5m ago", "Last seen today at 02:15 PM").
 */
export const formatLastSeen = (dateValue) => {
  if (!dateValue) return "Offline";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "Offline";

  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return "Last seen just now";
  if (diffMins < 60) return `Last seen ${diffMins}m ago`;

  const now = new Date();
  const isSameDay =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const timeStr = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (isSameDay) {
    return `Last seen today at ${timeStr}`;
  }

  const dateStr = date.toLocaleDateString([], { month: "short", day: "numeric" });
  return `Last seen ${dateStr} at ${timeStr}`;
};

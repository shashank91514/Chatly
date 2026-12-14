// Column 1 Navigation Sidebar: charcoal (#292827) navigation rail on desktop/tablet and bottom bar on mobile
import { NavLink, useNavigate } from "react-router-dom";
import {
  MessageSquare,
  Search,
  User,
  Settings,
  LogOut,
  MessageCircle
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import UserAvatar from "./UserAvatar";

// Primary navigation links displayed in both the desktop sidebar and mobile bottom bar
const NAV_ITEMS = [
  { to: "/", label: "Chats", icon: MessageSquare, end: true },
  { to: "/search", label: "Search", icon: Search },
  { to: "/profile", label: "Profile", icon: User },
  { to: "/settings", label: "Settings", icon: Settings }
];

/**
 * Renders navigation links, active champagne-gold highlights, logged-in user badge, and Logout button.
 * `hideMobileNav` hides the mobile bottom bar while a full-screen mobile chat is open.
 */
const Sidebar = ({ hideMobileNav = false }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Clear JWT session, close socket connection, and return to /login
  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <>
      {/* Desktop / Tablet Vertical Charcoal Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-20 lg:w-64 shrink-0 bg-[#292827] text-[#F7F4EF] border-r border-[#353331] justify-between py-6 px-3 lg:px-4 select-none">
        <div className="space-y-8">
          {/* Brand Logo */}
          <div className="flex items-center justify-center lg:justify-start gap-3 px-2">
            <div className="w-10 h-10 rounded-xl bg-[#D6AD78] text-[#292827] flex items-center justify-center shadow-sm">
              <MessageCircle className="w-5 h-5 stroke-[2.25]" />
            </div>
            <div className="hidden lg:block">
              <h1 className="text-lg font-bold tracking-tight text-[#F7F4EF]">Chatly</h1>
              <p className="text-[11px] text-[#827B73] leading-none">Private Messaging</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5" aria-label="Primary navigation">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center justify-center lg:justify-start gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? "bg-[#353331] text-[#D6AD78] shadow-xs ring-1 ring-[#D6AD78]/35"
                      : "text-[#F7F4EF]/75 hover:bg-[#353331]/70 hover:text-[#F7F4EF]"
                  }`
                }
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="hidden lg:inline">{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        {/* User Footer + Logout */}
        <div className="space-y-3 pt-4 border-t border-[#353331]">
          <div className="hidden lg:flex items-center gap-3 px-2 py-1.5 rounded-xl bg-[#353331]/60">
            <UserAvatar name={user?.name} isOnline={true} showStatus={false} size="sm" variant="gold" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[#F7F4EF] truncate">{user?.name}</p>
              <p className="text-xs text-[#827B73] truncate">{user?.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center lg:justify-start gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-[#F7F4EF]/75 hover:bg-[#353331] hover:text-[#D6AD78] transition-colors cursor-pointer"
            title="Logout"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            <span className="hidden lg:inline">Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar */}
      {!hideMobileNav && (
        <nav
          className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#292827] text-[#F7F4EF] border-t border-[#353331] flex items-center justify-around px-2 py-2"
          aria-label="Mobile navigation"
        >
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-medium transition-colors ${
                isActive ? "text-[#D6AD78] bg-[#353331]" : "text-[#F7F4EF]/75"
              }`
            }
          >
            <Icon className="w-5 h-5" />
            <span>{label}</span>
          </NavLink>
        ))}
        <button
          type="button"
          onClick={handleLogout}
          className="flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-medium text-[#F7F4EF]/75 hover:text-[#D6AD78] cursor-pointer"
        >
          <LogOut className="w-5 h-5" />
          <span>Logout</span>
        </button>
      </nav>
      )}
    </>
  );
};

export default Sidebar;

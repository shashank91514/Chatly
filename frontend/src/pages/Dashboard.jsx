// Main three-column Chat Dashboard (Sidebar + ChatList + ChatWindow).
// On mobile screens (< md), switches cleanly between ChatList and ChatWindow based on selectedUserId.
import Sidebar from "../components/Sidebar";
import ChatList from "../components/ChatList";
import ChatWindow from "../components/ChatWindow";
import { useChat } from "../context/ChatContext";

const Dashboard = () => {
  const { selectedUserId } = useChat();

  return (
    <div className="h-dvh w-full flex overflow-hidden bg-[#F2EDE5]">
      {/* Column 1: Charcoal Navigation Sidebar */}
      <Sidebar hideMobileNav={Boolean(selectedUserId)} />

      {/* Column 2: Warm Off-White Chat List */}
      <div
        className={`${
          selectedUserId ? "hidden md:block" : "block"
        } w-full md:w-80 lg:w-96 shrink-0 h-full`}
      >
        <ChatList />
      </div>

      {/* Column 3: Cream / Ivory Chat Window */}
      <main
        className={`${
          selectedUserId ? "block" : "hidden md:block"
        } flex-1 min-w-0 h-full`}
      >
        <ChatWindow />
      </main>
    </div>
  );
};

export default Dashboard;

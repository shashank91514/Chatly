// Dedicated Search page that queries GET /api/users/search with a 250ms debounce
// and lets the user open a one-to-one chat directly from any search result
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MessageSquare, Search as SearchIcon, Users } from "lucide-react";
import Sidebar from "../components/Sidebar";
import UserAvatar from "../components/UserAvatar";
import { searchUsersRequest } from "../services/userService";
import { useChat } from "../context/ChatContext";
import { formatLastSeen } from "../utils/formatters";

const Search = () => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const { onlineUserIds, selectUser } = useChat();
  const navigate = useNavigate();

  // Debounce backend search requests by 250ms so we don't fire an API call on every keystroke
  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const data = await searchUsersRequest(query.trim());
        if (active) {
          setResults(data.users || []);
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || "Failed to search users");
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  // Selects the chosen user in ChatContext and navigates back to the Dashboard chat view
  const handleStartChat = async (targetUser) => {
    await selectUser(targetUser);
    navigate("/");
  };

  return (
    <div className="h-dvh w-full flex overflow-hidden bg-[#F2EDE5]">
      <Sidebar />

      <main className="flex-1 overflow-y-auto p-6 sm:p-10 pb-24 md:pb-10">
        <div className="max-w-3xl mx-auto space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-[#292827]">Find People</h1>
            <p className="text-sm text-[#827B73] mt-1">
              Search registered Chatly users by name or email to start a one-to-one chat.
            </p>
          </div>

          <div className="relative">
            <SearchIcon className="w-5 h-5 text-[#827B73] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or email address..."
              className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-[#F7F4EF] border border-[#E6DFD3] text-sm text-[#292827] placeholder:text-[#827B73]/80 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#D6AD78]/50 focus:border-[#D6AD78]"
            />
          </div>

          {error && (
            <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-20 rounded-2xl bg-[#F7F4EF] border border-[#E6DFD3] animate-pulse"
                />
              ))}
            </div>
          ) : results.length === 0 ? (
            <div className="bg-[#F7F4EF] border border-[#E6DFD3] rounded-3xl p-12 text-center shadow-xs">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[#EBD7BB]/60 text-[#292827] flex items-center justify-center mb-3">
                <Users className="w-5 h-5" />
              </div>
              <p className="text-sm font-semibold text-[#292827]">No matching users</p>
              <p className="text-xs text-[#827B73] mt-1">
                Try a different keyword or clear the search filter.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {results.map((person) => {
                const isOnline =
                  onlineUserIds.has(person._id) || Boolean(person.isOnline);
                return (
                  <div
                    key={person._id}
                    className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-[#F7F4EF] border border-[#E6DFD3] shadow-xs hover:border-[#D6AD78]/70 transition-all"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <UserAvatar name={person.name} isOnline={isOnline} size="md" />
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[#292827] truncate">
                          {person.name}
                        </h3>
                        <p className="text-xs text-[#827B73] truncate">{person.email}</p>
                        <p className="text-[11px] text-[#827B73] mt-0.5 truncate">
                          {isOnline ? (
                            <span className="text-emerald-700 font-medium">Online</span>
                          ) : (
                            formatLastSeen(person.lastSeen)
                          )}
                          {person.bio ? ` · ${person.bio}` : ""}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleStartChat(person)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#292827] text-[#D6AD78] text-xs font-semibold hover:bg-[#353331] transition-colors shrink-0 cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>Message</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Search;

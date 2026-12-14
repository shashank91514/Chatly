// Settings page: displays live Socket.IO connection status, password change form, and sign-out button
import { useState } from "react";
import { CheckCircle2, KeyRound, LogOut, Shield, Wifi } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import { useAuth } from "../context/AuthContext";
import { useChat } from "../context/ChatContext";
import { updateMyPasswordRequest } from "../services/userService";

const Settings = () => {
  const { logout } = useAuth();
  const { socketConnected } = useChat();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });

  // Validates password fields and calls PUT /api/users/me/password
  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setStatus({ type: "", message: "" });

    if (!currentPassword || !newPassword) {
      setStatus({ type: "error", message: "Please fill out both password fields." });
      return;
    }

    if (newPassword.length < 6) {
      setStatus({
        type: "error",
        message: "New password must be at least 6 characters long."
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setStatus({ type: "error", message: "New passwords do not match." });
      return;
    }

    setSaving(true);
    try {
      await updateMyPasswordRequest({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setStatus({ type: "success", message: "Password updated successfully." });
    } catch (err) {
      setStatus({
        type: "error",
        message: err.response?.data?.message || "Failed to update password."
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="h-dvh w-full flex overflow-hidden bg-[#F2EDE5]">
      <Sidebar />

      <main className="flex-1 overflow-y-auto p-6 sm:p-10 pb-24 md:pb-10">
        <div className="max-w-2xl mx-auto space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-[#292827]">Settings</h1>
            <p className="text-sm text-[#827B73] mt-1">
              Account security, real-time connection status, and session controls.
            </p>
          </div>

          {/* Connection Status Card */}
          <div className="bg-[#F7F4EF] border border-[#E6DFD3] rounded-3xl p-6 shadow-xs flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#292827] text-[#D6AD78] flex items-center justify-center">
                <Wifi className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-[#292827]">
                  Real-Time Messaging Connection
                </h2>
                <p className="text-xs text-[#827B73] mt-0.5">
                  Authenticated Socket.IO transport with automatic reconnection
                </p>
              </div>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                socketConnected
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-[#EBD7BB] text-[#292827]"
              }`}
            >
              {socketConnected ? "Connected" : "Connecting..."}
            </span>
          </div>

          {/* Change Password Card */}
          <div className="bg-[#F7F4EF] border border-[#E6DFD3] rounded-3xl p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-3 pb-4 border-b border-[#E6DFD3]">
              <Shield className="w-5 h-5 text-[#D6AD78]" />
              <h2 className="text-base font-bold text-[#292827]">Change Password</h2>
            </div>

            {status.message && (
              <div
                className={`mt-5 px-4 py-3 rounded-xl text-xs font-medium flex items-center gap-2 border ${
                  status.type === "success"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-red-50 border-red-200 text-red-800"
                }`}
              >
                {status.type === "success" && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                <span>{status.message}</span>
              </div>
            )}

            <form onSubmit={handlePasswordChange} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="current-pw"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#827B73] mb-1.5"
                >
                  Current Password
                </label>
                <input
                  id="current-pw"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E6DFD3] text-sm text-[#292827] focus:outline-none focus:ring-2 focus:ring-[#D6AD78]/50 focus:border-[#D6AD78]"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="new-pw"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#827B73] mb-1.5"
                  >
                    New Password
                  </label>
                  <input
                    id="new-pw"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min. 6 characters"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E6DFD3] text-sm text-[#292827] focus:outline-none focus:ring-2 focus:ring-[#D6AD78]/50 focus:border-[#D6AD78]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="confirm-pw"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#827B73] mb-1.5"
                  >
                    Confirm New Password
                  </label>
                  <input
                    id="confirm-pw"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E6DFD3] text-sm text-[#292827] focus:outline-none focus:ring-2 focus:ring-[#D6AD78]/50 focus:border-[#D6AD78]"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#292827] text-[#D6AD78] text-sm font-semibold hover:bg-[#353331] disabled:opacity-50 transition-all cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>{saving ? "Updating..." : "Update Password"}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Session Card */}
          <div className="bg-[#F7F4EF] border border-[#E6DFD3] rounded-3xl p-6 shadow-xs flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-[#292827]">Sign Out</h2>
              <p className="text-xs text-[#827B73] mt-0.5">
                Close your active session and disconnect from real-time updates.
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#292827] text-[#D6AD78] text-xs font-semibold hover:bg-[#353331] transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Settings;

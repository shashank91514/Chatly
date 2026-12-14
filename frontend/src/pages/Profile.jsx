// Profile page: allows the logged-in user to view and update their display name, email, and bio
import { useEffect, useState } from "react";
import { CheckCircle2, Mail, Save, User as UserIcon } from "lucide-react";
import Sidebar from "../components/Sidebar";
import UserAvatar from "../components/UserAvatar";
import { useAuth } from "../context/AuthContext";

const Profile = () => {
  const { user, updateProfile } = useAuth();

  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });

  // Keep form fields synced whenever AuthContext finishes loading or refreshing the user profile
  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setEmail(user.email || "");
      setBio(user.bio || "");
    }
  }, [user]);

  // Submits updated profile fields to PUT /api/users/me via AuthContext.updateProfile
  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: "", message: "" });

    if (!name.trim() || name.trim().length < 2) {
      setStatus({ type: "error", message: "Name must be at least 2 characters." });
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        email: email.trim(),
        bio: bio.trim()
      });
      setStatus({ type: "success", message: "Profile updated successfully." });
    } catch (err) {
      setStatus({
        type: "error",
        message: err.response?.data?.message || "Failed to update profile."
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="h-dvh w-full flex overflow-hidden bg-[#F2EDE5]">
      <Sidebar />

      <main className="flex-1 overflow-y-auto p-6 sm:p-10 pb-24 md:pb-10">
        <div className="max-w-2xl mx-auto space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-[#292827]">Profile</h1>
            <p className="text-sm text-[#827B73] mt-1">
              Manage how other Chatly members see your account.
            </p>
          </div>

          <div className="bg-[#F7F4EF] border border-[#E6DFD3] rounded-3xl p-6 sm:p-8 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-[#E6DFD3]">
              <UserAvatar name={user?.name} isOnline={true} size="xl" variant="gold" />
              <div>
                <h2 className="text-lg font-bold text-[#292827]">{user?.name}</h2>
                <p className="text-sm text-[#827B73]">{user?.email}</p>
                <span className="inline-flex items-center gap-1.5 mt-2 px-2.5 py-1 rounded-full bg-[#EBD7BB]/60 text-[#292827] text-xs font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                  Active Account
                </span>
              </div>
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

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="profile-name"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#827B73] mb-1.5"
                >
                  Display Name
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-[#827B73] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="profile-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={60}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E6DFD3] text-sm text-[#292827] focus:outline-none focus:ring-2 focus:ring-[#D6AD78]/50 focus:border-[#D6AD78]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="profile-email"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#827B73] mb-1.5"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#827B73] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="profile-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E6DFD3] text-sm text-[#292827] focus:outline-none focus:ring-2 focus:ring-[#D6AD78]/50 focus:border-[#D6AD78]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="profile-bio"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#827B73] mb-1.5"
                >
                  Status / Bio
                </label>
                <textarea
                  id="profile-bio"
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={200}
                  placeholder="Share a short status or role..."
                  className="w-full px-4 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E6DFD3] text-sm text-[#292827] placeholder:text-[#827B73]/70 focus:outline-none focus:ring-2 focus:ring-[#D6AD78]/50 focus:border-[#D6AD78] resize-none"
                />
                <p className="text-[11px] text-[#827B73] text-right mt-1">
                  {bio.length}/200
                </p>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#292827] text-[#D6AD78] text-sm font-semibold hover:bg-[#353331] disabled:opacity-50 transition-all cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? "Saving..." : "Save Changes"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Profile;

// Login page: authenticates existing users via AuthContext.login() and redirects to the Dashboard
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail, MessageCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Validates inputs client-side, calls POST /api/auth/login, and navigates to "/" on success
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Unable to sign in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F2EDE5] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl grid md:grid-cols-2 rounded-3xl overflow-hidden shadow-lg border border-[#E6DFD3] bg-[#F7F4EF]">
        {/* Charcoal Brand Showcase */}
        <div className="bg-[#292827] text-[#F7F4EF] p-8 sm:p-10 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#D6AD78] text-[#292827] flex items-center justify-center shadow-sm">
                <MessageCircle className="w-6 h-6 stroke-[2.2]" />
              </div>
              <span className="text-2xl font-bold tracking-tight">Chatly</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold mt-8 leading-snug text-[#F7F4EF]">
              Focused, real-time conversations.
            </h1>
            <p className="text-sm text-[#827B73] mt-3 leading-relaxed">
              Sign in to connect one-to-one with instant delivery updates, read
              receipts, and live presence indicators.
            </p>
          </div>

          <div className="mt-10 pt-6 border-t border-[#353331] flex items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D6AD78]" />
            <span className="text-xs text-[#F7F4EF]/80">
              Private one-to-one messaging workspace
            </span>
          </div>
        </div>

        {/* Login Form */}
        <div className="p-8 sm:p-10 flex flex-col justify-center bg-[#F7F4EF]">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-[#292827]">Welcome back</h2>
            <p className="text-sm text-[#827B73] mt-1">
              Sign in with your Chatly credentials
            </p>
          </div>

          {error && (
            <div className="mb-5 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-semibold uppercase tracking-wider text-[#827B73] mb-1.5"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#827B73] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E6DFD3] text-sm text-[#292827] placeholder:text-[#827B73]/70 focus:outline-none focus:ring-2 focus:ring-[#D6AD78]/50 focus:border-[#D6AD78]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold uppercase tracking-wider text-[#827B73] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#827B73] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E6DFD3] text-sm text-[#292827] placeholder:text-[#827B73]/70 focus:outline-none focus:ring-2 focus:ring-[#D6AD78]/50 focus:border-[#D6AD78]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#827B73] hover:text-[#292827] cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#292827] text-[#D6AD78] text-sm font-semibold hover:bg-[#353331] disabled:opacity-50 transition-all cursor-pointer shadow-xs mt-2"
            >
              {submitting ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <p className="text-center text-xs text-[#827B73] mt-6">
            New to Chatly?{" "}
            <Link
              to="/register"
              className="font-semibold text-[#292827] underline decoration-[#D6AD78] underline-offset-4 hover:text-[#353331]"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;

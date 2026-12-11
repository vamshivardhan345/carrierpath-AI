import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Compass, Loader2, Lock, Mail } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Alert } from "../components/ui/Common";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(email, password);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Unable to sign in. Please check your credentials.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0D1117] text-[#F1F5F9] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#161F2B] border border-[#273444] rounded-xl p-7">
        <div className="flex items-center gap-2.5 mb-6">
          <div className="w-9 h-9 rounded-lg bg-[#4F8CFF] flex items-center justify-center">
            <Compass className="w-5 h-5 text-[#0D1117]" strokeWidth={2.4} />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-[#F1F5F9]">CareerPath AI</h1>
            <p className="text-xs text-[#94A3B8]">Student Career & Skill Gap Platform</p>
          </div>
        </div>

        <h2 className="text-xl font-semibold text-[#F1F5F9] mb-1">Sign in to your account</h2>
        <p className="text-sm text-[#94A3B8] mb-6">
          Access your skill analysis, career recommendations, and learning roadmap.
        </p>

        {error && (
          <div className="mb-4">
            <Alert type="error" message={error} onDismiss={() => setError("")} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#F1F5F9] mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@college.edu"
                className="w-full bg-[#0D1117] border border-[#273444] rounded-lg pl-10 pr-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/60 focus:outline-none focus:border-[#4F8CFF]"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-medium text-[#F1F5F9]">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs text-[#4F8CFF] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full bg-[#0D1117] border border-[#273444] rounded-lg pl-10 pr-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/60 focus:outline-none focus:border-[#4F8CFF]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-[#4F8CFF] hover:bg-[#4F8CFF]/90 disabled:opacity-60 text-[#0D1117] font-semibold text-sm py-2.5 rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {submitting ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="text-sm text-[#94A3B8] text-center mt-6">
          New to CareerPath AI?{" "}
          <Link to="/register" className="text-[#4F8CFF] font-medium hover:underline">
            Create student account
          </Link>
        </p>
      </div>
    </div>
  );
}

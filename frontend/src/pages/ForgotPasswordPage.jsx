import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Compass, Loader2 } from "lucide-react";
import { apiRequest } from "../api/client";
import { Alert } from "../components/ui/Common";

export function ForgotPasswordPage() {
  const [step, setStep] = useState("request"); // request | reset | done
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [issuedTokenHint, setIssuedTokenHint] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRequestToken = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const res = await apiRequest("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setMessage(res.message);
      if (res.reset_token) {
        setIssuedTokenHint(res.reset_token);
        setToken(res.reset_token);
      }
      setStep("reset");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({
          email,
          token,
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      });
      setMessage(res.message);
      setStep("done");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full bg-[#0D1117] border border-[#273444] rounded-lg px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/60 focus:outline-none focus:border-[#4F8CFF]";

  return (
    <div className="min-h-screen bg-[#0D1117] text-[#F1F5F9] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#161F2B] border border-[#273444] rounded-xl p-7">
        <div className="flex items-center gap-2.5 mb-6">
          <div className="w-9 h-9 rounded-lg bg-[#4F8CFF] flex items-center justify-center">
            <Compass className="w-5 h-5 text-[#0D1117]" strokeWidth={2.4} />
          </div>
          <span className="text-lg font-semibold text-[#F1F5F9]">CareerPath AI</span>
        </div>

        <h2 className="text-xl font-semibold text-[#F1F5F9] mb-1">Reset Password</h2>
        <p className="text-sm text-[#94A3B8] mb-5">
          Request a verification token for your registered email to reset your password.
        </p>

        {error && (
          <div className="mb-4">
            <Alert type="error" message={error} onDismiss={() => setError("")} />
          </div>
        )}
        {message && (
          <div className="mb-4">
            <Alert type="info" message={message} />
          </div>
        )}

        {step === "request" && (
          <form onSubmit={handleRequestToken} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#F1F5F9] mb-1.5">
                Registered Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@college.edu"
                className={inputClass}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#4F8CFF] hover:bg-[#4F8CFF]/90 disabled:opacity-60 text-[#0D1117] font-semibold text-sm py-2.5 rounded-lg flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Request Reset Token
            </button>
          </form>
        )}

        {step === "reset" && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            {issuedTokenHint && (
              <div className="bg-[#0D1117] border border-[#273444] rounded-lg p-3 text-xs text-[#94A3B8]">
                Local Reset Token:{" "}
                <span className="font-mono text-[#36CFC9] select-all">{issuedTokenHint}</span>
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-[#F1F5F9] mb-1.5">
                Reset Token
              </label>
              <input
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#F1F5F9] mb-1.5">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#F1F5F9] mb-1.5">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={inputClass}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#4F8CFF] hover:bg-[#4F8CFF]/90 disabled:opacity-60 text-[#0D1117] font-semibold text-sm py-2.5 rounded-lg flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Update Password
            </button>
          </form>
        )}

        {step === "done" && (
          <Link
            to="/login"
            className="block w-full text-center bg-[#4F8CFF] hover:bg-[#4F8CFF]/90 text-[#0D1117] font-semibold text-sm py-2.5 rounded-lg"
          >
            Proceed to Login
          </Link>
        )}

        <div className="mt-6">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-sm text-[#94A3B8] hover:text-[#F1F5F9]"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to login
          </Link>
        </div>
      </div>
    </div>
  );
}

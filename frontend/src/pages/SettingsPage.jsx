import React, { useState } from "react";
import { CheckCircle2, KeyRound, Loader2, ShieldAlert } from "lucide-react";
import { apiRequest } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { Alert, Card } from "../components/ui/Common";

export function SettingsPage() {
  const { profile, aiConfigured, refreshSession } = useAuth();
  const [learningPreferences, setLearningPreferences] = useState(
    profile?.learning_preferences || "Project-based & structured weekly plan"
  );
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: "", message: "" });
    if (newPassword && newPassword !== confirmPassword) {
      setStatus({ type: "error", message: "New passwords do not match." });
      return;
    }

    setSaving(true);
    try {
      const res = await apiRequest("/auth/settings", {
        method: "PUT",
        body: JSON.stringify({
          learning_preferences: learningPreferences,
          current_password: currentPassword,
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      await refreshSession();
      setStatus({ type: "success", message: res.message });
    } catch (err) {
      setStatus({ type: "error", message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full bg-[#0D1117] border border-[#273444] rounded-lg px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/60 focus:outline-none focus:border-[#4F8CFF]";

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-semibold text-[#F1F5F9]">Settings</h1>
        <p className="text-sm text-[#94A3B8] mt-1">
          Manage your account security, roadmap preferences, and AI service status.
        </p>
      </div>

      {status.message && (
        <Alert
          type={status.type}
          message={status.message}
          onDismiss={() => setStatus({ type: "", message: "" })}
        />
      )}

      <Card>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#F1F5F9]">Gemini AI Roadmap Integration</h2>
            <p className="text-xs text-[#94A3B8] mt-1">
              API keys are stored securely on the backend via environment variables (`GEMINI_API_KEY` in `backend/.env`).
            </p>
          </div>
          {aiConfigured ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[#22C55E]/10 border border-[#22C55E]/30 text-[#22C55E] shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Configured
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[#F59E0B]/10 border border-[#F59E0B]/30 text-[#F59E0B] shrink-0">
              <ShieldAlert className="w-3.5 h-3.5" />
              API Key Missing
            </span>
          )}
        </div>
      </Card>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card className="space-y-4">
          <h2 className="text-base font-semibold text-[#F1F5F9]">Learning Roadmap Preferences</h2>
          <div>
            <label className="block text-sm font-medium text-[#F1F5F9] mb-1.5">
              Default Study Style
            </label>
            <input
              type="text"
              value={learningPreferences}
              onChange={(e) => setLearningPreferences(e.target.value)}
              placeholder="e.g. Project-based & structured weekly plan"
              className={inputClass}
            />
          </div>
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#4F8CFF]" />
            <h2 className="text-base font-semibold text-[#F1F5F9]">Change Password</h2>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#F1F5F9] mb-1.5">
              Current Password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Leave blank if not changing password"
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#F1F5F9] mb-1.5">
                New Password
              </label>
              <input
                type="password"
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
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#4F8CFF] hover:bg-[#4F8CFF]/90 disabled:opacity-60 text-[#0D1117] text-sm font-semibold transition-colors"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </Card>
      </form>
    </div>
  );
}

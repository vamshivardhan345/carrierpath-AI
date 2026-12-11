import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Compass, Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Alert } from "../components/ui/Common";

const YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year", "Final Year / Postgraduate"];
const DEGREES = ["B.Tech", "B.E.", "B.Sc", "BCA", "M.Tech", "MCA", "M.Sc"];

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    confirm_password: "",
    college: "",
    degree: "B.Tech",
    branch: "",
    year_of_study: "3rd Year",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (form.password !== form.confirm_password) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await register(form);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Registration failed. Please verify your details.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "w-full bg-[#0D1117] border border-[#273444] rounded-lg px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/60 focus:outline-none focus:border-[#4F8CFF]";

  return (
    <div className="min-h-screen bg-[#0D1117] text-[#F1F5F9] flex items-center justify-center p-4 py-10">
      <div className="w-full max-w-2xl bg-[#161F2B] border border-[#273444] rounded-xl p-7">
        <div className="flex items-center gap-2.5 mb-6">
          <div className="w-9 h-9 rounded-lg bg-[#4F8CFF] flex items-center justify-center">
            <Compass className="w-5 h-5 text-[#0D1117]" strokeWidth={2.4} />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-[#F1F5F9]">CareerPath AI</h1>
            <p className="text-xs text-[#94A3B8]">Student Registration</p>
          </div>
        </div>

        <h2 className="text-xl font-semibold text-[#F1F5F9] mb-1">Create your student account</h2>
        <p className="text-sm text-[#94A3B8] mb-6">
          Provide your academic details to personalize career recommendations and skill gap analysis.
        </p>

        {error && (
          <div className="mb-5">
            <Alert type="error" message={error} onDismiss={() => setError("")} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-[#F1F5F9] mb-1.5">Full Name</label>
            <input
              name="full_name"
              type="text"
              required
              value={form.full_name}
              onChange={handleChange}
              placeholder="Aarav Sharma"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#F1F5F9] mb-1.5">Email Address</label>
            <input
              name="email"
              type="email"
              required
              value={form.email}
              onChange={handleChange}
              placeholder="aarav@college.edu"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#F1F5F9] mb-1.5">Password</label>
            <input
              name="password"
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={handleChange}
              placeholder="Minimum 8 characters"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#F1F5F9] mb-1.5">Confirm Password</label>
            <input
              name="confirm_password"
              type="password"
              required
              value={form.confirm_password}
              onChange={handleChange}
              placeholder="Re-enter password"
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-[#F1F5F9] mb-1.5">College Name</label>
            <input
              name="college"
              type="text"
              required
              value={form.college}
              onChange={handleChange}
              placeholder="National Institute of Technology"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#F1F5F9] mb-1.5">Degree</label>
            <select
              name="degree"
              value={form.degree}
              onChange={handleChange}
              className={inputClass}
            >
              {DEGREES.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#F1F5F9] mb-1.5">Branch / Department</label>
            <input
              name="branch"
              type="text"
              required
              value={form.branch}
              onChange={handleChange}
              placeholder="Computer Science & Engineering"
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-[#F1F5F9] mb-1.5">Current Year of Study</label>
            <select
              name="year_of_study"
              value={form.year_of_study}
              onChange={handleChange}
              className={inputClass}
            >
              {YEARS.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#4F8CFF] hover:bg-[#4F8CFF]/90 disabled:opacity-60 text-[#0D1117] font-semibold text-sm py-2.5 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {submitting ? "Creating account..." : "Create Account"}
            </button>
          </div>
        </form>

        <p className="text-sm text-[#94A3B8] text-center mt-6">
          Already have an account?{" "}
          <Link to="/login" className="text-[#4F8CFF] font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

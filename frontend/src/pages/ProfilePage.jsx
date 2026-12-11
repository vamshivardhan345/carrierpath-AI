import React, { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { apiRequest } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { Alert, Card } from "../components/ui/Common";
import { TagInput } from "../components/ui/TagInput";

const SUGGESTED_LANGUAGES = ["Python", "Java", "JavaScript", "TypeScript", "C++", "SQL", "HTML", "CSS"];
const SUGGESTED_SKILLS = [
  "Data Structures",
  "Algorithms",
  "Machine Learning",
  "Deep Learning",
  "React",
  "Flask",
  "REST APIs",
  "Git",
  "Docker",
  "Pandas",
];
const SUGGESTED_ROLES = [
  "Software Developer",
  "Machine Learning Engineer",
  "Data Scientist",
  "Data Analyst",
  "AI Engineer",
  "Web Developer",
  "Cloud Engineer",
];

export function ProfilePage() {
  const { setProfile: setAuthProfile, refreshSession } = useAuth();
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    college: "",
    degree: "",
    department: "",
    year_of_study: "",
    current_semester: "",
    cgpa: "",
    career_interests: [],
    preferred_job_roles: [],
    technical_skills: [],
    programming_languages: [],
    areas_of_interest: [],
    learning_preferences: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiRequest("/student/profile");
        if (active && res.profile) {
          setForm({
            ...res.profile,
            cgpa: res.profile.cgpa !== null && res.profile.cgpa !== undefined ? String(res.profile.cgpa) : "",
          });
        }
      } catch (err) {
        if (active) setStatus({ type: "error", message: err.message });
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleFieldChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: "", message: "" });
    setSaving(true);
    try {
      const payload = {
        ...form,
        cgpa: form.cgpa === "" ? null : Number(form.cgpa),
      };
      const res = await apiRequest("/student/profile", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      setAuthProfile(res.profile);
      await refreshSession();
      setStatus({ type: "success", message: "Your student profile has been saved." });
    } catch (err) {
      setStatus({ type: "error", message: err.message });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-[#94A3B8]">
        <Loader2 className="w-5 h-5 animate-spin mr-2 text-[#4F8CFF]" />
        Loading profile...
      </div>
    );
  }

  const inputClass =
    "w-full bg-[#0D1117] border border-[#273444] rounded-lg px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/60 focus:outline-none focus:border-[#4F8CFF]";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#F1F5F9]">My Profile</h1>
          <p className="text-sm text-[#94A3B8] mt-1">
            Keep your academic background and technical skills up to date for accurate career matching.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#4F8CFF] hover:bg-[#4F8CFF]/90 disabled:opacity-60 text-[#0D1117] text-sm font-semibold transition-colors"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? "Saving..." : "Save Profile"}
        </button>
      </div>

      {status.message && (
        <Alert
          type={status.type}
          message={status.message}
          onDismiss={() => setStatus({ type: "", message: "" })}
        />
      )}

      <Card>
        <h2 className="text-base font-semibold text-[#F1F5F9] mb-4">Personal & Academic Information</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-[#F1F5F9] mb-1.5">Full Name</label>
            <input
              name="full_name"
              type="text"
              required
              value={form.full_name}
              onChange={handleFieldChange}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#F1F5F9] mb-1.5">Email</label>
            <input
              name="email"
              type="email"
              disabled
              value={form.email}
              className={`${inputClass} opacity-60 cursor-not-allowed`}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-[#F1F5F9] mb-1.5">College</label>
            <input
              name="college"
              type="text"
              value={form.college}
              onChange={handleFieldChange}
              placeholder="Institute / University Name"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#F1F5F9] mb-1.5">Degree</label>
            <input
              name="degree"
              type="text"
              value={form.degree}
              onChange={handleFieldChange}
              placeholder="e.g. B.Tech"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#F1F5F9] mb-1.5">Department</label>
            <input
              name="department"
              type="text"
              value={form.department}
              onChange={handleFieldChange}
              placeholder="e.g. Computer Science"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#F1F5F9] mb-1.5">Current Semester</label>
            <input
              name="current_semester"
              type="text"
              value={form.current_semester}
              onChange={handleFieldChange}
              placeholder="e.g. 6th Semester"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#F1F5F9] mb-1.5">CGPA (out of 10)</label>
            <input
              name="cgpa"
              type="number"
              step="0.01"
              min="0"
              max="10"
              value={form.cgpa}
              onChange={handleFieldChange}
              placeholder="e.g. 8.45"
              className={inputClass}
            />
          </div>
        </div>
      </Card>

      <Card className="space-y-6">
        <h2 className="text-base font-semibold text-[#F1F5F9]">Career & Skill Information</h2>

        <TagInput
          label="Programming Languages"
          values={form.programming_languages}
          onChange={(vals) => setForm((p) => ({ ...p, programming_languages: vals }))}
          placeholder="Add a language (e.g. Python, Java, C++)"
          suggestions={SUGGESTED_LANGUAGES}
        />

        <TagInput
          label="Technical Skills & Frameworks"
          values={form.technical_skills}
          onChange={(vals) => setForm((p) => ({ ...p, technical_skills: vals }))}
          placeholder="Add a technical skill (e.g. Machine Learning, React, Docker)"
          suggestions={SUGGESTED_SKILLS}
          tagTone="secondary"
        />

        <TagInput
          label="Preferred Job Roles"
          values={form.preferred_job_roles}
          onChange={(vals) => setForm((p) => ({ ...p, preferred_job_roles: vals }))}
          placeholder="Add a target job role"
          suggestions={SUGGESTED_ROLES}
        />

        <TagInput
          label="Career Interests"
          values={form.career_interests}
          onChange={(vals) => setForm((p) => ({ ...p, career_interests: vals }))}
          placeholder="e.g. Backend Engineering, Applied AI, Cloud Infrastructure"
        />

        <TagInput
          label="Areas of Interest"
          values={form.areas_of_interest}
          onChange={(vals) => setForm((p) => ({ ...p, areas_of_interest: vals }))}
          placeholder="e.g. Natural Language Processing, Distributed Systems"
        />

        <div>
          <label className="block text-sm font-medium text-[#F1F5F9] mb-1.5">
            Learning Preferences
          </label>
          <input
            name="learning_preferences"
            type="text"
            value={form.learning_preferences}
            onChange={handleFieldChange}
            placeholder="e.g. Hands-on projects, official docs, weekly milestones"
            className={inputClass}
          />
        </div>
      </Card>
    </form>
  );
}

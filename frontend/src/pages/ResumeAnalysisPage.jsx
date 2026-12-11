import React, { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  FileText,
  Loader2,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { apiRequest } from "../api/client";
import { Alert, Card } from "../components/ui/Common";
import { TagInput } from "../components/ui/TagInput";

function formatBytes(bytes) {
  if (!bytes) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ResumeAnalysisPage() {
  const fileInputRef = useRef(null);
  const [resume, setResume] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [savingSkills, setSavingSkills] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });

  const [editableSkills, setEditableSkills] = useState({
    programming_languages: [],
    technical_skills: [],
    frameworks_and_tools: [],
  });

  const syncEditableFromResume = (resObj) => {
    const parsed = resObj?.parsed_data;
    if (parsed) {
      setEditableSkills({
        programming_languages: parsed.programming_languages || [],
        technical_skills: parsed.technical_skills || [],
        frameworks_and_tools: parsed.frameworks_and_tools || [],
      });
    } else {
      setEditableSkills({
        programming_languages: [],
        technical_skills: [],
        frameworks_and_tools: [],
      });
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiRequest("/resume/results");
        if (active) {
          setResume(res.resume);
          syncEditableFromResume(res.resume);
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

  const handleFilePick = async (file) => {
    if (!file) return;
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!["pdf", "docx"].includes(ext)) {
      setStatus({ type: "error", message: "Only PDF and DOCX resume files are supported." });
      return;
    }

    setSelectedFile(file);
    setStatus({ type: "", message: "" });
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await apiRequest("/resume/upload", {
        method: "POST",
        body: formData,
      });
      setResume(res.resume);
      syncEditableFromResume(res.resume);
      setStatus({
        type: "success",
        message: `Uploaded "${res.resume.original_filename}". Click "Analyze Resume" to extract skills and details.`,
      });
    } catch (err) {
      setStatus({ type: "error", message: err.message });
    } finally {
      setUploading(false);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleAnalyze = async () => {
    if (!resume) return;
    setStatus({ type: "", message: "" });
    setAnalyzing(true);
    try {
      const res = await apiRequest("/resume/analyze", {
        method: "POST",
        body: JSON.stringify({ resume_id: resume.id }),
      });
      setResume(res.resume);
      syncEditableFromResume(res.resume);
      setStatus({
        type: "success",
        message: "Resume parsed using NLP. Review your extracted skills below and save them to your profile.",
      });
    } catch (err) {
      setStatus({ type: "error", message: err.message });
    } finally {
      setAnalyzing(false);
    }
  };

  const handleRemoveResume = async () => {
    setStatus({ type: "", message: "" });
    try {
      await apiRequest("/resume", { method: "DELETE" });
      setResume(null);
      syncEditableFromResume(null);
      setStatus({ type: "info", message: "Uploaded resume removed." });
    } catch (err) {
      setStatus({ type: "error", message: err.message });
    }
  };

  const handleSaveReviewedSkills = async () => {
    setStatus({ type: "", message: "" });
    setSavingSkills(true);
    try {
      const res = await apiRequest("/resume/skills", {
        method: "PUT",
        body: JSON.stringify(editableSkills),
      });
      setResume(res.resume);
      setStatus({
        type: "success",
        message: "Verified skills saved to your student profile. Career Recommendations will now reflect these skills.",
      });
    } catch (err) {
      setStatus({ type: "error", message: err.message });
    } finally {
      setSavingSkills(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-[#94A3B8]">
        <Loader2 className="w-5 h-5 animate-spin mr-2 text-[#4F8CFF]" />
        Loading resume workspace...
      </div>
    );
  }

  const parsed = resume?.parsed_data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#F1F5F9]">Resume Analysis</h1>
        <p className="text-sm text-[#94A3B8] mt-1">
          Upload your PDF or DOCX resume to extract your qualifications, projects, experience, and technical skills using NLP.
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
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#F1F5F9]">Upload Resume</h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Supported formats: PDF (.pdf) and Word Document (.docx), max 10 MB.
            </p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="hidden"
            onChange={(e) => handleFilePick(e.target.files?.[0])}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#0D1117] border border-[#273444] hover:border-[#4F8CFF] text-sm font-medium text-[#F1F5F9] transition-colors"
          >
            {uploading ? <Loader2 className="w-4 h-4 animate-spin text-[#4F8CFF]" /> : <Upload className="w-4 h-4 text-[#4F8CFF]" />}
            {resume ? "Replace Resume" : "Choose PDF or DOCX"}
          </button>
        </div>

        {(resume || selectedFile) && (
          <div className="mt-5 p-4 rounded-lg bg-[#0D1117] border border-[#273444] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-[#161F2B] border border-[#273444] flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5 text-[#4F8CFF]" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#F1F5F9] truncate">
                  {selectedFile ? selectedFile.name : resume.original_filename}
                </p>
                <p className="text-xs text-[#94A3B8]">
                  {resume
                    ? `${resume.file_type.toUpperCase()} • ${formatBytes(resume.file_size_bytes)} • Status: ${resume.status}`
                    : "Uploading..."}
                </p>
              </div>
            </div>

            {resume && (
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleRemoveResume}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#273444] text-xs font-medium text-[#94A3B8] hover:text-[#F1F5F9] hover:border-[#F59E0B] transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
                <button
                  type="button"
                  disabled={analyzing}
                  onClick={handleAnalyze}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#4F8CFF] hover:bg-[#4F8CFF]/90 disabled:opacity-60 text-[#0D1117] text-sm font-semibold transition-colors"
                >
                  {analyzing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : parsed ? (
                    <RefreshCw className="w-4 h-4" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  {analyzing ? "Analyzing..." : "Analyze Resume"}
                </button>
              </div>
            )}
          </div>
        )}
      </Card>

      {parsed && (
        <>
          {/* Editable Skill Review Section */}
          <Card className="space-y-5 border-[#4F8CFF]/30">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#F1F5F9]">
                  Review & Confirm Extracted Skills
                </h2>
                <p className="text-xs text-[#94A3B8] mt-0.5">
                  Add any missed skills or remove false positives before saving to your profile.
                </p>
              </div>
              <button
                type="button"
                disabled={savingSkills}
                onClick={handleSaveReviewedSkills}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#22C55E] hover:bg-[#22C55E]/90 disabled:opacity-60 text-[#0D1117] text-sm font-semibold transition-colors"
              >
                {savingSkills ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : resume.status === "confirmed" ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {savingSkills ? "Saving..." : "Save Skills to Profile"}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-5">
              <TagInput
                label="Programming Languages"
                values={editableSkills.programming_languages}
                onChange={(vals) =>
                  setEditableSkills((p) => ({ ...p, programming_languages: vals }))
                }
                placeholder="Add programming language"
              />
              <TagInput
                label="Technical Skills"
                values={editableSkills.technical_skills}
                onChange={(vals) =>
                  setEditableSkills((p) => ({ ...p, technical_skills: vals }))
                }
                placeholder="Add technical skill"
                tagTone="secondary"
              />
              <TagInput
                label="Frameworks & Tools"
                values={editableSkills.frameworks_and_tools}
                onChange={(vals) =>
                  setEditableSkills((p) => ({ ...p, frameworks_and_tools: vals }))
                }
                placeholder="Add framework or tool"
              />
            </div>
          </Card>

          {/* Organized Extracted Sections */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card>
              <h3 className="text-sm font-semibold text-[#F1F5F9] mb-3">1. Personal Details</h3>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-[#94A3B8]">Name</dt>
                  <dd className="text-[#F1F5F9] text-right">{parsed.personal_details?.name || "Not detected"}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#94A3B8]">Email</dt>
                  <dd className="text-[#F1F5F9] text-right">{parsed.personal_details?.email || "Not detected"}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#94A3B8]">Phone</dt>
                  <dd className="text-[#F1F5F9] text-right">{parsed.personal_details?.phone || "Not detected"}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#94A3B8]">GitHub</dt>
                  <dd className="text-[#4F8CFF] text-right truncate">{parsed.personal_details?.github || "Not detected"}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#94A3B8]">LinkedIn</dt>
                  <dd className="text-[#4F8CFF] text-right truncate">{parsed.personal_details?.linkedin || "Not detected"}</dd>
                </div>
              </dl>
            </Card>

            <SectionListCard
              title="2. Educational Qualifications"
              items={parsed.educational_qualifications}
              emptyText="No explicit education section lines detected."
            />
            <SectionListCard
              title="6. Projects"
              items={parsed.projects}
              emptyText="No projects section lines detected."
            />
            <SectionListCard
              title="7. Internships"
              items={parsed.internships}
              emptyText="No internship entries detected."
            />
            <SectionListCard
              title="8. Certifications"
              items={parsed.certifications}
              emptyText="No certification entries detected."
            />
            <SectionListCard
              title="9. Work Experience"
              items={parsed.work_experience}
              emptyText="No work experience section entries detected."
            />
          </div>
        </>
      )}
    </div>
  );
}

function SectionListCard({ title, items = [], emptyText }) {
  return (
    <Card>
      <h3 className="text-sm font-semibold text-[#F1F5F9] mb-3">{title}</h3>
      {items && items.length > 0 ? (
        <ul className="space-y-2 text-sm text-[#94A3B8] list-disc pl-4">
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed text-[#F1F5F9]/90">
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-[#94A3B8]">{emptyText}</p>
      )}
    </Card>
  );
}

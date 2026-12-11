import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  FileText,
  Layers,
  Loader2,
  Target,
  Upload,
  UserCheck,
} from "lucide-react";
import { apiRequest } from "../api/client";
import { Alert, Card, EmptyState, ProgressBar } from "../components/ui/Common";

export function DashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiRequest("/student/dashboard");
        if (active) setData(res);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-[#94A3B8]">
        <Loader2 className="w-5 h-5 animate-spin mr-2 text-[#4F8CFF]" />
        Loading dashboard...
      </div>
    );
  }

  if (error) {
    return <Alert type="error" message={error} />;
  }

  const summary = data?.summary || {};
  const topRecs = data?.top_recommendations || [];
  const skillOverview = data?.skill_overview;
  const learningProgress = data?.learning_progress;

  const isBrandNewStudent =
    summary.resume_status === "Not Uploaded" &&
    (summary.skills_identified_count || 0) === 0 &&
    topRecs.length === 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#F1F5F9]">
          Welcome back, {data?.student_name || "Student"}
        </h1>
        <p className="text-sm text-[#94A3B8] mt-1">
          Track your skills, explore career opportunities and plan your professional growth.
        </p>
      </div>

      {/* Four summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium uppercase tracking-wider text-[#94A3B8]">
              Resume Status
            </span>
            <FileText className="w-4 h-4 text-[#4F8CFF]" />
          </div>
          <p className="text-xl font-semibold text-[#F1F5F9]">
            {summary.resume_status || "Not Uploaded"}
          </p>
          <p className="text-xs text-[#94A3B8] mt-1 truncate">
            {summary.resume_filename || "Upload PDF or DOCX resume"}
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium uppercase tracking-wider text-[#94A3B8]">
              Skills Identified
            </span>
            <Layers className="w-4 h-4 text-[#36CFC9]" />
          </div>
          <p className="text-xl font-semibold text-[#F1F5F9]">
            {summary.skills_identified_count ?? 0}
          </p>
          <p className="text-xs text-[#94A3B8] mt-1">
            Verified from profile & resume
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium uppercase tracking-wider text-[#94A3B8]">
              Career Match
            </span>
            <Briefcase className="w-4 h-4 text-[#22C55E]" />
          </div>
          <p className="text-xl font-semibold text-[#F1F5F9]">
            {summary.top_career_match !== null && summary.top_career_match !== undefined
              ? `${summary.top_career_match}%`
              : "—"}
          </p>
          <p className="text-xs text-[#94A3B8] mt-1 truncate">
            {summary.top_career_title || "Run career matching"}
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium uppercase tracking-wider text-[#94A3B8]">
              Missing Skills
            </span>
            <Target className="w-4 h-4 text-[#F59E0B]" />
          </div>
          <p className="text-xl font-semibold text-[#F1F5F9]">
            {summary.missing_skills_count !== null && summary.missing_skills_count !== undefined
              ? summary.missing_skills_count
              : "—"}
          </p>
          <p className="text-xs text-[#94A3B8] mt-1">
            {skillOverview ? `For ${skillOverview.target_role}` : "Run skill gap analysis"}
          </p>
        </Card>
      </div>

      {isBrandNewStudent && (
        <Card className="border-[#4F8CFF]/40">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#F1F5F9]">
                Get started with CareerPath AI
              </h2>
              <p className="text-sm text-[#94A3B8] mt-1 max-w-2xl">
                Upload your resume to automatically extract your technical skills, or complete your student profile first. Once your skills are saved, you can generate career recommendations, inspect skill gaps, and build a weekly roadmap.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to="/resume"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#4F8CFF] text-[#0D1117] text-sm font-semibold hover:bg-[#4F8CFF]/90 transition-colors"
              >
                <Upload className="w-4 h-4" />
                Upload Resume
              </Link>
              <Link
                to="/profile"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0D1117] border border-[#273444] text-[#F1F5F9] text-sm font-medium hover:border-[#4F8CFF] transition-colors"
              >
                <UserCheck className="w-4 h-4 text-[#36CFC9]" />
                Complete Profile
              </Link>
            </div>
          </div>
        </Card>
      )}

      {/* Career Recommendations */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#F1F5F9]">Career Recommendations</h2>
            <p className="text-xs text-[#94A3B8]">
              Top matched industry roles calculated from your profile and extracted skills
            </p>
          </div>
          <Link
            to="/careers"
            className="text-sm text-[#4F8CFF] hover:underline inline-flex items-center gap-1"
          >
            View all roles <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {topRecs.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {topRecs.map((rec) => (
              <Card key={rec.job_role_id} className="flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <h3 className="text-base font-semibold text-[#F1F5F9]">{rec.title}</h3>
                    <span className="shrink-0 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#4F8CFF]/15 text-[#4F8CFF] border border-[#4F8CFF]/30">
                      {rec.match_score}% Match
                    </span>
                  </div>
                  <p className="text-sm text-[#94A3B8] leading-relaxed mb-4">
                    {rec.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/careers?role=${rec.slug}`)}
                  className="w-full py-2 px-3 rounded-lg bg-[#0D1117] border border-[#273444] hover:border-[#4F8CFF] text-sm font-medium text-[#F1F5F9] transition-colors"
                >
                  View Details
                </button>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Briefcase}
            title="No career recommendations yet"
            description="Add skills to your profile or analyze your resume, then run the Career Recommendation Engine to see your top matching roles."
            action={
              <Link
                to="/careers"
                className="px-4 py-2 rounded-lg bg-[#4F8CFF] text-[#0D1117] text-sm font-semibold hover:bg-[#4F8CFF]/90"
              >
                Explore Career Matching
              </Link>
            }
          />
        )}
      </section>

      {/* Skill Overview & Learning Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#F1F5F9]">Skill Overview</h2>
              <p className="text-xs text-[#94A3B8]">
                {skillOverview
                  ? `Target role: ${skillOverview.target_role}`
                  : "Compare your current skills with an industry role"}
              </p>
            </div>
            <Link to="/skill-gap" className="text-xs text-[#4F8CFF] hover:underline">
              Open Gap Analysis
            </Link>
          </div>

          {skillOverview ? (
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="text-[#94A3B8]">Skill Match</span>
                  <span className="font-semibold text-[#F1F5F9]">
                    {skillOverview.skill_match_percentage}% ({skillOverview.available_count}/
                    {skillOverview.total_required_count})
                  </span>
                </div>
                <ProgressBar value={skillOverview.skill_match_percentage} color="#36CFC9" />
              </div>

              <div>
                <p className="text-xs font-medium text-[#22C55E] mb-2">
                  Existing Skills ({skillOverview.existing_skills.length})
                </p>
                {skillOverview.existing_skills.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {skillOverview.existing_skills.map((s) => (
                      <span
                        key={s}
                        className="px-2 py-0.5 rounded bg-[#22C55E]/10 border border-[#22C55E]/30 text-xs text-[#F1F5F9]"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#94A3B8]">No matching skills identified yet.</p>
                )}
              </div>

              <div>
                <p className="text-xs font-medium text-[#F59E0B] mb-2">
                  Missing Skills ({skillOverview.missing_skills.length})
                </p>
                {skillOverview.missing_skills.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {skillOverview.missing_skills.map((s) => (
                      <span
                        key={s}
                        className="px-2 py-0.5 rounded bg-[#F59E0B]/10 border border-[#F59E0B]/30 text-xs text-[#F1F5F9]"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#22C55E]">All required skills covered.</p>
                )}
              </div>
            </div>
          ) : (
            <div className="py-6 text-center">
              <p className="text-sm text-[#94A3B8] mb-3">
                Run a Skill Gap Analysis to view your matched and missing skills.
              </p>
              <Link
                to="/skill-gap"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0D1117] border border-[#273444] hover:border-[#4F8CFF] text-xs font-medium text-[#F1F5F9]"
              >
                Analyze Skill Gap
              </Link>
            </div>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#F1F5F9]">Learning Progress</h2>
              <p className="text-xs text-[#94A3B8]">
                {learningProgress
                  ? `Goal: ${learningProgress.career_goal}`
                  : "Personalized weekly study plan"}
              </p>
            </div>
            <Link to="/roadmap" className="text-xs text-[#4F8CFF] hover:underline">
              Open Roadmap
            </Link>
          </div>

          {learningProgress ? (
            <div className="space-y-5">
              <div>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="text-[#94A3B8]">Overall Roadmap Progress</span>
                  <span className="font-semibold text-[#F1F5F9]">
                    {learningProgress.overall_progress}%
                  </span>
                </div>
                <ProgressBar value={learningProgress.overall_progress} color="#4F8CFF" height="h-2.5" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[#0D1117] border border-[#273444] rounded-lg p-3.5">
                  <div className="flex items-center gap-2 text-xs text-[#94A3B8] mb-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E]" />
                    Completed Topics
                  </div>
                  <p className="text-xl font-semibold text-[#F1F5F9]">
                    {learningProgress.completed_topics}
                  </p>
                </div>
                <div className="bg-[#0D1117] border border-[#273444] rounded-lg p-3.5">
                  <div className="flex items-center gap-2 text-xs text-[#94A3B8] mb-1">
                    <Target className="w-3.5 h-3.5 text-[#F59E0B]" />
                    Pending Topics
                  </div>
                  <p className="text-xl font-semibold text-[#F1F5F9]">
                    {learningProgress.pending_topics}
                  </p>
                </div>
              </div>

              <Link
                to="/roadmap"
                className="block text-center w-full py-2 px-3 rounded-lg bg-[#0D1117] border border-[#273444] hover:border-[#4F8CFF] text-sm font-medium text-[#F1F5F9]"
              >
                Continue Learning Plan
              </Link>
            </div>
          ) : (
            <div className="py-6 text-center">
              <p className="text-sm text-[#94A3B8] mb-3">
                No active learning roadmap yet. Generate one from Skill Gap Analysis once you pick a target role.
              </p>
              <Link
                to="/skill-gap"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0D1117] border border-[#273444] hover:border-[#4F8CFF] text-xs font-medium text-[#F1F5F9]"
              >
                Select Target Role
              </Link>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

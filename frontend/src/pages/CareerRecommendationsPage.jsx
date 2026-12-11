import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Target,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiRequest } from "../api/client";
import { Alert, Card, EmptyState, ProgressBar } from "../components/ui/Common";

export function CareerRecommendationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedSlug = searchParams.get("role");

  const [recommendations, setRecommendations] = useState([]);
  const [selectedRole, setSelectedRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [calculating, setCalculating] = useState(false);
  const [error, setError] = useState("");

  const runCalculation = async (silent = false) => {
    if (!silent) setCalculating(true);
    setError("");
    try {
      const res = await apiRequest("/careers/recommend", { method: "POST" });
      const list = res.recommendations || [];
      setRecommendations(list);
      if (list.length > 0) {
        const preselected = requestedSlug
          ? list.find((r) => r.slug === requestedSlug)
          : null;
        setSelectedRole(preselected || list[0]);
      } else {
        setSelectedRole(null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setCalculating(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    runCalculation(true);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-[#94A3B8]">
        <Loader2 className="w-5 h-5 animate-spin mr-2 text-[#4F8CFF]" />
        Calculating career recommendations...
      </div>
    );
  }

  const chartData = recommendations.slice(0, 6).map((r) => ({
    name: r.title.replace(" Engineer", " Eng.").replace(" Developer", " Dev."),
    match: r.match_score,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#F1F5F9]">Career Recommendations</h1>
          <p className="text-sm text-[#94A3B8] mt-1">
            Ranked industry roles computed from your technical skills, profile interests, and semantic similarity.
          </p>
        </div>
        <button
          type="button"
          disabled={calculating}
          onClick={() => runCalculation(false)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#4F8CFF] hover:bg-[#4F8CFF]/90 disabled:opacity-60 text-[#0D1117] text-sm font-semibold transition-colors"
        >
          {calculating ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          {calculating ? "Recalculating..." : "Recalculate Matches"}
        </button>
      </div>

      {error && <Alert type="error" message={error} onDismiss={() => setError("")} />}

      {recommendations.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="Insufficient profile data for recommendations"
          description="Upload and analyze your resume or add technical skills and career interests in My Profile so we can calculate real match scores across all 10 career tracks."
          action={
            <div className="flex flex-wrap gap-3 justify-center">
              <Link
                to="/resume"
                className="px-4 py-2 rounded-lg bg-[#4F8CFF] text-[#0D1117] text-sm font-semibold"
              >
                Analyze Resume
              </Link>
              <Link
                to="/profile"
                className="px-4 py-2 rounded-lg bg-[#0D1117] border border-[#273444] text-[#F1F5F9] text-sm font-medium"
              >
                Update Profile
              </Link>
            </div>
          }
        />
      ) : (
        <>
          {/* Top role score comparison chart */}
          <Card>
            <h2 className="text-base font-semibold text-[#F1F5F9] mb-4">
              Top Career Match Comparison (%)
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 5, right: 16, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#273444" vertical={false} />
                  <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} tickLine={false} />
                  <YAxis domain={[0, 100]} stroke="#94A3B8" fontSize={12} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#111821",
                      borderColor: "#273444",
                      color: "#F1F5F9",
                      borderRadius: "8px",
                    }}
                    formatter={(val) => [`${val}%`, "Match Score"]}
                  />
                  <Bar dataKey="match" fill="#4F8CFF" radius={[4, 4, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Ranked list */}
            <div className="lg:col-span-5 space-y-3">
              {recommendations.map((rec, index) => {
                const isSelected = selectedRole?.job_role_id === rec.job_role_id;
                return (
                  <button
                    key={rec.job_role_id}
                    type="button"
                    onClick={() => setSelectedRole(rec)}
                    className={`w-full text-left p-4 rounded-xl border transition-colors ${
                      isSelected
                        ? "bg-[#161F2B] border-[#4F8CFF]"
                        : "bg-[#161F2B] border-[#273444] hover:border-[#4F8CFF]/50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-xs font-medium text-[#94A3B8]">
                        Rank #{index + 1}
                      </span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#4F8CFF]/15 text-[#4F8CFF]">
                        {rec.match_score}% Match
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-[#F1F5F9]">{rec.title}</h3>
                    <div className="mt-2.5">
                      <ProgressBar value={rec.match_score} color="#4F8CFF" height="h-1.5" />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Career Details */}
            {selectedRole && (
              <div className="lg:col-span-7">
                <Card className="sticky top-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#273444] pb-4">
                    <div>
                      <span className="text-xs uppercase tracking-wider text-[#36CFC9] font-medium">
                        Role Breakdown
                      </span>
                      <h2 className="text-xl font-semibold text-[#F1F5F9] mt-1">
                        {selectedRole.title}
                      </h2>
                    </div>
                    <div className="text-left sm:text-right shrink-0">
                      <p className="text-2xl font-semibold text-[#4F8CFF]">
                        {selectedRole.match_score}%
                      </p>
                      <p className="text-xs text-[#94A3B8]">Overall Fit</p>
                    </div>
                  </div>

                  <p className="text-sm text-[#94A3B8] leading-relaxed">
                    {selectedRole.description}
                  </p>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-[#0D1117] border border-[#273444] rounded-lg p-3">
                      <p className="text-xs text-[#94A3B8]">Weighted Skill Score</p>
                      <p className="text-base font-semibold text-[#F1F5F9] mt-0.5">
                        {selectedRole.weighted_skill_score}%
                      </p>
                    </div>
                    <div className="bg-[#0D1117] border border-[#273444] rounded-lg p-3">
                      <p className="text-xs text-[#94A3B8]">Semantic Context Score</p>
                      <p className="text-base font-semibold text-[#F1F5F9] mt-0.5">
                        {selectedRole.semantic_score}%
                      </p>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8] mb-2">
                      Core Required Skills
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {(selectedRole.required_skills || []).map((req) => (
                        <span
                          key={req.skill_name}
                          className="px-2.5 py-1 rounded-md text-xs bg-[#0D1117] border border-[#273444] text-[#F1F5F9]"
                        >
                          {req.skill_name}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#22C55E] mb-2 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Skills Already Possessed ({selectedRole.matched_skills.length})
                    </h3>
                    {selectedRole.matched_skills.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {selectedRole.matched_skills.map((s) => (
                          <span
                            key={s}
                            className="px-2.5 py-1 rounded-md text-xs bg-[#22C55E]/10 border border-[#22C55E]/30 text-[#F1F5F9]"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[#94A3B8]">
                        None of the core skills matched yet.
                      </p>
                    )}
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B] mb-2 flex items-center gap-1.5">
                      <Target className="w-3.5 h-3.5" />
                      Skills to Improve ({selectedRole.missing_skills.length})
                    </h3>
                    {selectedRole.missing_skills.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {selectedRole.missing_skills.map((s) => (
                          <span
                            key={s}
                            className="px-2.5 py-1 rounded-md text-xs bg-[#F59E0B]/10 border border-[#F59E0B]/30 text-[#F1F5F9]"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[#22C55E]">
                        You meet all core required skills for this role.
                      </p>
                    )}
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/skill-gap?roleId=${selectedRole.job_role_id}`)}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#4F8CFF] hover:bg-[#4F8CFF]/90 text-[#0D1117] text-sm font-semibold transition-colors"
                    >
                      Run Full Skill Gap Analysis
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </Card>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

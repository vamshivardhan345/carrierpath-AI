import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  PlusCircle,
  Sparkles,
  Target,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiRequest } from "../api/client";
import { Alert, Card, ProgressBar } from "../components/ui/Common";

export function SkillGapPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const roleIdParam = searchParams.get("roleId");

  const [careers, setCareers] = useState([]);
  const [selectedRoleId, setSelectedRoleId] = useState("");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [generatingRoadmap, setGeneratingRoadmap] = useState(false);
  const [error, setError] = useState("");

  const runAnalysis = async (roleId) => {
    if (!roleId) return;
    setAnalyzing(true);
    setError("");
    try {
      const res = await apiRequest("/skills/analyze", {
        method: "POST",
        body: JSON.stringify({ job_role_id: Number(roleId) }),
      });
      setReport(res.report);
    } catch (err) {
      setError(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [careersRes, latestGapRes] = await Promise.all([
          apiRequest("/careers"),
          apiRequest("/skills/gap-report"),
        ]);
        if (!active) return;

        const roleList = careersRes.careers || [];
        setCareers(roleList);

        const initialId =
          roleIdParam ||
          (latestGapRes.report ? String(latestGapRes.report.job_role_id) : roleList[0] ? String(roleList[0].id) : "");

        setSelectedRoleId(initialId);

        if (roleIdParam) {
          await runAnalysis(roleIdParam);
        } else if (latestGapRes.report) {
          setReport(latestGapRes.report);
        } else if (initialId) {
          await runAnalysis(initialId);
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [roleIdParam]);

  const handleGenerateRoadmap = async () => {
    if (!selectedRoleId) return;
    setError("");
    setGeneratingRoadmap(true);
    try {
      await apiRequest("/roadmap/generate", {
        method: "POST",
        body: JSON.stringify({ job_role_id: Number(selectedRoleId) }),
      });
      navigate("/roadmap");
    } catch (err) {
      setError(err.message);
    } finally {
      setGeneratingRoadmap(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-[#94A3B8]">
        <Loader2 className="w-5 h-5 animate-spin mr-2 text-[#4F8CFF]" />
        Loading skill gap analysis...
      </div>
    );
  }

  const comparisonData = report
    ? [
        { label: "Required Skills", count: report.total_required_count, fill: "#4F8CFF" },
        { label: "Skills You Have", count: report.available_count, fill: "#22C55E" },
        { label: "Missing Skills", count: report.missing_count, fill: "#F59E0B" },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#F1F5F9]">Industry Skill Gap Analysis</h1>
        <p className="text-sm text-[#94A3B8] mt-1">
          Select a target industry role to compare your verified skills against weighted role requirements.
        </p>
      </div>

      {error && <Alert type="error" message={error} onDismiss={() => setError("")} />}

      <Card>
        <div className="flex flex-col sm:flex-row sm:items-end gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-[#F1F5F9] mb-1.5">
              Target Career Role
            </label>
            <select
              value={selectedRoleId}
              onChange={(e) => {
                setSelectedRoleId(e.target.value);
                runAnalysis(e.target.value);
              }}
              className="w-full bg-[#0D1117] border border-[#273444] rounded-lg px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:outline-none focus:border-[#4F8CFF]"
            >
              {careers.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.title}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            disabled={analyzing || !selectedRoleId}
            onClick={() => runAnalysis(selectedRoleId)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0D1117] border border-[#273444] hover:border-[#4F8CFF] text-sm font-medium text-[#F1F5F9] transition-colors"
          >
            {analyzing ? <Loader2 className="w-4 h-4 animate-spin text-[#4F8CFF]" /> : <Target className="w-4 h-4 text-[#4F8CFF]" />}
            Compare Skills
          </button>
          <button
            type="button"
            disabled={generatingRoadmap || !selectedRoleId}
            onClick={handleGenerateRoadmap}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#4F8CFF] hover:bg-[#4F8CFF]/90 disabled:opacity-60 text-[#0D1117] text-sm font-semibold transition-colors"
          >
            {generatingRoadmap ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            {generatingRoadmap ? "Generating Roadmap..." : "Generate My Learning Roadmap"}
          </button>
        </div>
      </Card>

      {report && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <p className="text-xs font-medium uppercase tracking-wider text-[#94A3B8]">
                Required Skills
              </p>
              <p className="text-2xl font-semibold text-[#F1F5F9] mt-2">
                {report.total_required_count}
              </p>
            </Card>
            <Card>
              <p className="text-xs font-medium uppercase tracking-wider text-[#94A3B8]">
                Available Skills
              </p>
              <p className="text-2xl font-semibold text-[#22C55E] mt-2">
                {report.available_count}
              </p>
            </Card>
            <Card>
              <p className="text-xs font-medium uppercase tracking-wider text-[#94A3B8]">
                Missing Skills
              </p>
              <p className="text-2xl font-semibold text-[#F59E0B] mt-2">
                {report.missing_count}
              </p>
            </Card>
            <Card>
              <p className="text-xs font-medium uppercase tracking-wider text-[#94A3B8]">
                Weighted Skill Match
              </p>
              <p className="text-2xl font-semibold text-[#4F8CFF] mt-2">
                {report.match_percentage}%
              </p>
              <div className="mt-2">
                <ProgressBar value={report.match_percentage} color="#36CFC9" height="h-1.5" />
              </div>
            </Card>
          </div>

          <Card>
            <h2 className="text-base font-semibold text-[#F1F5F9] mb-4">
              Skill Comparison — {report.job_role_title}
            </h2>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#273444" vertical={false} />
                  <XAxis dataKey="label" stroke="#94A3B8" fontSize={12} tickLine={false} />
                  <YAxis allowDecimals={false} stroke="#94A3B8" fontSize={12} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#111821",
                      borderColor: "#273444",
                      color: "#F1F5F9",
                      borderRadius: "8px",
                    }}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={56}>
                    {comparisonData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <Card>
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle2 className="w-4 h-4 text-[#22C55E]" />
                <h3 className="text-base font-semibold text-[#F1F5F9]">Skills You Have</h3>
              </div>
              {report.skills_you_have.length > 0 ? (
                <div className="space-y-2">
                  {report.skills_you_have.map((skill) => (
                    <div
                      key={skill.skill_name}
                      className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#0D1117] border border-[#273444]"
                    >
                      <span className="text-sm text-[#F1F5F9]">{skill.skill_name}</span>
                      <span className="text-xs text-[#22C55E]">Weight {skill.weight}/5</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#94A3B8]">
                  None of the required skills for this role are in your profile yet.
                </p>
              )}
            </Card>

            <Card>
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="w-4 h-4 text-[#F59E0B]" />
                <h3 className="text-base font-semibold text-[#F1F5F9]">Missing Skills</h3>
              </div>
              {report.missing_skills.length > 0 ? (
                <div className="space-y-2">
                  {report.missing_skills.map((skill) => (
                    <div
                      key={skill.skill_name}
                      className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#0D1117] border border-[#273444]"
                    >
                      <span className="text-sm text-[#F1F5F9]">{skill.skill_name}</span>
                      <span className="text-xs text-[#F59E0B]">Priority {skill.weight}/5</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#22C55E]">
                  No missing core skills for this role.
                </p>
              )}
            </Card>

            <Card>
              <div className="flex items-center gap-2 mb-3">
                <PlusCircle className="w-4 h-4 text-[#36CFC9]" />
                <h3 className="text-base font-semibold text-[#F1F5F9]">Additional Skills</h3>
              </div>
              {report.additional_skills.length > 0 ? (
                <div className="space-y-2">
                  {report.additional_skills.map((skill) => (
                    <div
                      key={skill.skill_name}
                      className="px-3 py-2 rounded-lg bg-[#0D1117] border border-[#273444]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-[#F1F5F9]">{skill.skill_name}</span>
                        <span
                          className={`text-xs ${
                            skill.already_possessed ? "text-[#36CFC9]" : "text-[#94A3B8]"
                          }`}
                        >
                          {skill.already_possessed ? "In Profile" : "Recommended"}
                        </span>
                      </div>
                      <p className="text-xs text-[#94A3B8] mt-0.5">{skill.reason}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#94A3B8]">No additional skills listed.</p>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

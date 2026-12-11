import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  CheckCircle2,
  Circle,
  ExternalLink,
  FolderGit2,
  Loader2,
  Map,
} from "lucide-react";
import { apiRequest } from "../api/client";
import { Alert, Card, EmptyState, ProgressBar } from "../components/ui/Common";

export function LearningRoadmapPage() {
  const [roadmap, setRoadmap] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");

  const fetchRoadmap = async (roadmapId = null) => {
    setError("");
    try {
      const qs = roadmapId ? `?roadmap_id=${roadmapId}` : "";
      const res = await apiRequest(`/roadmap${qs}`);
      setRoadmap(res.roadmap);
      setHistory(res.history || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoadmap();
  }, []);

  const toggleTopicCompletion = async (topic) => {
    setUpdatingId(topic.id);
    setError("");
    try {
      const res = await apiRequest("/roadmap/progress", {
        method: "PUT",
        body: JSON.stringify({
          topic_id: topic.id,
          is_completed: !topic.is_completed,
        }),
      });
      setRoadmap(res.roadmap);
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-[#94A3B8]">
        <Loader2 className="w-5 h-5 animate-spin mr-2 text-[#4F8CFF]" />
        Loading learning roadmap...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#F1F5F9]">Learning Roadmap</h1>
          <p className="text-sm text-[#94A3B8] mt-1">
            Personalized AI-generated weekly study plan tailored to close your industry skill gaps.
          </p>
        </div>

        {history.length > 1 && (
          <select
            value={roadmap?.id || ""}
            onChange={(e) => fetchRoadmap(e.target.value)}
            className="bg-[#161F2B] border border-[#273444] rounded-lg px-3.5 py-2 text-sm text-[#F1F5F9] focus:outline-none focus:border-[#4F8CFF]"
          >
            {history.map((item) => (
              <option key={item.id} value={item.id}>
                {item.career_goal} ({item.estimated_weeks} weeks)
              </option>
            ))}
          </select>
        )}
      </div>

      {error && <Alert type="error" message={error} onDismiss={() => setError("")} />}

      {!roadmap ? (
        <EmptyState
          icon={Map}
          title="No learning roadmap generated yet"
          description="Select a target career role in Skill Gap Analysis and click 'Generate My Learning Roadmap' to build a personalized Gemini AI roadmap."
          action={
            <Link
              to="/skill-gap"
              className="px-4 py-2 rounded-lg bg-[#4F8CFF] text-[#0D1117] text-sm font-semibold hover:bg-[#4F8CFF]/90"
            >
              Go to Skill Gap Analysis
            </Link>
          }
        />
      ) : (
        <>
          {/* Summary Progress Card */}
          <Card>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
              <div>
                <span className="text-xs font-medium uppercase tracking-wider text-[#36CFC9]">
                  Target Career Goal
                </span>
                <h2 className="text-xl font-semibold text-[#F1F5F9] mt-0.5">
                  {roadmap.career_goal}
                </h2>
                {roadmap.summary && (
                  <p className="text-sm text-[#94A3B8] mt-1.5 max-w-3xl leading-relaxed">
                    {roadmap.summary}
                  </p>
                )}
              </div>

              <div className="bg-[#0D1117] border border-[#273444] rounded-lg px-4 py-3 shrink-0 text-left md:text-right">
                <p className="text-xs text-[#94A3B8]">Overall Completion</p>
                <p className="text-2xl font-semibold text-[#4F8CFF]">
                  {roadmap.overall_progress}%
                </p>
                <p className="text-xs text-[#94A3B8]">
                  {roadmap.completed_topics} of {roadmap.total_topics} topics done
                </p>
              </div>
            </div>

            <ProgressBar value={roadmap.overall_progress} color="#22C55E" height="h-2.5" />
          </Card>

          {/* Vertical Timeline */}
          <div className="relative space-y-5 pl-6 before:content-[''] before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-px before:bg-[#273444]">
            {roadmap.topics.map((topic) => {
              const isBusy = updatingId === topic.id;
              return (
                <div key={topic.id} className="relative">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => toggleTopicCompletion(topic)}
                    aria-label={`Mark Week ${topic.week_number} ${topic.is_completed ? "pending" : "completed"}`}
                    className="absolute -left-6 top-5 w-5 h-5 rounded-full bg-[#0D1117] flex items-center justify-center"
                  >
                    {topic.is_completed ? (
                      <CheckCircle2 className="w-5 h-5 text-[#22C55E]" />
                    ) : (
                      <Circle className="w-5 h-5 text-[#4F8CFF]" />
                    )}
                  </button>

                  <Card className={topic.is_completed ? "border-[#22C55E]/40" : ""}>
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-semibold uppercase tracking-wider text-[#4F8CFF]">
                            Week {topic.week_number}
                          </span>
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full border ${
                              topic.is_completed
                                ? "bg-[#22C55E]/10 border-[#22C55E]/30 text-[#22C55E]"
                                : "bg-[#F59E0B]/10 border-[#F59E0B]/30 text-[#F59E0B]"
                            }`}
                          >
                            {topic.is_completed ? "Completed" : "Pending"}
                          </span>
                        </div>
                        <h3 className="text-lg font-semibold text-[#F1F5F9]">
                          {topic.topic_name}
                        </h3>
                      </div>

                      <label className="inline-flex items-center gap-2 cursor-pointer select-none px-3 py-1.5 rounded-lg bg-[#0D1117] border border-[#273444] hover:border-[#4F8CFF] text-xs font-medium text-[#F1F5F9] shrink-0">
                        <input
                          type="checkbox"
                          checked={topic.is_completed}
                          disabled={isBusy}
                          onChange={() => toggleTopicCompletion(topic)}
                          className="accent-[#22C55E] w-4 h-4 rounded cursor-pointer"
                        />
                        {isBusy ? "Saving..." : topic.is_completed ? "Completed" : "Mark Complete"}
                      </label>
                    </div>

                    <p className="text-sm text-[#94A3B8] mb-4 leading-relaxed">
                      {topic.description}
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div className="bg-[#0D1117] border border-[#273444] rounded-lg p-3.5">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-[#F1F5F9] mb-2">
                          Learning Objectives
                        </h4>
                        <ul className="space-y-1.5 text-xs text-[#94A3B8] list-disc pl-4">
                          {topic.learning_objectives.map((obj, i) => (
                            <li key={i}>{obj}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="bg-[#0D1117] border border-[#273444] rounded-lg p-3.5">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-[#F1F5F9] mb-2">
                          Important Concepts
                        </h4>
                        <div className="flex flex-wrap gap-1.5">
                          {topic.important_concepts.map((c, i) => (
                            <span
                              key={i}
                              className="px-2 py-1 rounded bg-[#161F2B] border border-[#273444] text-xs text-[#F1F5F9]"
                            >
                              {c}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="bg-[#0D1117] border border-[#273444] rounded-lg p-3.5">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-[#F1F5F9] mb-2">
                          Practical Exercises
                        </h4>
                        <ul className="space-y-1.5 text-xs text-[#94A3B8] list-disc pl-4">
                          {topic.practical_exercises.map((ex, i) => (
                            <li key={i}>{ex}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="bg-[#0D1117] border border-[#273444] rounded-lg p-3.5 space-y-3">
                        {topic.mini_project && (
                          <div>
                            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#36CFC9] mb-1 flex items-center gap-1.5">
                              <FolderGit2 className="w-3.5 h-3.5" />
                              Mini Project
                            </h4>
                            <p className="text-xs text-[#F1F5F9]/90 leading-relaxed">
                              {topic.mini_project}
                            </p>
                          </div>
                        )}

                        {topic.resources && topic.resources.length > 0 && (
                          <div>
                            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#F1F5F9] mb-1.5 flex items-center gap-1.5">
                              <BookOpen className="w-3.5 h-3.5 text-[#4F8CFF]" />
                              Resources
                            </h4>
                            <ul className="space-y-1">
                              {topic.resources.map((res, i) => (
                                <li key={i}>
                                  <a
                                    href={res.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-xs text-[#4F8CFF] hover:underline"
                                  >
                                    {res.title}
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                  {res.resource_type && (
                                    <span className="text-xs text-[#94A3B8] ml-1.5">
                                      ({res.resource_type})
                                    </span>
                                  )}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import api from "../utils/api";

const TIME_OPTIONS = [
  { id: "1_month", label: "1 Month Crash", desc: "High-yield essentials & rapid prep" },
  { id: "3_months", label: "3 Months Balanced", desc: "Thorough coverage + steady practice" },
  { id: "6_months", label: "6 Months In-Depth", desc: "Full mastery & deep dives" },
];

const LEVEL_OPTIONS = [
  { id: "beginner", label: "Beginner", desc: "Start with core concepts & foundations" },
  { id: "intermediate", label: "Intermediate", desc: "Focus on patterns & problem solving" },
  { id: "revision", label: "Revision", desc: "Sharp refresher & mock-heavy flow" },
];

const GOAL_OPTIONS = [
  { id: "service", label: "Service-Based", desc: "CS basics, SQL & core coding" },
  { id: "product", label: "Product-Based", desc: "DSA patterns, CS & system design" },
  { id: "top_tech", label: "Top Tech", desc: "Deep DSA, scale & top-tier mocks" },
];

const STATUS_META = {
  not_started: {
    label: "Not Started",
    color: "var(--text-secondary)",
    bg: "var(--bg-surface-2)",
    border: "var(--border-strong)",
  },
  in_progress: {
    label: "In Progress",
    color: "var(--warning)",
    bg: "var(--warning-soft)",
    border: "var(--warning-border)",
  },
  completed: {
    label: "Completed",
    color: "var(--accent-text)",
    bg: "var(--accent-soft)",
    border: "var(--accent-border)",
  },
};

const PRIORITY_META = {
  essential: { label: "Essential", cls: "badge-accent" },
  recommended: { label: "Recommended", cls: "badge-neutral" },
  deep_dive: { label: "Deep Dive", cls: "badge-warning" },
};

const Roadmap = () => {
  const [roadmap, setRoadmap] = useState(null);
  const [legacyDetected, setLegacyDetected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showBuilder, setShowBuilder] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [updatingTopicId, setUpdatingTopicId] = useState(null);
  const [expandedPhases, setExpandedPhases] = useState({});
  const [expandedTopics, setExpandedTopics] = useState({});
  const [errorMsg, setErrorMsg] = useState("");

  const [targetTime, setTargetTime] = useState("3_months");
  const [currentLevel, setCurrentLevel] = useState("intermediate");
  const [targetGoal, setTargetGoal] = useState("product");
  const [preserveProgress, setPreserveProgress] = useState(true);

  const fetchRoadmap = useCallback(async () => {
    try {
      const res = await api.get("/roadmap");
      const rm = res.data.roadmap;
      setRoadmap(rm);
      setLegacyDetected(Boolean(res.data.legacyDetected));
      if (rm) {
        setTargetTime(rm.targetTime || "3_months");
        setCurrentLevel(rm.currentLevel || "intermediate");
        setTargetGoal(rm.targetGoal || "product");
        const initialPhases = {};
        const firstActive = rm.phases?.find((p) => !p.isPhaseComplete) || rm.phases?.[0];
        if (firstActive) initialPhases[firstActive.phaseId] = true;
        setExpandedPhases((prev) => (Object.keys(prev).length > 0 ? prev : initialPhases));
        setShowBuilder(false);
      } else {
        setShowBuilder(true);
      }
    } catch (err) {
      console.log(err);
      setErrorMsg("Failed to load roadmap.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchRoadmap();
  }, [fetchRoadmap]);

  const handleGenerate = async () => {
    setGenerating(true);
    setErrorMsg("");
    try {
      const res = await api.post("/roadmap/generate", {
        targetTime,
        currentLevel,
        targetGoal,
        preserveProgress: Boolean(roadmap) && preserveProgress,
      });
      const rm = res.data.roadmap;
      setRoadmap(rm);
      setLegacyDetected(false);
      setShowBuilder(false);
      const nextExpanded = {};
      rm.phases?.forEach((p, idx) => {
        if (idx === 0) nextExpanded[p.phaseId] = true;
      });
      setExpandedPhases(nextExpanded);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to generate roadmap.");
    }
    setGenerating(false);
  };

  const handleStatusChange = async (topicId, newStatus) => {
    setUpdatingTopicId(topicId);
    setErrorMsg("");
    try {
      const res = await api.patch(`/roadmap/topic/${topicId}/status`, { status: newStatus });
      setRoadmap(res.data.roadmap);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Could not save topic status.");
    }
    setUpdatingTopicId(null);
  };

  const togglePhase = (phaseId) => {
    setExpandedPhases((prev) => ({ ...prev, [phaseId]: !prev[phaseId] }));
  };

  const toggleTopic = (topicId) => {
    setExpandedTopics((prev) => ({ ...prev, [topicId]: !prev[topicId] }));
  };

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "60vh" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ width: 32, height: 32, border: "2px solid var(--border)", borderTopColor: "var(--accent)", borderRadius: "50%", animation: "spin 0.8s linear infinite", margin: "0 auto 12px" }} />
          <p style={{ fontSize: 13, color: "var(--text-muted)" }}>Loading roadmap...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-enter" style={{ maxWidth: 1080, margin: "0 auto", padding: "32px 24px 64px" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 16, marginBottom: 24 }}>
        <div>
          <p className="section-label" style={{ marginBottom: 6 }}>Self-Paced Learning Path</p>
          <h1 style={{ fontSize: 30, fontWeight: 700, letterSpacing: -0.6, marginBottom: 4 }}>
            Your Roadmap
          </h1>
          <p style={{ fontSize: 14, color: "var(--text-secondary)" }}>
            Phase-wise and topic-wise learning plan with curated internal &amp; external resources.
          </p>
        </div>

        {roadmap && (
          <button
            onClick={() => setShowBuilder((prev) => !prev)}
            className="btn-secondary"
            style={{ padding: "8px 16px" }}
          >
            {showBuilder ? "Close Customizer" : "Customize / Regenerate"}
          </button>
        )}
      </div>

      {errorMsg && (
        <div style={{ background: "var(--danger-soft)", border: "1px solid var(--danger-border)", borderRadius: 8, padding: "10px 14px", marginBottom: 18 }}>
          <p style={{ fontSize: 13, color: "var(--danger)" }}>{errorMsg}</p>
        </div>
      )}

      {/* 3-Input Personalized Roadmap Generator */}
      {(showBuilder || !roadmap) && (
        <div className="saas-card" style={{ marginBottom: 24, padding: 26 }}>
          <div style={{ marginBottom: 20 }}>
            <p className="section-label" style={{ marginBottom: 6 }}>Personalize Your Roadmap</p>
            <h2 style={{ fontSize: 22, fontWeight: 700, letterSpacing: -0.4, marginBottom: 4 }}>
              {legacyDetected
                ? "Upgrade to the new Phase-Wise Roadmap"
                : roadmap
                  ? "Adjust your goals & regenerate"
                  : "Answer 3 quick questions to build your plan"}
            </h2>
            <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
              We tailor your phases, topic depth, and recommended PrepWise Practice &amp; Mock Tests to fit your pace.
            </p>
          </div>

          {[
            { title: "1. Target Time", options: TIME_OPTIONS, value: targetTime, setter: setTargetTime },
            { title: "2. Current Level", options: LEVEL_OPTIONS, value: currentLevel, setter: setCurrentLevel },
            { title: "3. Target Goal", options: GOAL_OPTIONS, value: targetGoal, setter: setTargetGoal },
          ].map((group) => (
            <div key={group.title} style={{ marginBottom: 20 }}>
              <p className="section-label" style={{ marginBottom: 10 }}>{group.title}</p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 10 }}>
                {group.options.map((opt) => {
                  const active = group.value === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => group.setter(opt.id)}
                      style={{
                        textAlign: "left",
                        padding: "13px 15px",
                        borderRadius: 8,
                        cursor: "pointer",
                        background: active ? "var(--accent-soft)" : "var(--bg-surface-2)",
                        border: `1px solid ${active ? "var(--accent-border)" : "var(--border)"}`,
                        color: "var(--text-primary)",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <p style={{ fontSize: 14, fontWeight: 600, color: active ? "var(--accent-text)" : "var(--text-primary)", marginBottom: 3 }}>
                        {opt.label}
                      </p>
                      <p style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                        {opt.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14, paddingTop: 4 }}>
            {roadmap ? (
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "var(--text-secondary)", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={preserveProgress}
                  onChange={(e) => setPreserveProgress(e.target.checked)}
                />
                Keep progress for topics that stay in the new roadmap
              </label>
            ) : (
              <p style={{ fontSize: 12, color: "var(--text-muted)" }}>
                Your progress is saved permanently and stays self-paced.
              </p>
            )}

            <button
              onClick={handleGenerate}
              disabled={generating}
              className="btn-primary"
              style={{ padding: "10px 22px", fontSize: 14 }}
            >
              {generating ? "Building..." : roadmap ? "Regenerate Roadmap" : "Generate My Roadmap"}
            </button>
          </div>
        </div>
      )}

      {/* Active Phase-Wise Roadmap */}
      {roadmap && (
        <>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
            <span className="badge-accent" style={{ padding: "4px 11px" }}>{roadmap.targetTimeLabel}</span>
            <span className="badge-neutral" style={{ padding: "4px 11px" }}>{roadmap.currentLevelLabel}</span>
            <span className="badge-neutral" style={{ padding: "4px 11px" }}>{roadmap.targetGoalLabel}</span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 14, marginBottom: 16 }}>
            <div className="saas-card" style={{ padding: 20 }}>
              <p className="section-label" style={{ marginBottom: 8 }}>Completed</p>
              <p className="tabular" style={{ fontSize: 30, fontWeight: 700, color: "var(--accent-text)", lineHeight: 1.1 }}>
                {roadmap.completedTopics}
                <span style={{ fontSize: 15, fontWeight: 500, color: "var(--text-muted)" }}> / {roadmap.totalTopics}</span>
              </p>
            </div>
            <div className="saas-card" style={{ padding: 20 }}>
              <p className="section-label" style={{ marginBottom: 8 }}>In Progress</p>
              <p className="tabular" style={{ fontSize: 30, fontWeight: 700, color: "var(--warning)", lineHeight: 1.1 }}>
                {roadmap.inProgressTopics}
              </p>
            </div>
            <div className="saas-card" style={{ padding: 20 }}>
              <p className="section-label" style={{ marginBottom: 8 }}>Not Started</p>
              <p className="tabular" style={{ fontSize: 30, fontWeight: 700, lineHeight: 1.1 }}>
                {roadmap.notStartedTopics}
              </p>
            </div>
            <div className="saas-card" style={{ padding: 20 }}>
              <p className="section-label" style={{ marginBottom: 8 }}>Overall Progress</p>
              <p className="tabular" style={{ fontSize: 30, fontWeight: 700, color: "var(--accent-text)", lineHeight: 1.1 }}>
                {roadmap.progressPercent}%
              </p>
            </div>
          </div>

          <div className="saas-card" style={{ marginBottom: 22, padding: "16px 20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
              <p className="section-label">Overall Roadmap Completion</p>
              <p className="tabular" style={{ fontSize: 13, fontWeight: 600, color: "var(--accent-text)" }}>
                {roadmap.progressPercent}%
              </p>
            </div>
            <div className="progress-track" style={{ marginTop: 0, height: 7 }}>
              <div className="progress-fill" style={{ width: `${roadmap.progressPercent}%` }} />
            </div>
          </div>

          {/* Phase Cards */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {roadmap.phases?.map((phase) => {
              const isOpen = Boolean(expandedPhases[phase.phaseId]);

              return (
                <div key={phase.phaseId} className="saas-card" style={{ padding: 0, overflow: "hidden" }}>
                  {/* Phase Header */}
                  <div
                    onClick={() => togglePhase(phase.phaseId)}
                    style={{
                      padding: "18px 22px",
                      cursor: "pointer",
                      background: isOpen ? "var(--bg-surface-2)" : "transparent",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 14, marginBottom: 12 }}>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                          <span className="badge-neutral" style={{ fontSize: 11, padding: "2px 9px" }}>
                            Phase {phase.phaseNumber}
                          </span>
                          {phase.isPhaseComplete && (
                            <span className="badge-accent" style={{ fontSize: 11, padding: "2px 9px" }}>
                              ✓ Phase Complete
                            </span>
                          )}
                        </div>
                        <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>
                          {phase.title}
                        </h2>
                        <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                          {phase.subtitle}
                        </p>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                        <div style={{ textAlign: "right" }}>
                          <p className="tabular" style={{ fontSize: 14, fontWeight: 700, color: "var(--accent-text)" }}>
                            {phase.progressPercent}%
                          </p>
                          <p style={{ fontSize: 12, color: "var(--text-muted)" }}>
                            {phase.completed}/{phase.total} done{phase.inProgress > 0 ? ` · ${phase.inProgress} active` : ""}
                          </p>
                        </div>
                        <span style={{ fontSize: 14, color: "var(--text-muted)", transform: isOpen ? "rotate(180deg)" : "none", transition: "transform 0.2s", display: "inline-block" }}>
                          ▾
                        </span>
                      </div>
                    </div>

                    <div className="progress-track" style={{ marginTop: 0, height: 5 }}>
                      <div className="progress-fill" style={{ width: `${phase.progressPercent}%` }} />
                    </div>
                  </div>

                  {/* Phase Topics */}
                  {isOpen && (
                    <div style={{ padding: "12px 20px 20px", borderTop: "1px solid var(--border)", display: "flex", flexDirection: "column", gap: 10 }}>
                      {phase.topics.map((topic) => {
                        const pMeta = PRIORITY_META[topic.priority] || PRIORITY_META.essential;
                        const topicOpen = Boolean(expandedTopics[topic.id]);
                        const res = topic.resources || {};

                        return (
                          <div
                            key={topic.id}
                            style={{
                              borderRadius: 8,
                              border: `1px solid ${topic.status === "completed" ? "var(--accent-border)" : topic.status === "in_progress" ? "var(--warning-border)" : "var(--border)"}`,
                              background: topic.status === "completed" ? "var(--accent-soft)" : "var(--bg-surface-2)",
                              overflow: "hidden",
                            }}
                          >
                            <div style={{ padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
                              <div onClick={() => toggleTopic(topic.id)} style={{ flex: 1, minWidth: 220, cursor: "pointer" }}>
                                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
                                  <span style={{ fontSize: 15, fontWeight: 600, color: topic.status === "completed" ? "var(--accent-text)" : "var(--text-primary)" }}>
                                    {topic.status === "completed" ? "✓ " : ""}{topic.title}
                                  </span>
                                  <span className={pMeta.cls} style={{ fontSize: 11, padding: "2px 8px" }}>
                                    {pMeta.label}
                                  </span>
                                  {topic.paceTag && (
                                    <span style={{ fontSize: 11, color: "var(--text-muted)" }}>
                                      {topic.paceTag}
                                    </span>
                                  )}
                                </div>
                                <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.45 }}>
                                  {topic.description}
                                </p>
                              </div>

                              {/* 3-State Status Switcher + Expand button */}
                              <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                                {(["not_started", "in_progress", "completed"]).map((st) => {
                                  const m = STATUS_META[st];
                                  const active = topic.status === st;
                                  return (
                                    <button
                                      key={st}
                                      type="button"
                                      disabled={updatingTopicId === topic.id}
                                      onClick={() => handleStatusChange(topic.id, st)}
                                      style={{
                                        padding: "5px 10px",
                                        borderRadius: 6,
                                        fontSize: 11,
                                        fontWeight: active ? 600 : 500,
                                        cursor: "pointer",
                                        background: active ? m.bg : "var(--bg-surface)",
                                        border: `1px solid ${active ? m.border : "var(--border)"}`,
                                        color: active ? m.color : "var(--text-muted)",
                                      }}
                                    >
                                      {m.label}
                                    </button>
                                  );
                                })}

                                <button
                                  type="button"
                                  onClick={() => toggleTopic(topic.id)}
                                  className="btn-secondary"
                                  style={{ padding: "5px 10px", fontSize: 11 }}
                                >
                                  {topicOpen ? "Hide resources" : "Resources ▾"}
                                </button>
                              </div>
                            </div>

                            {topic.keyFocus?.length > 0 && (
                              <div style={{ padding: "0 16px 12px", display: "flex", flexWrap: "wrap", gap: 6 }}>
                                {topic.keyFocus.map((tag) => (
                                  <span key={tag} className="badge-neutral" style={{ fontSize: 11, padding: "2px 8px" }}>
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            )}

                            {/* Hybrid Resources Panel */}
                            {topicOpen && (
                              <div
                                style={{
                                  padding: "14px 16px 16px",
                                  borderTop: "1px solid var(--border)",
                                  background: "var(--bg-surface)",
                                  display: "grid",
                                  gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                                  gap: 16,
                                }}
                              >
                                <div>
                                  <p className="section-label" style={{ marginBottom: 10 }}>PrepWise Practice &amp; Mocks</p>
                                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                                    {(res.internalPractice || []).map((item, idx) => (
                                      <Link
                                        key={idx}
                                        to={item.url}
                                        style={{
                                          display: "flex",
                                          justifyContent: "space-between",
                                          alignItems: "center",
                                          padding: "9px 12px",
                                          borderRadius: 8,
                                          textDecoration: "none",
                                          background: "var(--accent-soft)",
                                          border: "1px solid var(--accent-border)",
                                          color: "var(--accent-text)",
                                        }}
                                      >
                                        <span style={{ fontSize: 13, fontWeight: 600 }}>{item.label}</span>
                                        <span style={{ fontSize: 12, fontWeight: 500 }}>Open →</span>
                                      </Link>
                                    ))}
                                    {(res.internalMocks || []).map((item, idx) => (
                                      <Link
                                        key={`mock-${idx}`}
                                        to={item.url}
                                        style={{
                                          display: "block",
                                          padding: "9px 12px",
                                          borderRadius: 8,
                                          textDecoration: "none",
                                          background: "var(--warning-soft)",
                                          border: "1px solid var(--warning-border)",
                                          color: "var(--warning)",
                                        }}
                                      >
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                          <span style={{ fontSize: 13, fontWeight: 600 }}>{item.label}</span>
                                          <span style={{ fontSize: 12, fontWeight: 500 }}>Mocks →</span>
                                        </div>
                                        {item.note && (
                                          <p style={{ fontSize: 11, color: "var(--text-secondary)", marginTop: 4 }}>
                                            {item.note}
                                          </p>
                                        )}
                                      </Link>
                                    ))}
                                  </div>
                                </div>

                                <div>
                                  <p className="section-label" style={{ marginBottom: 10 }}>Curated External Resources</p>
                                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                                    {(res.youtube || []).map((v, idx) => (
                                      <a
                                        key={`yt-${idx}`}
                                        href={v.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        style={{
                                          display: "flex",
                                          alignItems: "center",
                                          gap: 10,
                                          padding: "9px 12px",
                                          borderRadius: 8,
                                          textDecoration: "none",
                                          background: "var(--bg-surface-2)",
                                          border: "1px solid var(--border)",
                                        }}
                                      >
                                        <span style={{ width: 24, height: 24, borderRadius: 6, background: "var(--danger)", color: "#ffffff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, flexShrink: 0 }}>
                                          ▶
                                        </span>
                                        <div style={{ minWidth: 0 }}>
                                          <p style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)" }}>{v.title}</p>
                                          <p style={{ fontSize: 11, color: "var(--text-muted)" }}>{v.channel} · YouTube ↗</p>
                                        </div>
                                      </a>
                                    ))}
                                    {(res.articles || []).map((a, idx) => (
                                      <a
                                        key={`art-${idx}`}
                                        href={a.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        style={{
                                          display: "flex",
                                          justifyContent: "space-between",
                                          alignItems: "center",
                                          padding: "9px 12px",
                                          borderRadius: 8,
                                          textDecoration: "none",
                                          background: "var(--bg-surface-2)",
                                          border: "1px solid var(--border)",
                                        }}
                                      >
                                        <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)" }}>{a.title}</span>
                                        <span style={{ fontSize: 12, color: "var(--accent-text)", flexShrink: 0, marginLeft: 8 }}>{a.source} ↗</span>
                                      </a>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}

                      {phase.phaseNumber < 4 && (
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginTop: 4, padding: "10px 14px", borderRadius: 8, background: "var(--bg-surface-2)", border: "1px solid var(--border)" }}>
                          <p style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                            {phase.isPhaseComplete
                              ? `Ready! Test your ${phase.title} mastery with a Company-Wise Mock Test.`
                              : `Whenever you feel ready with ${phase.title}, test yourself with a weekly mock.`}
                          </p>
                          <Link to="/mocktest" style={{ textDecoration: "none", fontSize: 12, fontWeight: 600, color: "var(--accent-text)" }}>
                            Go to Mock Tests →
                          </Link>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

export default Roadmap;

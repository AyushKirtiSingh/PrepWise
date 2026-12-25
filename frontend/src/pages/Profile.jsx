import { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import api from "../utils/api";
import { useAuth } from "../context/AuthContext";

const HEAT_VARS = [
  "var(--heat-0)",
  "var(--heat-1)",
  "var(--heat-2)",
  "var(--heat-3)",
  "var(--heat-4)",
];

const formatShortDate = (isoString) => {
  if (!isoString) return "—";
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const formatCompactDate = (isoString) => {
  if (!isoString) return "";
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
};

const StatTile = ({ label, value, sub, barWidth, valueColor }) => (
  <div className="saas-card" style={{ padding: "18px 20px" }}>
    <p className="section-label" style={{ marginBottom: 8 }}>{label}</p>
    <p
      className="tabular"
      style={{
        fontSize: 28,
        fontWeight: 700,
        letterSpacing: -0.8,
        lineHeight: 1.1,
        color: valueColor || "var(--text-primary)",
        marginBottom: 4,
      }}
    >
      {value}
    </p>
    {sub && (
      <p style={{ fontSize: 12, color: "var(--text-muted)" }}>{sub}</p>
    )}
    {typeof barWidth === "number" && (
      <div className="progress-track">
        <div
          className="progress-fill"
          style={{ width: `${barWidth > 0 ? Math.max(Math.min(barWidth, 100), 1.5) : 0}%` }}
        />
      </div>
    )}
  </div>
);

const Profile = () => {
  const { user } = useAuth();
  const [snapshot, setSnapshot] = useState(null);
  const [leetcode, setLeetcode] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lcUsername, setLcUsername] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [lcError, setLcError] = useState("");
  const [lcSuccess, setLcSuccess] = useState("");
  const [syncing, setSyncing] = useState(false);
  const reqSeqRef = useRef(0);
  const activeUserId = user?.id || null;

  const fetchData = useCallback(async ({ isManual = false } = {}) => {
    const reqId = ++reqSeqRef.current;
    if (isManual) setRefreshing(true);

    const noCache = { headers: { "Cache-Control": "no-cache" } };
    const [dashResult, lcResult] = await Promise.allSettled([
      api.get("/dashboard", noCache),
      api.get("/leetcode/stats", noCache),
    ]);

    if (reqId !== reqSeqRef.current) return;

    if (dashResult.status === "fulfilled") {
      setSnapshot(dashResult.value.data);
      setError("");
    } else {
      setError(
        dashResult.reason?.response?.data?.message ||
          "Failed to load profile snapshot."
      );
    }

    if (lcResult.status === "fulfilled") {
      setLeetcode(lcResult.value.data);
      setLcError((prev) =>
        prev === "Could not load LeetCode status right now." ? "" : prev
      );
    } else {
      setLcError(
        lcResult.reason?.response?.data?.message ||
          "Could not load LeetCode status right now."
      );
    }

    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    setSnapshot(null);
    setLeetcode(null);
    setError("");
    setLcError("");
    setLcSuccess("");
    setLoading(true);
    fetchData();
  }, [activeUserId, fetchData]);

  useEffect(() => {
    const handleFocus = () => {
      if (document.visibilityState === "visible") {
        fetchData();
      }
    };
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleFocus);
    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleFocus);
    };
  }, [fetchData]);

  const connectLeetCode = async () => {
    if (!lcUsername.trim()) return;
    setConnecting(true);
    setLcError("");
    setLcSuccess("");
    try {
      const res = await api.post("/leetcode/connect", { username: lcUsername.trim() });
      setLcSuccess(`Connected! ${res.data.stats.total} problems solved on LeetCode`);
      await fetchData();
    } catch (e) {
      setLcError(e.response?.data?.message || "Failed to connect");
    }
    setConnecting(false);
  };

  const syncLeetCode = async () => {
    setSyncing(true);
    setLcError("");
    try {
      const res = await api.get("/leetcode/stats", {
        headers: { "Cache-Control": "no-cache" },
      });
      setLeetcode(res.data);
      if (res.data.autoMarked > 0) {
        setLcSuccess(`Synced! Auto-marked ${res.data.autoMarked} roadmap topics as complete`);
        await fetchData();
      } else {
        setLcSuccess("Synced successfully. No new roadmap topics to mark.");
      }
    } catch (e) {
      setLcError(e.response?.data?.message || "Failed to sync LeetCode stats.");
    }
    setSyncing(false);
  };

  const disconnectLeetCode = async () => {
    try {
      await api.delete("/leetcode/disconnect");
      setLeetcode({ connected: false });
      setLcSuccess("");
      setLcError("");
      setLcUsername("");
    } catch (e) {
      setLcError(e.response?.data?.message || "Failed to disconnect LeetCode.");
    }
  };

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "60vh" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ width: 32, height: 32, border: "2px solid var(--border)", borderTopColor: "var(--accent)", borderRadius: "50%", animation: "spin 0.8s linear infinite", margin: "0 auto 12px" }} />
          <p style={{ fontSize: 13, color: "var(--text-muted)" }}>Loading profile...</p>
        </div>
      </div>
    );
  }

  const profileUser = snapshot?.user || {};
  const activeTrack = snapshot?.activeTrack || {
    id: user?.targetRole?.toLowerCase().includes("data") ? "Data Analyst" : "SWE",
    label: user?.targetRole?.toLowerCase().includes("data")
      ? "Data Analyst"
      : "Software Engineer",
    shortLabel: user?.targetRole?.toLowerCase().includes("data") ? "Data Analyst" : "SWE",
    description: "",
  };
  const displayName = profileUser.name || user?.name || "User";
  const displayEmail = profileUser.email || user?.email || "";
  const assignedRole = activeTrack.label || "Software Engineer";
  const roleShort = activeTrack.shortLabel || assignedRole;
  const targetCompany = profileUser.targetCompany || user?.targetCompany || "";
  const degree = profileUser.degree || user?.degree || "";
  const background = profileUser.background || user?.background || "";
  const metaParts = [targetCompany, degree, background].filter(Boolean);

  const readinessScore = snapshot?.readinessScore ?? 0;
  const practice = snapshot?.practiceStats || {};
  const tests = snapshot?.testStats || {};
  const pastSummary = tests.pastSummary || { totalPast: 0, completedPast: 0, recentCompleted: [] };
  const roadmap = snapshot?.roadmapProgress || {};
  const consistency = snapshot?.consistencyStats || {};
  const heatmap28 = consistency.recent28Days || [];

  const mockCompletionPct =
    tests.totalScheduled > 0
      ? Math.round(((tests.completedScheduled ?? 0) / tests.totalScheduled) * 100)
      : 0;

  return (
    <div className="page-enter" style={{ maxWidth: 1060, margin: "0 auto", padding: "32px 24px 64px" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 16, marginBottom: 24 }}>
        <div>
          <p className="section-label" style={{ marginBottom: 6 }}>
            Account &amp; Role Progress
          </p>
          <h1 style={{ fontSize: 30, fontWeight: 700, letterSpacing: -0.6 }}>
            Profile
          </h1>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <button
            onClick={() => fetchData({ isManual: true })}
            disabled={refreshing}
            className="btn-secondary"
            style={{ padding: "8px 14px", fontSize: 13 }}
          >
            <span style={{ display: "inline-block", animation: refreshing ? "spin 0.8s linear infinite" : "none" }}>
              ↻
            </span>
            {refreshing ? "Syncing..." : "Refresh"}
          </button>
          <Link to="/dashboard" className="btn-primary" style={{ textDecoration: "none", padding: "8px 16px" }}>
            Open Dashboard
          </Link>
        </div>
      </div>

      {error && (
        <div
          style={{
            marginBottom: 18,
            padding: "12px 16px",
            borderRadius: 8,
            background: "var(--danger-soft)",
            border: "1px solid var(--danger-border)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <p style={{ fontSize: 13, color: "var(--danger)" }}>{error}</p>
          <button onClick={() => fetchData({ isManual: true })} className="btn-secondary" style={{ fontSize: 12, padding: "5px 12px" }}>
            Retry
          </button>
        </div>
      )}

      {/* Profile Identity & Role Card */}
      <div className="saas-card" style={{ padding: 24, marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, flex: 1, minWidth: 260 }}>
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: 14,
                border: "1px solid var(--accent-border)",
                background: "var(--accent-soft)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 24,
                fontWeight: 700,
                color: "var(--accent-text)",
                flexShrink: 0,
              }}
            >
              {displayName.charAt(0).toUpperCase()}
            </div>

            <div style={{ minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 4 }}>
                <h2 style={{ fontSize: 22, fontWeight: 700, letterSpacing: -0.4 }}>
                  {displayName}
                </h2>
                <span className="badge-accent" style={{ padding: "3px 10px" }}>
                  {assignedRole}
                </span>
              </div>

              {displayEmail && (
                <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 4 }}>
                  {displayEmail}
                </p>
              )}

              {metaParts.length > 0 && (
                <p style={{ fontSize: 12, color: "var(--text-muted)" }}>
                  {metaParts.join(" · ")}
                </p>
              )}

              {activeTrack.description && (
                <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 6, lineHeight: 1.5 }}>
                  {activeTrack.description}
                </p>
              )}
            </div>
          </div>

          <div
            style={{
              padding: "14px 20px",
              borderRadius: 10,
              border: "1px solid var(--border)",
              background: "var(--bg-surface-2)",
              minWidth: 160,
              textAlign: "right",
            }}
          >
            <p className="section-label" style={{ marginBottom: 4, fontSize: 11 }}>
              {roleShort} Readiness
            </p>
            <p className="tabular" style={{ fontSize: 32, fontWeight: 700, lineHeight: 1.1, color: "var(--accent-text)" }}>
              {readinessScore}%
            </p>
            <p style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>
              Personal progress
            </p>
          </div>
        </div>
      </div>

      {/* Top KPI Strip */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 14, marginBottom: 20 }}>
        <StatTile
          label="Practice Solved"
          value={`${practice.totalSolved ?? 0}/${practice.totalQuestions ?? 0}`}
          sub={`${practice.progressPercent ?? 0}% complete · ${practice.totalUnsolved ?? 0} unsolved`}
          barWidth={practice.progressPercent ?? 0}
          valueColor="var(--accent-text)"
        />
        <StatTile
          label="Overall Accuracy"
          value={`${practice.accuracy ?? 0}%`}
          sub={`${practice.totalAttempts ?? 0} attempts · ${practice.correct ?? 0} accepted`}
          barWidth={practice.accuracy ?? 0}
        />
        <StatTile
          label="Mock Tests Completed"
          value={`${tests.completedScheduled ?? 0}/${tests.totalScheduled ?? 0}`}
          sub={`Avg ${tests.averageAccuracy ?? 0}% · ${tests.totalTests ?? 0} attempts`}
          barWidth={mockCompletionPct}
        />
        <StatTile
          label="Active Days & Streak"
          value={`${consistency.totalActiveDays ?? 0}d`}
          sub={`Max streak: ${consistency.maxStreak ?? 0}d`}
          barWidth={Math.min((consistency.maxStreak ?? 0) * 10, 100)}
        />
      </div>

      {/* Progress Summaries Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 16, marginBottom: 20 }}>
        {/* 1. Practice Arena Summary */}
        <div className="saas-card" style={{ padding: 22 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 16 }}>
            <p className="section-label">Practice Arena Summary</p>
            <Link to="/practice" style={{ fontSize: 12, fontWeight: 500, color: "var(--accent-text)", textDecoration: "none" }}>
              Open Arena →
            </Link>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 16 }}>
            <div style={{ padding: "12px 14px", borderRadius: 8, background: "var(--bg-surface-2)", border: "1px solid var(--border)" }}>
              <p style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 4 }}>Solved</p>
              <p className="tabular" style={{ fontSize: 24, fontWeight: 700, color: "var(--accent-text)", lineHeight: 1.1 }}>
                {practice.totalSolved ?? 0}
              </p>
            </div>
            <div style={{ padding: "12px 14px", borderRadius: 8, background: "var(--bg-surface-2)", border: "1px solid var(--border)" }}>
              <p style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 4 }}>Unsolved</p>
              <p className="tabular" style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.1 }}>
                {practice.totalUnsolved ?? 0}
              </p>
            </div>
            <div style={{ padding: "12px 14px", borderRadius: 8, background: "var(--bg-surface-2)", border: "1px solid var(--border)" }}>
              <p style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 4 }}>Accuracy</p>
              <p className="tabular" style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.1 }}>
                {practice.accuracy ?? 0}%
              </p>
            </div>
          </div>

          <div style={{ marginBottom: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                {assignedRole} Completion
              </span>
              <span className="tabular" style={{ fontSize: 12, fontWeight: 600, color: "var(--accent-text)" }}>
                {practice.progressPercent ?? 0}% ({practice.totalSolved ?? 0}/{practice.totalQuestions ?? 0})
              </span>
            </div>
            <div className="progress-track" style={{ marginTop: 0 }}>
              <div
                className="progress-fill"
                style={{ width: `${(practice.totalSolved ?? 0) > 0 ? Math.max(practice.progressPercent ?? 0, 1.5) : 0}%` }}
              />
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
            <span className="badge-neutral" style={{ padding: "4px 9px" }}>
              Attempts: {practice.totalAttempts ?? 0}
            </span>
            <span className="badge-neutral" style={{ padding: "4px 9px" }}>
              Accepted: {practice.correct ?? 0}
            </span>
            <span className="badge-neutral" style={{ padding: "4px 9px" }}>
              In progress: {practice.totalAttempted ?? 0}
            </span>
          </div>

          {practice.nextUnsolvedId ? (
            <div
              style={{
                padding: "11px 14px",
                borderRadius: 8,
                background: "var(--bg-surface-2)",
                border: "1px solid var(--border)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
              }}
            >
              <div style={{ minWidth: 0, flex: 1 }}>
                <p style={{ fontSize: 11, color: "var(--accent-text)", fontWeight: 600, marginBottom: 2 }}>
                  Next unsolved · {practice.nextUnsolvedTopic || roleShort}
                </p>
                <p style={{ fontSize: 13, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {practice.nextUnsolvedTitle || "Continue practice"}
                </p>
              </div>
              <Link
                to={practice.nextUnsolvedTopic ? `/practice?topic=${encodeURIComponent(practice.nextUnsolvedTopic)}` : "/practice"}
                className="btn-primary"
                style={{ textDecoration: "none", padding: "6px 12px", fontSize: 12, flexShrink: 0 }}
              >
                {practice.totalSolved > 0 ? "Resume" : "Start"}
              </Link>
            </div>
          ) : (
            <div style={{ padding: "11px 14px", borderRadius: 8, background: "var(--accent-soft)", border: "1px solid var(--accent-border)" }}>
              <p style={{ fontSize: 13, fontWeight: 500, color: "var(--accent-text)" }}>
                All {practice.totalQuestions ?? 0} {roleShort} questions solved.
              </p>
            </div>
          )}
        </div>

        {/* 2. Roadmap Phase-Wise Progress Summary */}
        <div className="saas-card" style={{ padding: 22 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 16 }}>
            <p className="section-label">Roadmap Phase-Wise Progress</p>
            <Link to="/roadmap" style={{ fontSize: 12, fontWeight: 500, color: "var(--accent-text)", textDecoration: "none" }}>
              {roadmap.hasRoadmap ? "Open Roadmap →" : "Setup →"}
            </Link>
          </div>

          {!roadmap.hasRoadmap ? (
            <div style={{ padding: "28px 18px", borderRadius: 8, background: "var(--bg-surface-2)", border: "1px dashed var(--border-strong)", textAlign: "center" }}>
              <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 14, lineHeight: 1.6 }}>
                {roadmap.legacyDetected
                  ? "Legacy roadmap format detected. Generate the new self-paced phase-wise roadmap to track progress here."
                  : "No phase-wise roadmap generated yet. Build a personalized plan tailored to your pace."}
              </p>
              <Link to="/roadmap" className="btn-primary" style={{ textDecoration: "none", padding: "8px 16px" }}>
                Generate Roadmap
              </Link>
            </div>
          ) : (
            <div>
              {(roadmap.targetTimeLabel || roadmap.currentLevelLabel || roadmap.targetGoalLabel) && (
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
                  {roadmap.targetTimeLabel && (
                    <span className="badge-neutral" style={{ padding: "3px 9px" }}>{roadmap.targetTimeLabel}</span>
                  )}
                  {roadmap.currentLevelLabel && (
                    <span className="badge-accent" style={{ padding: "3px 9px" }}>{roadmap.currentLevelLabel}</span>
                  )}
                  {roadmap.targetGoalLabel && (
                    <span className="badge-neutral" style={{ padding: "3px 9px" }}>{roadmap.targetGoalLabel}</span>
                  )}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
                <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                  {roadmap.completedTopics ?? 0}/{roadmap.totalTopics ?? 0} topics · {roadmap.inProgressTopics ?? 0} in progress
                </span>
                <span className="tabular" style={{ fontSize: 12, fontWeight: 600, color: "var(--accent-text)" }}>
                  {roadmap.progressPercent ?? 0}% complete
                </span>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                {(roadmap.phases || []).map((p) => (
                  <div
                    key={p.phaseId}
                    style={{
                      padding: "10px 12px",
                      borderRadius: 8,
                      background: "var(--bg-surface-2)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 6 }}>
                      <span style={{ fontSize: 13, fontWeight: 600, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        <span style={{ fontSize: 11, color: "var(--accent-text)", marginRight: 8 }}>
                          P{p.phaseNumber}
                        </span>
                        {p.title}
                      </span>
                      <span className="tabular" style={{ fontSize: 12, color: p.isPhaseComplete ? "var(--accent-text)" : "var(--text-secondary)", flexShrink: 0 }}>
                        {p.completed}/{p.total} ({p.progressPercent}%)
                      </span>
                    </div>
                    <div className="progress-track" style={{ marginTop: 0, height: 5 }}>
                      <div
                        className="progress-fill"
                        style={{ width: `${p.progressPercent > 0 ? Math.max(p.progressPercent, 1.5) : 0}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 3. Company-Wise Mock Tests Summary (No Rankings) */}
        <div className="saas-card" style={{ padding: 22 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 16 }}>
            <p className="section-label">Company-Wise Mock Tests</p>
            <Link to="/mocktest" style={{ fontSize: 12, fontWeight: 500, color: "var(--accent-text)", textDecoration: "none" }}>
              Open Mocks →
            </Link>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 14 }}>
            <div style={{ padding: "12px 14px", borderRadius: 8, background: "var(--bg-surface-2)", border: "1px solid var(--border)" }}>
              <p style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 4 }}>Completed</p>
              <p className="tabular" style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.1 }}>
                {tests.completedScheduled ?? 0}
                <span style={{ fontSize: 13, fontWeight: 500, color: "var(--text-muted)" }}>/{tests.totalScheduled ?? 0}</span>
              </p>
            </div>
            <div style={{ padding: "12px 14px", borderRadius: 8, background: "var(--bg-surface-2)", border: "1px solid var(--border)" }}>
              <p style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 4 }}>Avg Score</p>
              <p className="tabular" style={{ fontSize: 22, fontWeight: 700, color: "var(--accent-text)", lineHeight: 1.1 }}>
                {tests.averageAccuracy ?? 0}%
              </p>
            </div>
            <div style={{ padding: "12px 14px", borderRadius: 8, background: "var(--bg-surface-2)", border: "1px solid var(--border)" }}>
              <p style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 4 }}>Latest</p>
              <p className="tabular" style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.1 }}>
                {tests.latestAccuracy ?? 0}%
              </p>
            </div>
          </div>

          <p style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 12 }}>
            {roleShort} schedule · Archive: {pastSummary.completedPast ?? 0}/{pastSummary.totalPast ?? 0} done · {tests.totalTests ?? 0} total attempts
          </p>

          {pastSummary.recentCompleted?.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {pastSummary.recentCompleted.slice(0, 4).map((item) => {
                const scoreColor =
                  item.accuracy >= 80
                    ? "var(--accent-text)"
                    : item.accuracy >= 50
                      ? "var(--warning)"
                      : "var(--danger)";
                return (
                  <div
                    key={item.testId}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 10,
                      padding: "9px 12px",
                      borderRadius: 8,
                      background: "var(--bg-surface-2)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <p style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        Week {item.week || "?"} · {item.company}
                      </p>
                      <p style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>
                        {item.score ?? 0}/{item.totalQuestions ?? 0} correct · {formatCompactDate(item.completedAt)}
                      </p>
                    </div>
                    <span className="tabular" style={{ fontSize: 13, fontWeight: 700, color: scoreColor, flexShrink: 0 }}>
                      {item.accuracy}%
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ padding: "18px 14px", borderRadius: 8, background: "var(--bg-surface-2)", border: "1px dashed var(--border-strong)", textAlign: "center" }}>
              <p style={{ fontSize: 12, color: "var(--text-muted)" }}>No completed mock tests yet.</p>
            </div>
          )}
        </div>

        {/* 4. Consistency Tracker Snapshot */}
        <div className="saas-card" style={{ padding: 22 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 16 }}>
            <p className="section-label">Consistency Tracker</p>
            <Link to="/consistency" style={{ fontSize: 12, fontWeight: 500, color: "var(--accent-text)", textDecoration: "none" }}>
              Full Heatmap →
            </Link>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
            <div style={{ padding: "14px 16px", borderRadius: 8, background: "var(--bg-surface-2)", border: "1px solid var(--border)" }}>
              <p style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 6 }}>Total Active Days</p>
              <p className="tabular" style={{ fontSize: 30, fontWeight: 700, color: "var(--accent-text)", lineHeight: 1 }}>
                {consistency.totalActiveDays ?? 0}
              </p>
            </div>
            <div style={{ padding: "14px 16px", borderRadius: 8, background: "var(--bg-surface-2)", border: "1px solid var(--border)" }}>
              <p style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 6 }}>Max Streak</p>
              <p className="tabular" style={{ fontSize: 30, fontWeight: 700, lineHeight: 1 }}>
                {consistency.maxStreak ?? 0}
                <span style={{ fontSize: 14, fontWeight: 500, color: "var(--text-muted)", marginLeft: 4 }}>d</span>
              </p>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
            <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
              Current streak: {consistency.currentStreak ?? 0}d
            </span>
            <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
              {consistency.totalActionsPastYear ?? 0} actions (past year)
            </span>
          </div>

          {heatmap28.length > 0 && (
            <div style={{ marginBottom: 12 }}>
              <p style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 6 }}>Last 28 days</p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(14, 1fr)", gap: 4 }}>
                {heatmap28.map((d, i) => (
                  <div
                    key={d.date || i}
                    title={`${d.date}: ${d.count || 0} ${(d.count || 0) === 1 ? "action" : "actions"}`}
                    style={{
                      height: 18,
                      borderRadius: 3,
                      background: HEAT_VARS[d.level || 0],
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          <p style={{ fontSize: 12, color: "var(--text-muted)" }}>
            {consistency.lastActive
              ? `Last active: ${formatShortDate(consistency.lastActive)}`
              : "No study activity recorded yet"}
          </p>
        </div>
      </div>

      {/* Connect LeetCode — kept completely intact */}
      <div className="saas-card" style={{ padding: 24 }}>
        <p className="section-label" style={{ marginBottom: 16 }}>Connect LeetCode</p>

        {leetcode?.connected ? (
          <div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 10,
                marginBottom: 16,
                padding: "10px 14px",
                background: "var(--accent-soft)",
                border: "1px solid var(--accent-border)",
                borderRadius: 8,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--accent)" }} />
                <p style={{ fontSize: 13, fontWeight: 600, color: "var(--accent-text)" }}>
                  Connected: {leetcode.username}
                </p>
              </div>
              {typeof leetcode.stats?.total === "number" && (
                <p className="tabular" style={{ fontSize: 13, fontWeight: 600, color: "var(--text-secondary)" }}>
                  {leetcode.stats.total} solved
                </p>
              )}
            </div>

            {leetcode.error ? (
              <p style={{ fontSize: 13, color: "var(--warning)", marginBottom: 14 }}>
                {leetcode.error}
              </p>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 16 }}>
                {[
                  { label: "Easy", value: leetcode.stats?.easy || 0, color: "var(--accent-text)" },
                  { label: "Medium", value: leetcode.stats?.medium || 0, color: "var(--warning)" },
                  { label: "Hard", value: leetcode.stats?.hard || 0, color: "var(--danger)" },
                ].map((s) => (
                  <div
                    key={s.label}
                    style={{
                      background: "var(--bg-surface-2)",
                      border: "1px solid var(--border)",
                      borderRadius: 8,
                      padding: "12px 14px",
                      textAlign: "center",
                    }}
                  >
                    <p style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 4 }}>{s.label}</p>
                    <p className="tabular" style={{ fontSize: 22, fontWeight: 700, color: s.color }}>{s.value}</p>
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button
                onClick={syncLeetCode}
                disabled={syncing}
                className="btn-primary"
                style={{ flex: 1, minWidth: 160, padding: "10px 16px" }}
              >
                {syncing ? "Syncing..." : "Sync Now"}
              </button>
              <button
                onClick={disconnectLeetCode}
                className="btn-secondary"
                style={{
                  padding: "10px 16px",
                  color: "var(--danger)",
                  borderColor: "var(--danger-border)",
                }}
              >
                Disconnect
              </button>
            </div>

            {lcError && (
              <p style={{ fontSize: 13, color: "var(--danger)", marginTop: 10 }}>{lcError}</p>
            )}
            {lcSuccess && (
              <p style={{ fontSize: 13, color: "var(--accent-text)", marginTop: 10 }}>{lcSuccess}</p>
            )}
          </div>
        ) : (
          <div>
            <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 16, lineHeight: 1.6 }}>
              Connect your LeetCode account to automatically sync solved problems with your roadmap.
            </p>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "var(--text-secondary)", marginBottom: 6 }}>
                LeetCode Username
              </label>
              <input
                className="input-saas"
                type="text"
                placeholder="your_leetcode_username"
                value={lcUsername}
                onChange={(e) => setLcUsername(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && connectLeetCode()}
              />
            </div>
            {lcError && (
              <p style={{ fontSize: 13, color: "var(--danger)", marginBottom: 10 }}>{lcError}</p>
            )}
            <button
              onClick={connectLeetCode}
              disabled={connecting || !lcUsername.trim()}
              className="btn-primary"
              style={{ width: "100%", padding: "11px 16px", fontSize: 14 }}
            >
              {connecting ? "Connecting..." : "Connect LeetCode"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;

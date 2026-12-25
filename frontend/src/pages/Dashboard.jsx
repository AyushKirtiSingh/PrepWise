import { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import api from "../utils/api";
import { useAuth } from "../context/AuthContext";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

const HEAT_VARS = [
  "var(--heat-0)",
  "var(--heat-1)",
  "var(--heat-2)",
  "var(--heat-3)",
  "var(--heat-4)",
];

const StatCard = ({ label, value, sub, barWidth = 0, valueColor }) => (
  <div className="saas-card" style={{ padding: 20 }}>
    <p className="section-label" style={{ marginBottom: 8 }}>{label}</p>
    <p
      className="tabular"
      style={{
        fontSize: 30,
        fontWeight: 700,
        letterSpacing: -0.8,
        lineHeight: 1.1,
        color: valueColor || "var(--text-primary)",
        marginBottom: 6,
      }}
    >
      {value}
    </p>
    {sub && (
      <p style={{ fontSize: 12, color: "var(--text-muted)" }}>{sub}</p>
    )}
    <div className="progress-track">
      <div
        className="progress-fill"
        style={{ width: `${barWidth > 0 ? Math.max(barWidth, 1.5) : 0}%` }}
      />
    </div>
  </div>
);

const ChartTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div
        className="saas-card"
        style={{
          padding: "8px 12px",
          boxShadow: "var(--shadow-elevated)",
        }}
      >
        <p style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 2 }}>{label}</p>
        <p className="tabular" style={{ fontSize: 14, fontWeight: 700, color: "var(--accent-text)" }}>
          {payload[0].value}%
        </p>
      </div>
    );
  }
  return null;
};

const Loader = ({ text = "Loading dashboard..." }) => (
  <div style={{ minHeight: "65vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
    <div style={{ textAlign: "center" }}>
      <div style={{ width: 32, height: 32, border: "2px solid var(--border)", borderTopColor: "var(--accent)", borderRadius: "50%", animation: "spin 0.8s linear infinite", margin: "0 auto 12px" }} />
      <p style={{ fontSize: 13, color: "var(--text-muted)" }}>{text}</p>
    </div>
  </div>
);

const formatCountdown = (ms) => {
  if (ms <= 0) return "Unlocking now";
  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  return `${hours}h ${minutes}m ${seconds}s`;
};

const formatUnlockDate = (isoString) => {
  if (!isoString) return "";
  return new Date(isoString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  });
};

const formatShortDate = (isoString) => {
  if (!isoString) return "";
  return new Date(isoString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
};

const formatDuration = (seconds) => {
  if (!seconds) return "—";
  return `${Math.round(seconds / 60)}m`;
};

const Dashboard = () => {
  const { isNewUser, setIsNewUser } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [generatingRoadmap, setGeneratingRoadmap] = useState(false);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const reqSeqRef = useRef(0);

  const fetchDashboard = useCallback(async () => {
    const reqId = ++reqSeqRef.current;
    try {
      const res = await api.get("/dashboard", {
        headers: { "Cache-Control": "no-cache" },
      });
      if (reqId !== reqSeqRef.current) return;
      setData(res.data);
      setError("");
      if (res.data?.serverTime) {
        const serverMs = Date.parse(res.data.serverTime);
        if (!Number.isNaN(serverMs)) {
          setClockOffsetMs(serverMs - Date.now());
        }
      }
    } catch (err) {
      if (reqId !== reqSeqRef.current) return;
      setError(err.response?.data?.message || "Failed to load dashboard data.");
    }
    if (reqId === reqSeqRef.current) {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      if (isNewUser) {
        setGeneratingRoadmap(true);
        try {
          await api.post("/roadmap/generate");
        } catch (e) {
          console.log("Roadmap generation error:", e.message);
        }
        setIsNewUser(false);
        setGeneratingRoadmap(false);
      }
      await fetchDashboard();
    };
    init();
  }, [isNewUser, setIsNewUser, fetchDashboard]);

  useEffect(() => {
    const handleRefresh = () => {
      if (document.visibilityState === "visible") {
        fetchDashboard();
      }
    };
    window.addEventListener("focus", handleRefresh);
    document.addEventListener("visibilitychange", handleRefresh);
    return () => {
      window.removeEventListener("focus", handleRefresh);
      document.removeEventListener("visibilitychange", handleRefresh);
    };
  }, [fetchDashboard]);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  if (generatingRoadmap) return <Loader text="Initializing your roadmap..." />;
  if (loading) return <Loader text="Loading dashboard..." />;
  if (!data) {
    return (
      <div style={{ maxWidth: 520, margin: "80px auto", padding: "0 24px", textAlign: "center" }}>
        <div className="saas-card" style={{ padding: 28 }}>
          <p style={{ fontSize: 14, color: "var(--danger)", marginBottom: 16 }}>
            {error || "Error loading dashboard data."}
          </p>
          <button onClick={fetchDashboard} className="btn-primary" style={{ padding: "8px 18px" }}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  const activeTrack = data.activeTrack || { id: "SWE", label: "Software Engineer", shortLabel: "SWE" };
  const practice = data.practiceStats || {};
  const tests = data.testStats || {};
  const roadmap = data.roadmapProgress || {};
  const consistency = data.consistencyStats || {};
  const skills = data.skillInsights || { strongTopics: [], weakTopics: [], topicAnalysis: [] };

  const testChartData = tests.recentChart || [];
  const topicData = (skills.topicAnalysis || []).map((t) => ({
    name: t.topic.substring(0, 10),
    accuracy: t.accuracy,
    fill: t.accuracy >= 80 ? "var(--accent)" : t.accuracy >= 50 ? "var(--warning)" : "var(--danger)",
  }));
  const heatmap28 = consistency.recent28Days || [];
  const recentActivity = consistency.recentActivity || [];
  const upcomingTest = tests.upcomingTest;
  const activeTest = tests.activeTest;
  const pastSummary = tests.pastSummary || { totalPast: 0, completedPast: 0, recentCompleted: [] };
  const upcomingRemainingMs = upcomingTest
    ? Math.max(0, Date.parse(upcomingTest.unlockAt) - (nowMs + clockOffsetMs))
    : 0;

  return (
    <div className="page-enter" style={{ maxWidth: 1180, margin: "0 auto", padding: "32px 24px 64px" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 16, marginBottom: 24 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
            <span className="badge-accent" style={{ padding: "3px 10px" }}>
              {activeTrack.label}
            </span>
            <span className="badge-neutral" style={{ padding: "3px 10px" }}>
              {data.user.targetCompany} · {data.user.degree}
            </span>
          </div>
          <h1 style={{ fontSize: 32, fontWeight: 700, letterSpacing: -0.7, marginBottom: 4 }}>
            Welcome back, {data.user.name}
          </h1>
          <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
            {consistency.totalActiveDays ?? 0} active days · {consistency.maxStreak ?? 0}d max streak
          </p>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link to="/practice" className="btn-primary" style={{ textDecoration: "none", padding: "9px 16px" }}>
            {practice.totalUnsolved > 0 ? "Resume Practice →" : "Practice Arena →"}
          </Link>
          <Link to="/mocktest" className="btn-secondary" style={{ textDecoration: "none", padding: "9px 16px" }}>
            Mock Tests
          </Link>
        </div>
      </div>

      {/* Hero Readiness Card */}
      <div className="saas-card" style={{ padding: "24px 28px", marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 24 }}>
          <div>
            <p className="section-label" style={{ marginBottom: 6 }}>Overall Readiness</p>
            <p className="tabular" style={{ fontSize: 48, fontWeight: 700, letterSpacing: -1.5, lineHeight: 1, color: "var(--accent-text)", marginBottom: 8 }}>
              {data.readinessScore}%
            </p>
            <p style={{ fontSize: 14, color: "var(--text-secondary)", marginBottom: 14 }}>
              {data.readinessMessage}
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <span className="badge-accent" style={{ padding: "3px 10px" }}>
                Level: {tests.latestLevel || "beginner"}
              </span>
              <span className="badge-neutral" style={{ padding: "3px 10px" }}>
                Trend: {tests.trend || "stable"}
              </span>
              <span className="badge-neutral" style={{ padding: "3px 10px" }}>
                {roadmap.hasRoadmap ? `${roadmap.progressPercent}% roadmap` : "Roadmap not started"}
              </span>
            </div>
          </div>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <div style={{ padding: "14px 18px", borderRadius: 8, border: "1px solid var(--border)", background: "var(--bg-surface-2)", minWidth: 160 }}>
              <p className="section-label" style={{ fontSize: 11, marginBottom: 6 }}>Practice Completion</p>
              <p className="tabular" style={{ fontSize: 26, fontWeight: 700, color: "var(--accent-text)", lineHeight: 1.1 }}>
                {practice.progressPercent ?? 0}%
              </p>
              <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>
                {practice.totalSolved ?? 0}/{practice.totalQuestions ?? 0} solved
              </p>
            </div>
            <div style={{ padding: "14px 18px", borderRadius: 8, border: "1px solid var(--border)", background: "var(--bg-surface-2)", minWidth: 160 }}>
              <p className="section-label" style={{ fontSize: 11, marginBottom: 6 }}>Roadmap Topics</p>
              <p className="tabular" style={{ fontSize: 26, fontWeight: 700, lineHeight: 1.1 }}>
                {roadmap.completedTopics ?? 0}
                <span style={{ fontSize: 15, fontWeight: 500, color: "var(--text-muted)" }}>/{roadmap.totalTopics ?? 0}</span>
              </p>
              <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>
                {roadmap.inProgressTopics ?? 0} in progress
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14, marginBottom: 20 }}>
        <StatCard
          label="Practice Solved"
          value={`${practice.totalSolved ?? 0}/${practice.totalQuestions ?? 0}`}
          sub={`${practice.totalUnsolved ?? 0} unsolved · ${practice.progressPercent ?? 0}% complete`}
          barWidth={practice.progressPercent ?? 0}
          valueColor="var(--accent-text)"
        />
        <StatCard
          label="Practice Accuracy"
          value={`${practice.accuracy ?? 0}%`}
          sub={`${practice.totalAttempts ?? 0} attempts · ${practice.correct ?? 0} accepted`}
          barWidth={practice.accuracy ?? 0}
        />
        <StatCard
          label="Weekly Mocks Done"
          value={`${tests.completedScheduled ?? 0}/${tests.totalScheduled ?? 0}`}
          sub={`Latest: ${tests.latestAccuracy ?? 0}% · Avg: ${tests.averageAccuracy ?? 0}%`}
          barWidth={tests.totalScheduled > 0 ? Math.round(((tests.completedScheduled ?? 0) / tests.totalScheduled) * 100) : 0}
        />
        <StatCard
          label="Total Active Days"
          value={`${consistency.totalActiveDays ?? 0}d`}
          sub={`Max streak: ${consistency.maxStreak ?? 0}d · Current: ${consistency.currentStreak ?? 0}d`}
          barWidth={Math.min((consistency.maxStreak ?? 0) * 10, 100)}
        />
      </div>

      {/* Row 1: Practice Arena + Phase-Wise Roadmap */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 16, marginBottom: 20 }}>
        <div className="saas-card" style={{ padding: 22 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 16 }}>
            <p className="section-label">Practice Arena</p>
            <Link to="/practice" style={{ fontSize: 12, fontWeight: 500, color: "var(--accent-text)", textDecoration: "none" }}>
              Open Arena →
            </Link>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 16 }}>
            <div style={{ padding: "12px 14px", borderRadius: 8, background: "var(--bg-surface-2)", border: "1px solid var(--border)" }}>
              <p style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 4 }}>Solved</p>
              <p className="tabular" style={{ fontSize: 24, fontWeight: 700, color: "var(--accent-text)", lineHeight: 1.1 }}>{practice.totalSolved ?? 0}</p>
            </div>
            <div style={{ padding: "12px 14px", borderRadius: 8, background: "var(--bg-surface-2)", border: "1px solid var(--border)" }}>
              <p style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 4 }}>Unsolved</p>
              <p className="tabular" style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.1 }}>{practice.totalUnsolved ?? 0}</p>
            </div>
            <div style={{ padding: "12px 14px", borderRadius: 8, background: "var(--bg-surface-2)", border: "1px solid var(--border)" }}>
              <p style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 4 }}>Accuracy</p>
              <p className="tabular" style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.1 }}>{practice.accuracy ?? 0}%</p>
            </div>
          </div>

          <div style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                {activeTrack.label} Completion
              </span>
              <span className="tabular" style={{ fontSize: 12, fontWeight: 600, color: "var(--accent-text)" }}>
                {practice.progressPercent ?? 0}%
              </span>
            </div>
            <div className="progress-track" style={{ marginTop: 0 }}>
              <div
                className="progress-fill"
                style={{ width: `${(practice.totalSolved ?? 0) > 0 ? Math.max(practice.progressPercent ?? 0, 1.5) : 0}%` }}
              />
            </div>
          </div>

          {practice.nextUnsolvedId ? (
            <div style={{ padding: "12px 14px", borderRadius: 8, background: "var(--bg-surface-2)", border: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <p style={{ fontSize: 11, fontWeight: 600, color: "var(--accent-text)", marginBottom: 2 }}>
                  Next unsolved · {practice.nextUnsolvedTopic || activeTrack.shortLabel}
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
            <div style={{ padding: "12px 14px", borderRadius: 8, background: "var(--accent-soft)", border: "1px solid var(--accent-border)" }}>
              <p style={{ fontSize: 13, fontWeight: 500, color: "var(--accent-text)" }}>
                All {practice.totalQuestions} {activeTrack.shortLabel} questions solved.
              </p>
            </div>
          )}
        </div>

        {/* Phase-Wise Roadmap Summary */}
        <div className="saas-card" style={{ padding: 22 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 16 }}>
            <p className="section-label">Phase-Wise Roadmap</p>
            <Link to="/roadmap" style={{ fontSize: 12, fontWeight: 500, color: "var(--accent-text)", textDecoration: "none" }}>
              {roadmap.hasRoadmap ? "Open Roadmap →" : "Setup Roadmap →"}
            </Link>
          </div>

          {!roadmap.hasRoadmap ? (
            <div style={{ padding: "24px 18px", borderRadius: 8, background: "var(--bg-surface-2)", border: "1px dashed var(--border-strong)", textAlign: "center" }}>
              <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 14, lineHeight: 1.6 }}>
                {roadmap.legacyDetected
                  ? "Legacy day-wise roadmap detected. Generate the new self-paced phase-wise roadmap."
                  : "No phase-wise roadmap generated yet. Build a personalized plan for your pace."}
              </p>
              <Link to="/roadmap" className="btn-primary" style={{ textDecoration: "none", padding: "8px 16px" }}>
                Generate Roadmap
              </Link>
            </div>
          ) : (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
                <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                  {roadmap.completedTopics}/{roadmap.totalTopics} topics · {roadmap.inProgressTopics} in progress
                </span>
                <span className="tabular" style={{ fontSize: 12, fontWeight: 600, color: "var(--accent-text)" }}>
                  {roadmap.progressPercent}% complete
                </span>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                {(roadmap.phases || []).map((p) => (
                  <div key={p.phaseId} style={{ padding: "10px 12px", borderRadius: 8, background: "var(--bg-surface-2)", border: "1px solid var(--border)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 6 }}>
                      <span style={{ fontSize: 13, fontWeight: 600 }}>
                        <span style={{ fontSize: 11, color: "var(--accent-text)", marginRight: 8 }}>
                          P{p.phaseNumber}
                        </span>
                        {p.title}
                      </span>
                      <span className="tabular" style={{ fontSize: 12, color: p.isPhaseComplete ? "var(--accent-text)" : "var(--text-secondary)" }}>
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
      </div>

      {/* Row 2: Company-Wise Mock Tests */}
      <div className="saas-card" style={{ padding: 22, marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
          <div>
            <p className="section-label">Company-Wise Weekly Mock Tests</p>
            <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>
              {activeTrack.label} schedule · Personal progress
            </p>
          </div>
          <Link to="/mocktest" style={{ fontSize: 12, fontWeight: 500, color: "var(--accent-text)", textDecoration: "none" }}>
            Open Mock Arena →
          </Link>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 14, marginBottom: 16 }}>
          <div style={{ padding: 16, borderRadius: 8, background: "var(--bg-surface-2)", border: "1px solid var(--border)" }}>
            <p style={{ fontSize: 11, fontWeight: 600, color: "var(--warning)", marginBottom: 6 }}>
              Upcoming Scheduled Test
            </p>
            {upcomingTest ? (
              <>
                <p style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>
                  Week {upcomingTest.week} · {upcomingTest.company}
                </p>
                <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 12, lineHeight: 1.4 }}>
                  {upcomingTest.title}
                </p>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <div>
                    <p style={{ fontSize: 11, color: "var(--text-muted)" }}>Unlocks in</p>
                    <p className="tabular" style={{ fontSize: 15, fontWeight: 700, color: "var(--warning)" }}>
                      {formatCountdown(upcomingRemainingMs)}
                    </p>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <p style={{ fontSize: 11, color: "var(--text-muted)" }}>Unlock date</p>
                    <p style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                      {formatUnlockDate(upcomingTest.unlockAt)}
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.5 }}>
                All scheduled {activeTrack.shortLabel} tests are unlocked.
              </p>
            )}
          </div>

          <div style={{ padding: 16, borderRadius: 8, background: "var(--bg-surface-2)", border: "1px solid var(--border)" }}>
            <p style={{ fontSize: 11, fontWeight: 600, color: "var(--accent-text)", marginBottom: 6 }}>
              Latest Unlocked Test
            </p>
            {activeTest ? (
              <>
                <p style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>
                  Week {activeTest.week} · {activeTest.company}
                </p>
                <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 12, lineHeight: 1.4 }}>
                  {activeTest.title}
                </p>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <p style={{ fontSize: 12, color: "var(--text-muted)" }}>
                    {activeTest.totalQuestions} Qs · {formatDuration(activeTest.duration)} ·{" "}
                    {activeTest.completed ? `Best: ${activeTest.bestAccuracy}%` : "Not taken"}
                  </p>
                  <Link to="/mocktest" className="btn-primary" style={{ textDecoration: "none", padding: "6px 12px", fontSize: 12 }}>
                    {activeTest.completed ? "Retake" : "Take Test"}
                  </Link>
                </div>
              </>
            ) : (
              <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.5 }}>
                No unlocked test yet — check back on the next unlock date.
              </p>
            )}
          </div>

          <div style={{ padding: 16, borderRadius: 8, background: "var(--bg-surface-2)", border: "1px solid var(--border)" }}>
            <p style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", marginBottom: 6 }}>
              Completion Summary
            </p>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
              <p className="tabular" style={{ fontSize: 26, fontWeight: 700, lineHeight: 1 }}>
                {tests.completedScheduled ?? 0}
                <span style={{ fontSize: 14, fontWeight: 500, color: "var(--text-muted)" }}> / {tests.totalScheduled ?? 0}</span>
              </p>
              <span className="tabular" style={{ fontSize: 12, fontWeight: 600, color: "var(--accent-text)" }}>
                Avg {tests.averageAccuracy ?? 0}%
              </span>
            </div>
            <p style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 10 }}>
              Archive: {pastSummary.completedPast ?? 0}/{pastSummary.totalPast ?? 0} done · {tests.totalTests ?? 0} attempts
            </p>
            {pastSummary.recentCompleted?.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                {pastSummary.recentCompleted.slice(0, 3).map((item) => (
                  <div key={item.testId} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, padding: "5px 8px", borderRadius: 6, background: "var(--bg-surface)", border: "1px solid var(--border)" }}>
                    <span style={{ fontSize: 12, color: "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      W{item.week || "?"} · {item.company}
                    </span>
                    <span className="tabular" style={{ fontSize: 12, fontWeight: 600, color: item.accuracy >= 80 ? "var(--accent-text)" : item.accuracy >= 50 ? "var(--warning)" : "var(--danger)", flexShrink: 0 }}>
                      {item.accuracy}% ({formatShortDate(item.completedAt)})
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: 12, color: "var(--text-muted)" }}>
                No completed mock tests yet.
              </p>
            )}
          </div>
        </div>

        {testChartData.length > 0 && (
          <div style={{ borderTop: "1px solid var(--border)", paddingTop: 16 }}>
            <p className="section-label" style={{ marginBottom: 10 }}>Mock Accuracy Trend</p>
            <ResponsiveContainer width="100%" height={150}>
              <LineChart data={testChartData}>
                <XAxis dataKey="name" tick={{ fill: "var(--chart-tick)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "var(--chart-tick)", fontSize: 11 }} axisLine={false} tickLine={false} domain={[0, 100]} />
                <Tooltip content={<ChartTooltip />} />
                <Line type="monotone" dataKey="accuracy" stroke="var(--accent)" strokeWidth={2} dot={{ fill: "var(--accent)", r: 4, strokeWidth: 0 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Row 3: Consistency Tracker + Recent Activity */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 16, marginBottom: 20 }}>
        <div className="saas-card" style={{ padding: 22 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 16 }}>
            <p className="section-label">Consistency Tracker</p>
            <Link to="/consistency" style={{ fontSize: 12, fontWeight: 500, color: "var(--accent-text)", textDecoration: "none" }}>
              View 1-Year Heatmap →
            </Link>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 16 }}>
            <div style={{ padding: "12px 14px", borderRadius: 8, background: "var(--bg-surface-2)", border: "1px solid var(--border)" }}>
              <p style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 4 }}>Active Days</p>
              <p className="tabular" style={{ fontSize: 24, fontWeight: 700, color: "var(--accent-text)", lineHeight: 1.1 }}>{consistency.totalActiveDays ?? 0}</p>
            </div>
            <div style={{ padding: "12px 14px", borderRadius: 8, background: "var(--bg-surface-2)", border: "1px solid var(--border)" }}>
              <p style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 4 }}>Max Streak</p>
              <p className="tabular" style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.1 }}>{consistency.maxStreak ?? 0}d</p>
            </div>
            <div style={{ padding: "12px 14px", borderRadius: 8, background: "var(--bg-surface-2)", border: "1px solid var(--border)" }}>
              <p style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 4 }}>Current</p>
              <p className="tabular" style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.1 }}>{consistency.currentStreak ?? 0}d</p>
            </div>
          </div>

          <p style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 8 }}>
            Last 28 days · {consistency.totalActionsPastYear ?? 0} actions in past year
          </p>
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

        <div className="saas-card" style={{ padding: 22 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 16 }}>
            <p className="section-label">Recent Activity (Last 7 Days)</p>
            <Link to="/consistency" style={{ fontSize: 12, fontWeight: 500, color: "var(--accent-text)", textDecoration: "none" }}>
              Full Log →
            </Link>
          </div>

          {recentActivity.length === 0 ? (
            <div style={{ padding: "28px 16px", textAlign: "center" }}>
              <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
                No study activity in the last 7 days.
              </p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {recentActivity.map((ev) => {
                const dotColor = ev.type === "mock_test" ? "var(--warning)" : ev.status === "correct" ? "var(--accent)" : "var(--danger)";
                return (
                  <div
                    key={ev.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 12,
                      padding: "9px 12px",
                      borderRadius: 8,
                      background: "var(--bg-surface-2)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0, flex: 1 }}>
                      <span
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: "50%",
                          background: dotColor,
                          flexShrink: 0,
                        }}
                      />
                      <p style={{ fontSize: 13, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {ev.description}
                      </p>
                    </div>
                    <span style={{ fontSize: 11, color: "var(--text-muted)", flexShrink: 0 }}>
                      {ev.relativeTime}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Row 4: Topic Performance + Last Test Feedback */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 16 }}>
        <div className="saas-card" style={{ padding: 22 }}>
          <p className="section-label" style={{ marginBottom: 16 }}>
            {activeTrack.shortLabel} Topic Performance
          </p>
          {topicData.length > 0 ? (
            <ResponsiveContainer width="100%" height={170}>
              <BarChart data={topicData} barSize={22}>
                <XAxis dataKey="name" tick={{ fill: "var(--chart-tick)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "var(--chart-tick)", fontSize: 11 }} axisLine={false} tickLine={false} domain={[0, 100]} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="accuracy" radius={[4, 4, 0, 0]}>
                  {topicData.map((e, i) => (
                    <Cell key={i} fill={e.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: 170, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
                No attempts yet — start practicing to see topic accuracy.
              </p>
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 14, paddingTop: 14, borderTop: "1px solid var(--border)" }}>
            <div>
              <p className="section-label" style={{ fontSize: 11, marginBottom: 6 }}>Strong</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {skills.strongTopics.length > 0
                  ? skills.strongTopics.map((t) => (
                      <span key={t} className="badge-accent" style={{ fontSize: 11, padding: "3px 9px" }}>
                        {t}
                      </span>
                    ))
                  : <span style={{ fontSize: 12, color: "var(--text-muted)" }}>None yet</span>}
              </div>
            </div>
            <div>
              <p className="section-label" style={{ fontSize: 11, marginBottom: 6 }}>Focus Areas</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {skills.weakTopics.length > 0
                  ? skills.weakTopics.map((t) => (
                      <Link
                        key={t}
                        to={`/practice?topic=${encodeURIComponent(t)}`}
                        className="badge-danger"
                        style={{ textDecoration: "none", fontSize: 11, padding: "3px 9px" }}
                      >
                        {t} →
                      </Link>
                    ))
                  : <span style={{ fontSize: 12, color: "var(--text-muted)" }}>None yet</span>}
              </div>
            </div>
          </div>
        </div>

        <div className="saas-card" style={{ padding: 22 }}>
          <p className="section-label" style={{ marginBottom: 16 }}>Last Mock Test Feedback</p>
          {tests.latestFeedback ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {tests.latestFeedback.split(" | ").map((f, i) => (
                <div key={i} style={{ display: "flex", gap: 12, padding: "9px 0", borderBottom: "1px solid var(--border)" }}>
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: "50%",
                      background: f.includes("Strong") || f.includes("improvement") ? "var(--accent)" : f.includes("Focus") ? "var(--danger)" : "var(--warning)",
                      marginTop: 7,
                      flexShrink: 0,
                    }}
                  />
                  <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.55 }}>
                    {f}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ padding: "28px 16px", textAlign: "center" }}>
              <p style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 14 }}>
                Take a weekly mock test to receive personalized feedback.
              </p>
              <Link to="/mocktest" className="btn-primary" style={{ textDecoration: "none", padding: "8px 16px" }}>
                Go to Mock Tests
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

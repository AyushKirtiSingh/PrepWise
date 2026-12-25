import { useState, useEffect, useCallback, useMemo } from "react";
import api from "../utils/api";

const HEAT_VARS = [
  "var(--heat-0)",
  "var(--heat-1)",
  "var(--heat-2)",
  "var(--heat-3)",
  "var(--heat-4)",
];

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_LABELS = [
  { row: 1, label: "Mon" },
  { row: 3, label: "Wed" },
  { row: 5, label: "Fri" },
];

const formatDisplayDate = (dateStr) => {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
};

const buildCalendarGrid = (heatmapDays = []) => {
  if (!heatmapDays.length) return { weeks: [], monthMarkers: [] };

  const firstDay = new Date(`${heatmapDays[0].date}T00:00:00Z`);
  const leadingEmpty = firstDay.getUTCDay();

  const padded = [
    ...Array.from({ length: leadingEmpty }, () => null),
    ...heatmapDays,
  ];

  const weeks = [];
  for (let i = 0; i < padded.length; i += 7) {
    const col = padded.slice(i, i + 7);
    while (col.length < 7) col.push(null);
    weeks.push(col);
  }

  const monthMarkers = [];
  let lastMonthKey = "";
  weeks.forEach((week, colIndex) => {
    const firstValid = week.find((d) => d !== null);
    if (!firstValid) return;

    const firstOfMonth = week.find((d) => d && d.date.endsWith("-01"));
    const targetDay = firstOfMonth || (colIndex === 0 ? firstValid : null);
    if (!targetDay) return;

    const monthKey = targetDay.date.slice(0, 7);
    if (monthKey === lastMonthKey) return;

    const lastMarker = monthMarkers[monthMarkers.length - 1];
    if (lastMarker && colIndex - lastMarker.colIndex < 3) {
      if (colIndex === 1) monthMarkers.pop();
      else return;
    }

    const monthIdx = Number(targetDay.date.slice(5, 7)) - 1;
    monthMarkers.push({ colIndex, label: MONTH_NAMES[monthIdx] });
    lastMonthKey = monthKey;
  });

  return { weeks, monthMarkers };
};

const Consistency = () => {
  const [activity, setActivity] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [marking, setMarking] = useState(null);
  const [hoveredDay, setHoveredDay] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      const [actRes, notifRes] = await Promise.all([
        api.get("/consistency"),
        api.get("/consistency/notifications"),
      ]);
      setActivity(actRes.data);
      setNotifications(notifRes.data.notifications || []);
      setLoadError("");
    } catch (err) {
      console.log(err);
      setLoadError(
        err.response?.data?.message ||
          "Failed to load consistency data. Make sure the latest PrepWise backend is deployed."
      );
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const markRead = async (id) => {
    setMarking(id);
    try {
      await api.patch(`/consistency/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
    } catch (err) {
      console.log(err);
    }
    setMarking(null);
  };

  const markAllRead = async () => {
    const unread = notifications.filter((n) => !n.isRead);
    for (const n of unread) {
      try {
        await api.patch(`/consistency/notifications/${n._id}/read`);
      } catch (e) {
        console.log(e);
      }
    }
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const { weeks, monthMarkers } = useMemo(
    () => buildCalendarGrid(activity?.heatmap || []),
    [activity]
  );

  const notifStyle = (type) =>
    ({
      warning: { bg: "var(--warning-soft)", border: "var(--warning-border)", color: "var(--warning)" },
      streak: { bg: "var(--accent-soft)", border: "var(--accent-border)", color: "var(--accent-text)" },
      achievement: { bg: "var(--accent-soft)", border: "var(--accent-border)", color: "var(--accent-text)" },
      reminder: { bg: "var(--bg-surface-2)", border: "var(--border)", color: "var(--text-secondary)" },
    }[type] || {
      bg: "var(--bg-surface-2)",
      border: "var(--border)",
      color: "var(--text-secondary)",
    });

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "60vh" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ width: 32, height: 32, border: "2px solid var(--border)", borderTopColor: "var(--accent)", borderRadius: "50%", animation: "spin 0.8s linear infinite", margin: "0 auto 12px" }} />
          <p style={{ fontSize: 13, color: "var(--text-muted)" }}>Loading consistency data...</p>
        </div>
      </div>
    );
  }

  const totalActiveDays = activity?.totalActiveDays || 0;
  const maxStreak = activity?.maxStreak ?? activity?.longestStreak ?? 0;
  const currentStreak = activity?.currentStreak || 0;
  const totalActionsPastYear = activity?.totalActionsPastYear || 0;
  const recentActivity = activity?.recentActivity || [];
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const CELL_SIZE = 13;
  const CELL_GAP = 4;
  const COL_WIDTH = CELL_SIZE + CELL_GAP;

  const describeDay = (day) => {
    if (!day) return "";
    if (day.count === 0) return "No study activity";
    const parts = [];
    if (day.questions > 0) parts.push(`${day.questions} ${day.questions === 1 ? "question" : "questions"}`);
    if (day.mockTests > 0) parts.push(`${day.mockTests} ${day.mockTests === 1 ? "mock test" : "mock tests"}`);
    return `${day.count} ${day.count === 1 ? "action" : "actions"}${parts.length ? ` (${parts.join(", ")})` : ""}`;
  };

  return (
    <div className="page-enter" style={{ maxWidth: 1120, margin: "0 auto", padding: "32px 24px 64px" }}>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <p className="section-label" style={{ marginBottom: 6 }}>Study Habit &amp; Streaks</p>
        <h1 style={{ fontSize: 30, fontWeight: 700, letterSpacing: -0.6, marginBottom: 6 }}>
          Consistency Tracker
        </h1>
        <p style={{ fontSize: 14, color: "var(--text-secondary)" }}>
          Permanent study log tracking solved practice questions and submitted mock tests.
        </p>
      </div>

      {loadError && (
        <div
          style={{
            background: "var(--danger-soft)",
            border: "1px solid var(--danger-border)",
            borderRadius: 8,
            padding: "12px 16px",
            marginBottom: 18,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <p style={{ fontSize: 13, color: "var(--danger)" }}>{loadError}</p>
          <button onClick={fetchData} className="btn-secondary" style={{ fontSize: 12, padding: "5px 12px" }}>
            Retry
          </button>
        </div>
      )}

      {/* Top stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16, marginBottom: 20 }}>
        <div className="saas-card" style={{ padding: 22 }}>
          <p className="section-label" style={{ marginBottom: 10 }}>Total Active Days</p>
          <p className="tabular" style={{ fontSize: 36, fontWeight: 700, letterSpacing: -1, color: "var(--accent-text)", lineHeight: 1 }}>
            {totalActiveDays}
          </p>
          <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 8 }}>
            All-time study days
          </p>
        </div>

        <div className="saas-card" style={{ padding: 22 }}>
          <p className="section-label" style={{ marginBottom: 10 }}>Max Streak</p>
          <p className="tabular" style={{ fontSize: 36, fontWeight: 700, letterSpacing: -1, color: "var(--text-primary)", lineHeight: 1 }}>
            {maxStreak}
            <span style={{ fontSize: 15, fontWeight: 500, color: "var(--text-muted)", marginLeft: 6 }}>
              {maxStreak === 1 ? "day" : "days"}
            </span>
          </p>
          <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 8 }}>
            Longest consecutive run
          </p>
        </div>

        <div className="saas-card" style={{ padding: 22 }}>
          <p className="section-label" style={{ marginBottom: 10 }}>Current Streak</p>
          <p className="tabular" style={{ fontSize: 36, fontWeight: 700, letterSpacing: -1, color: currentStreak > 0 ? "var(--accent-text)" : "var(--text-primary)", lineHeight: 1 }}>
            {currentStreak}
            <span style={{ fontSize: 15, fontWeight: 500, color: "var(--text-muted)", marginLeft: 6 }}>
              {currentStreak === 1 ? "day" : "days"}
            </span>
          </p>
          <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 8 }}>
            {currentStreak > 0 ? "Active streak — keep going" : "Solve a question to start"}
          </p>
        </div>
      </div>

      {/* 365-day Calendar Heatmap */}
      <div className="saas-card" style={{ padding: 24, marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 18 }}>
          <div>
            <p className="section-label" style={{ marginBottom: 4 }}>365-Day Activity Heatmap</p>
            <p style={{ fontSize: 15, fontWeight: 600 }}>
              <span style={{ color: "var(--accent-text)" }} className="tabular">{totalActionsPastYear}</span>{" "}
              {totalActionsPastYear === 1 ? "study action" : "study actions"} in the past year
            </p>
          </div>

          <div style={{ minHeight: 20, fontSize: 13, color: hoveredDay ? "var(--text-primary)" : "var(--text-muted)", fontWeight: hoveredDay ? 500 : 400 }}>
            {hoveredDay
              ? `${formatDisplayDate(hoveredDay.date)} · ${describeDay(hoveredDay)}`
              : "Hover over a day for details"}
          </div>
        </div>

        <div style={{ overflowX: "auto", paddingBottom: 6 }}>
          <div style={{ display: "inline-block", minWidth: weeks.length * COL_WIDTH + 40 }}>
            {/* Month labels */}
            <div style={{ position: "relative", height: 18, marginLeft: 36, marginBottom: 6 }}>
              {monthMarkers.map((m) => (
                <span
                  key={`${m.label}-${m.colIndex}`}
                  style={{
                    position: "absolute",
                    left: m.colIndex * COL_WIDTH,
                    fontSize: 11,
                    color: "var(--text-muted)",
                    whiteSpace: "nowrap",
                  }}
                >
                  {m.label}
                </span>
              ))}
            </div>

            <div style={{ display: "flex", alignItems: "flex-start" }}>
              {/* Weekday labels */}
              <div style={{ position: "relative", width: 32, height: 7 * CELL_SIZE + 6 * CELL_GAP, marginRight: 4, flexShrink: 0 }}>
                {DAY_LABELS.map((dl) => (
                  <span
                    key={dl.label}
                    style={{
                      position: "absolute",
                      top: dl.row * COL_WIDTH,
                      fontSize: 10,
                      color: "var(--text-muted)",
                      lineHeight: `${CELL_SIZE}px`,
                    }}
                  >
                    {dl.label}
                  </span>
                ))}
              </div>

              {/* Calendar grid columns */}
              <div style={{ display: "flex", gap: CELL_GAP }}>
                {weeks.map((week, wIdx) => (
                  <div key={wIdx} style={{ display: "flex", flexDirection: "column", gap: CELL_GAP }}>
                    {week.map((day, dIdx) => {
                      if (!day) {
                        return (
                          <div
                            key={`empty-${wIdx}-${dIdx}`}
                            style={{ width: CELL_SIZE, height: CELL_SIZE, borderRadius: 3 }}
                          />
                        );
                      }

                      const level = day.level || 0;
                      const isHovered = hoveredDay?.date === day.date;

                      return (
                        <div
                          key={day.date}
                          onMouseEnter={() => setHoveredDay(day)}
                          onMouseLeave={() => setHoveredDay(null)}
                          aria-label={`${formatDisplayDate(day.date)}: ${describeDay(day)}`}
                          style={{
                            width: CELL_SIZE,
                            height: CELL_SIZE,
                            borderRadius: 3,
                            background: HEAT_VARS[level],
                            border: isHovered ? "1px solid var(--text-primary)" : "1px solid transparent",
                            cursor: "pointer",
                            transition: "transform 0.12s ease, border-color 0.12s ease",
                            transform: isHovered ? "scale(1.16)" : "scale(1)",
                          }}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginTop: 14 }}>
          <p style={{ fontSize: 12, color: "var(--text-muted)" }}>
            Each square represents one day; intensity reflects total study actions.
          </p>
          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <span style={{ fontSize: 11, color: "var(--text-muted)", marginRight: 2 }}>Less</span>
            {HEAT_VARS.map((color, idx) => (
              <div
                key={idx}
                style={{
                  width: 11,
                  height: 11,
                  borderRadius: 3,
                  background: color,
                }}
              />
            ))}
            <span style={{ fontSize: 11, color: "var(--text-muted)", marginLeft: 2 }}>More</span>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="saas-card" style={{ padding: 24, marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <p className="section-label">Recent Activity</p>
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Last 7 days</span>
        </div>

        {recentActivity.length === 0 ? (
          <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
            No study activity in the last 7 days. Solve a question or submit a mock test to log activity.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {recentActivity.map((item) => {
              const isMock = item.type === "mock_test";
              const dotColor = isMock
                ? "var(--warning)"
                : item.status === "correct"
                  ? "var(--accent)"
                  : "var(--danger)";

              return (
                <div
                  key={item.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 16,
                    padding: "11px 14px",
                    background: "var(--bg-surface-2)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0, flex: 1 }}>
                    <span
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: "50%",
                        background: dotColor,
                        flexShrink: 0,
                      }}
                    />
                    <span
                      className={isMock ? "badge-warning" : "badge-accent"}
                      style={{ fontSize: 11, padding: "2px 8px", flexShrink: 0 }}
                    >
                      {isMock ? "Mock Test" : "Practice"}
                    </span>
                    <p
                      style={{
                        fontSize: 14,
                        fontWeight: 500,
                        color: "var(--text-primary)",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {item.description}
                    </p>
                  </div>

                  <span style={{ fontSize: 12, color: "var(--text-muted)", whiteSpace: "nowrap", flexShrink: 0 }}>
                    {item.relativeTime}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Notifications */}
      <div className="saas-card" style={{ padding: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <p className="section-label">Notifications</p>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {unreadCount > 0 && (
              <>
                <span className="badge-warning" style={{ padding: "3px 10px" }}>
                  {unreadCount} unread
                </span>
                <button onClick={markAllRead} className="btn-secondary" style={{ fontSize: 12, padding: "5px 12px" }}>
                  Mark all read
                </button>
              </>
            )}
          </div>
        </div>
        {notifications.length === 0 ? (
          <p style={{ fontSize: 13, color: "var(--text-muted)" }}>No notifications yet.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {notifications.map((n) => {
              const s = notifStyle(n.type);
              return (
                <div
                  key={n._id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    padding: "12px 14px",
                    background: s.bg,
                    border: `1px solid ${s.border}`,
                    borderRadius: 8,
                    opacity: n.isRead ? 0.55 : 1,
                    transition: "opacity 0.2s",
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: 13, fontWeight: 500, color: s.color, marginBottom: 4 }}>
                      {n.message}
                    </p>
                    <p style={{ fontSize: 11, color: "var(--text-muted)" }}>
                      {new Date(n.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  {!n.isRead && (
                    <button
                      onClick={() => markRead(n._id)}
                      disabled={marking === n._id}
                      className="btn-secondary"
                      style={{ fontSize: 11, padding: "4px 10px", flexShrink: 0, marginLeft: 12 }}
                    >
                      {marking === n._id ? "..." : "Mark read"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Consistency;

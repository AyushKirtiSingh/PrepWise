const { supabaseAdmin } = require("../config/supabase");
const questionBank = require("../config/questionBank");
const { practiceCurriculum } = require("../config/practiceCurriculum");
const { writeWithSchemaFallback } = require("../utils/supabaseCompat");

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DAYS_IN_YEAR = 365;
const RECENT_ACTIVITY_DAYS = 7;

const questionById = new Map([
  ...questionBank.map((q) => [q.id, q]),
  ...practiceCurriculum.map((q) => [q.id, q]),
]);

const toDateStr = (input = new Date()) => {
  const d = input instanceof Date ? input : new Date(input);
  return d.toISOString().split("T")[0];
};

const parseUTCDate = (dateStr) => {
  const [y, m, d] = dateStr.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};

const diffCalendarDays = (earlierStr, laterStr) =>
  Math.round((parseUTCDate(laterStr) - parseUTCDate(earlierStr)) / MS_PER_DAY);

const addDays = (dateStr, delta) => {
  const d = new Date(parseUTCDate(dateStr) + delta * MS_PER_DAY);
  return d.toISOString().split("T")[0];
};

const getHeatmapLevel = (count) => {
  if (!count || count <= 0) return 0;
  if (count === 1) return 1;
  if (count <= 3) return 2;
  if (count <= 5) return 3;
  return 4;
};

const formatRelativeTime = (timestamp, nowMs = Date.now()) => {
  const tsMs = timestamp instanceof Date ? timestamp.getTime() : new Date(timestamp).getTime();
  const diffMs = Math.max(0, nowMs - tsMs);
  const diffSeconds = Math.floor(diffMs / 1000);

  if (diffSeconds < 60) return "just now";

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `${diffMinutes} ${diffMinutes === 1 ? "minute" : "minutes"} ago`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours} ${diffHours === 1 ? "hour" : "hours"} ago`;
  }

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} ${diffDays === 1 ? "day" : "days"} ago`;
};

const formatQuestionDescription = (questionId, topic, isCorrect, difficulty) => {
  const q = questionById.get(questionId);
  let label = q?.question ? q.question.split(" — ")[0].split("?")[0].trim() : "";
  if (label.length > 56) {
    label = `${label.slice(0, 53).trim()}...`;
  }
  const outcome = q?.type === "coding"
    ? (isCorrect ? "Accepted" : "Wrong Answer")
    : (isCorrect ? "Correct" : "Wrong");
  const resolvedTopic = topic || q?.topic || "Practice";
  const diffText = difficulty || q?.difficulty;

  if (label) {
    return `Solved ${resolvedTopic}${q?.type === "coding" ? " coding" : q?.type === "written" ? " written" : ""}: ${label} (${outcome})`;
  }
  return `Solved ${resolvedTopic}${diffText ? ` (${diffText})` : ""} question (${outcome})`;
};

const formatMockTestDescription = (company, score, totalQuestions, accuracy) => {
  const companyLabel = company ? `${company} ` : "";
  return `Submitted ${companyLabel}mock test (${score}/${totalQuestions}, ${accuracy}% accuracy)`;
};

const calculateStreaks = (activeDateSet, todayStr) => {
  const sortedDates = Array.from(activeDateSet).sort();
  const totalActiveDays = sortedDates.length;
  const lastActiveDate = totalActiveDays > 0 ? sortedDates[totalActiveDays - 1] : null;

  let longestStreak = 0;
  let running = 0;
  for (let i = 0; i < sortedDates.length; i++) {
    if (i > 0 && diffCalendarDays(sortedDates[i - 1], sortedDates[i]) === 1) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) longestStreak = running;
  }

  let currentStreak = 0;
  const yesterdayStr = addDays(todayStr, -1);
  if (activeDateSet.has(todayStr) || activeDateSet.has(yesterdayStr)) {
    let cursor = activeDateSet.has(todayStr) ? todayStr : yesterdayStr;
    while (activeDateSet.has(cursor)) {
      currentStreak += 1;
      cursor = addDays(cursor, -1);
    }
  }

  return { totalActiveDays, currentStreak, longestStreak, lastActiveDate };
};

// ─── PERMANENTLY RECORD A STUDY ACTION (question / mock_test) ───
const recordStudyActivity = async (userId, payload = {}) => {
  const { type, description, status = "completed", topic, sourceId, timestamp } = payload;

  // Only actual study actions count as activity — never logins or passive views.
  if (type !== "question" && type !== "mock_test") {
    return null;
  }

  const eventTime = timestamp ? new Date(timestamp) : new Date();
  const dateStr = toDateStr(eventTime);

  // Determine whether this user already had an active record on dateStr
  const [
    { data: existingLogs, error: logsErr },
    { data: practiceDates, error: pErr },
    { data: testDates, error: tErr },
  ] = await Promise.all([
    supabaseAdmin.from("activity_logs").select("*").eq("user_id", userId),
    supabaseAdmin.from("practice_records").select("created_at").eq("user_id", userId),
    supabaseAdmin.from("test_results").select("created_at").eq("user_id", userId),
  ]);

  if (logsErr) {
    console.error("Supabase activity_logs fetch error:", logsErr.message);
    throw new Error(`Failed to fetch activity logs: ${logsErr.message}`);
  }
  if (pErr) console.error("Supabase practice_records date fetch error:", pErr.message);
  if (tErr) console.error("Supabase test_results date fetch error:", tErr.message);

  const existingActiveDates = new Set();
  let todayExistingLog = null;
  for (const doc of existingLogs || []) {
    if (doc.date === dateStr) todayExistingLog = doc;
    if (doc.is_active && ((Array.isArray(doc.events) && doc.events.length > 0) || (doc.count || 0) > 0 || (Array.isArray(doc.activities_done) && doc.activities_done.length > 0))) {
      existingActiveDates.add(doc.date);
    }
  }

  const wasAlreadyActiveToday = existingActiveDates.has(dateStr);
  existingActiveDates.add(dateStr);

  (practiceDates || []).forEach((p) => { if (p.created_at) existingActiveDates.add(toDateStr(p.created_at)); });
  (testDates || []).forEach((t) => { if (t.created_at) existingActiveDates.add(toDateStr(t.created_at)); });

  const { currentStreak, longestStreak } = calculateStreaks(existingActiveDates, dateStr);

  const eventObj = {
    id: `${type}_${sourceId || eventTime.getTime()}`,
    type,
    description,
    status,
    topic,
    sourceId,
    timestamp: eventTime.toISOString(),
  };

  let savedLog = null;
  if (todayExistingLog) {
    const prevEvents = Array.isArray(todayExistingLog.events) ? todayExistingLog.events : [];
    const prevDone = Array.isArray(todayExistingLog.activities_done) ? todayExistingLog.activities_done : [];
    const updatePayload = {
      is_active: true,
      current_streak: currentStreak,
      longest_streak: longestStreak,
      last_active_date: dateStr,
      inactive_days: 0,
      count: (todayExistingLog.count || 0) + 1,
      activities_done: [...prevDone, description],
      events: [...prevEvents, eventObj],
      updated_at: new Date().toISOString(),
    };
    const { data, error: updErr } = await writeWithSchemaFallback(
      (payload) =>
        supabaseAdmin
          .from("activity_logs")
          .update(payload)
          .eq("id", todayExistingLog.id)
          .select()
          .single(),
      updatePayload,
      ["is_active"],
      "activity_logs"
    );

    if (updErr) {
      console.error("Supabase activity_logs update error:", updErr.message);
      throw new Error(`Failed to update activity log: ${updErr.message}`);
    }
    savedLog = data;
  } else {
    const insertPayload = {
      user_id: userId,
      date: dateStr,
      is_active: true,
      current_streak: currentStreak,
      longest_streak: longestStreak,
      last_active_date: dateStr,
      inactive_days: 0,
      count: 1,
      activities_done: [description],
      events: [eventObj],
      updated_at: new Date().toISOString(),
    };
    const { data, error: insErr } = await writeWithSchemaFallback(
      (payload) =>
        supabaseAdmin
          .from("activity_logs")
          .insert(payload)
          .select()
          .single(),
      insertPayload,
      ["user_id", "date", "is_active"],
      "activity_logs"
    );

    if (insErr) {
      console.error("Supabase activity_logs insert error:", insErr.message);
      throw new Error(`Failed to insert activity log: ${insErr.message}`);
    }
    savedLog = data;
  }

  // Fire streak milestone notifications once per newly completed active day
  if (!wasAlreadyActiveToday) {
    let notifMsg = null;
    let notifType = "streak";
    if (currentStreak === 3) {
      notifMsg = "You are on a 3 day streak! Keep it up!";
    } else if (currentStreak === 7) {
      notifMsg = "Amazing! 7 day streak achieved! You are on fire!";
    } else if (currentStreak === 30) {
      notifMsg = "Incredible! 30 day streak! You are unstoppable!";
      notifType = "achievement";
    }
    if (notifMsg) {
      const { error: notifErr } = await supabaseAdmin
        .from("notifications")
        .insert({ user_id: userId, message: notifMsg, type: notifType });
      if (notifErr) console.error("Supabase notification insert error:", notifErr.message);
    }
  }

  return {
    ...savedLog,
    currentStreak: savedLog.current_streak,
    longestStreak: savedLog.longest_streak,
  };
};

// ─── BUILD FULL PERMANENT CONSISTENCY SUMMARY ─────────
const buildConsistencySummary = async (userId) => {
  const now = new Date();
  const nowMs = now.getTime();
  const todayStr = toDateStr(now);

  const [
    { data: activityLogs, error: actErr },
    { data: practiceRecords, error: pracErr },
    { data: testResults, error: testErr },
  ] = await Promise.all([
    supabaseAdmin.from("activity_logs").select("*").eq("user_id", userId).order("date", { ascending: true }),
    supabaseAdmin.from("practice_records").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    supabaseAdmin.from("test_results").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
  ]);

  if (actErr) {
    console.error("Supabase buildConsistencySummary activity_logs error:", actErr.message);
    throw new Error(`Failed to fetch activity logs: ${actErr.message}`);
  }
  if (pracErr) {
    console.error("Supabase buildConsistencySummary practice_records error:", pracErr.message);
    throw new Error(`Failed to fetch practice records: ${pracErr.message}`);
  }
  if (testErr) {
    console.error("Supabase buildConsistencySummary test_results error:", testErr.message);
    throw new Error(`Failed to fetch test results: ${testErr.message}`);
  }

  const seenSourceIds = new Set();
  const allEvents = [];

  // 1. Collect all permanent study events stored in activity_logs
  for (const log of activityLogs || []) {
    if (!Array.isArray(log.events)) continue;
    for (const ev of log.events) {
      if (ev.type !== "question" && ev.type !== "mock_test") continue;
      if (ev.sourceId) seenSourceIds.add(ev.sourceId);
      const ts = ev.timestamp ? new Date(ev.timestamp) : new Date(`${log.date}T12:00:00.000Z`);
      allEvents.push({
        id: String(ev.id || ev._id || `${ev.type}_${ev.sourceId || ts.getTime()}`),
        type: ev.type,
        description: ev.description,
        status: ev.status || "completed",
        topic: ev.topic || (ev.type === "mock_test" ? "Mock Test" : "Practice"),
        timestamp: ts,
        date: toDateStr(ts),
      });
    }
  }

  // 2. Backfill any practice_records not yet recorded in activity_logs.events
  for (const rec of practiceRecords || []) {
    const sourceId = rec.id;
    if (seenSourceIds.has(sourceId)) continue;
    seenSourceIds.add(sourceId);
    const ts = rec.created_at ? new Date(rec.created_at) : new Date();
    allEvents.push({
      id: `practice_${sourceId}`,
      type: "question",
      description: formatQuestionDescription(
        rec.question_id,
        rec.topic,
        rec.is_correct,
        rec.difficulty
      ),
      status: rec.is_correct ? "correct" : "wrong",
      topic: rec.topic || "Practice",
      timestamp: ts,
      date: toDateStr(ts),
    });
  }

  // 3. Backfill any test_results not yet recorded in activity_logs.events
  for (const test of testResults || []) {
    const sourceId = test.test_id || test.id;
    if (seenSourceIds.has(sourceId)) continue;
    seenSourceIds.add(sourceId);
    const ts = test.created_at ? new Date(test.created_at) : new Date();
    allEvents.push({
      id: `test_${sourceId}`,
      type: "mock_test",
      description: formatMockTestDescription(
        test.company || "",
        test.score,
        test.total_questions,
        test.accuracy
      ),
      status: "completed",
      topic: test.company || "Mock Test",
      timestamp: ts,
      date: toDateStr(ts),
    });
  }

  // Aggregate daily counts across ALL historical active dates
  const dailyMap = new Map();
  for (const ev of allEvents) {
    if (!dailyMap.has(ev.date)) {
      dailyMap.set(ev.date, { count: 0, questions: 0, mockTests: 0 });
    }
    const bucket = dailyMap.get(ev.date);
    bucket.count += 1;
    if (ev.type === "question") bucket.questions += 1;
    if (ev.type === "mock_test") bucket.mockTests += 1;
  }

  const activeDateSet = new Set(dailyMap.keys());
  const { totalActiveDays, currentStreak, longestStreak, lastActiveDate } =
    calculateStreaks(activeDateSet, todayStr);

  // Build full 365-day calendar heatmap (oldest -> today)
  const heatmap = [];
  let totalActionsPastYear = 0;
  for (let offset = DAYS_IN_YEAR - 1; offset >= 0; offset--) {
    const dateStr = addDays(todayStr, -offset);
    const bucket = dailyMap.get(dateStr) || { count: 0, questions: 0, mockTests: 0 };
    totalActionsPastYear += bucket.count;
    heatmap.push({
      date: dateStr,
      count: bucket.count,
      level: getHeatmapLevel(bucket.count),
      questions: bucket.questions,
      mockTests: bucket.mockTests,
    });
  }

  // Recent Activity: strictly last 7 days, newest first, relative time ONLY
  const cutoffMs = nowMs - RECENT_ACTIVITY_DAYS * MS_PER_DAY;
  const recentActivity = allEvents
    .filter((ev) => {
      const tsMs = ev.timestamp.getTime();
      return tsMs >= cutoffMs && tsMs <= nowMs + 60 * 1000;
    })
    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
    .slice(0, 50)
    .map((ev) => ({
      id: ev.id,
      type: ev.type,
      description: ev.description,
      status: ev.status,
      topic: ev.topic,
      relativeTime: formatRelativeTime(ev.timestamp, nowMs),
    }));

  return {
    totalActiveDays,
    currentStreak,
    longestStreak,
    maxStreak: longestStreak,
    lastActiveDate,
    totalActions: allEvents.length,
    totalActionsPastYear,
    todayStr,
    heatmap,
    recentActivity,
  };
};

// ─── LOG ACTIVITY ENDPOINT (study actions only) ────────
exports.logActivity = async (req, res) => {
  try {
    const userId = req.userId;
    const { type, activity, status, topic, sourceId } = req.body;

    // Reject login events or non-study actions so they can never pollute ActivityLog
    if (type !== "question" && type !== "mock_test") {
      return res.status(400).json({
        message: "Only study actions (solving a question or submitting a mock test) count as activity.",
      });
    }

    if (!activity || typeof activity !== "string") {
      return res.status(400).json({ message: "Activity description is required" });
    }

    const log = await recordStudyActivity(userId, {
      type,
      description: activity.trim(),
      status: status || "completed",
      topic,
      sourceId,
    });

    res.status(200).json({
      message: "Activity logged",
      date: log.date,
      currentStreak: log.currentStreak,
      longestStreak: log.longestStreak,
      count: log.count,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── GET MY ACTIVITY STATS ────────────────────────────
exports.getMyActivity = async (req, res) => {
  try {
    const summary = await buildConsistencySummary(req.userId);
    res.status(200).json(summary);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── GET MY NOTIFICATIONS ─────────────────────────────
exports.getNotifications = async (req, res) => {
  try {
    const userId = req.userId;

    const { data, error } = await supabaseAdmin
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) {
      console.error("Supabase getNotifications error:", error.message);
      return res.status(500).json({ message: "Failed to fetch notifications", error: error.message });
    }

    const notifications = (data || []).map((n) => ({
      _id: n.id,
      id: n.id,
      userId: n.user_id,
      message: n.message,
      type: n.type,
      isRead: Boolean(n.is_read),
      createdAt: n.created_at,
    }));

    const unreadCount = notifications.filter((n) => !n.isRead).length;

    res.status(200).json({
      unreadCount,
      notifications,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── MARK NOTIFICATION AS READ ────────────────────────
exports.markAsRead = async (req, res) => {
  try {
    const { notificationId } = req.params;

    const { error } = await supabaseAdmin
      .from("notifications")
      .update({ is_read: true })
      .eq("id", notificationId)
      .eq("user_id", req.userId);

    if (error) {
      console.error("Supabase markAsRead error:", error.message);
      return res.status(500).json({ message: "Failed to update notification", error: error.message });
    }

    res.status(200).json({ message: "Notification marked as read" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

exports.recordStudyActivity = recordStudyActivity;
exports.buildConsistencySummary = buildConsistencySummary;
exports.formatQuestionDescription = formatQuestionDescription;
exports.formatMockTestDescription = formatMockTestDescription;
exports.toDateStr = toDateStr;
exports.diffCalendarDays = diffCalendarDays;

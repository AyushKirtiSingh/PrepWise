const { supabaseAdmin } = require("../config/supabase");
const { getProfileById } = require("../config/profile");
const { getTrackConfig } = require("../config/practiceCurriculum");
const { getMockScheduleForTrack } = require("../config/mockTestSchedule");
const {
  calcProgressPercent,
  getUserProgressMap,
  findNextUnsolvedId,
  buildTopicAnalysis,
  buildPracticeStats,
} = require("./practiceController");
const { computeRoadmapMetrics, mapRoadmapRow } = require("./roadmapController");
const { buildConsistencySummary } = require("./consistencyController");
const { extractMockTestId } = require("../utils/supabaseCompat");

const getLatestUnlockedWeek = (schedule, nowMs) => {
  let latest = 0;
  for (const t of schedule) {
    if (Date.parse(t.unlockAt) <= nowMs && t.week > latest) {
      latest = t.week;
    }
  }
  return latest;
};

exports.getDashboard = async (req, res) => {
  try {
    const userId = req.userId;

    // 1. User profile & strictly authorized role track (never trust client params)
    const user = await getProfileById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const track = getTrackConfig(user.targetRole);
    const allowedQuestionIds = new Set(track.questions.map((q) => q.id));
    const schedule = getMockScheduleForTrack(track.id);
    const allowedMockIds = new Set(schedule.map((t) => t.id));
    const nowMs = Date.now();

    // 2. Fetch all persisted sources in parallel
    const [practiceData, testRes, roadmapRes, consistency] = await Promise.all([
      getUserProgressMap(userId, allowedQuestionIds),
      supabaseAdmin
        .from("test_results")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      supabaseAdmin
        .from("roadmaps")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle(),
      buildConsistencySummary(userId),
    ]);

    if (testRes.error) {
      console.error("Supabase dashboard test_results error:", testRes.error.message);
      throw new Error(`Failed to fetch test results: ${testRes.error.message}`);
    }
    if (roadmapRes.error) {
      console.error("Supabase dashboard roadmaps error:", roadmapRes.error.message);
      throw new Error(`Failed to fetch roadmap: ${roadmapRes.error.message}`);
    }

    const allUserTests = (testRes.data || []).map((r) => ({
      _id: r.id,
      id: r.id,
      userId: r.user_id,
      testId: r.test_id,
      mockTestId: r.mock_test_id || extractMockTestId(r.test_id) || null,
      week: r.week ?? null,
      company: r.company || null,
      title: r.title || null,
      isPastTest: Boolean(r.is_past_test),
      score: r.score,
      totalQuestions: r.total_questions,
      accuracy: Number(r.accuracy),
      timeTaken: r.time_taken || 0,
      topicBreakdown: Array.isArray(r.topic_breakdown) ? r.topic_breakdown : [],
      typeBreakdown: Array.isArray(r.type_breakdown) ? r.type_breakdown : [],
      level: r.level || "beginner",
      feedback: r.feedback || "",
      readinessScore: r.readiness_score ?? 0,
      createdAt: r.created_at,
    }));
    const roadmapDoc = mapRoadmapRow(roadmapRes.data);

    // 3. Practice Arena stats (strictly scoped to user's assigned role)
    const { progressMap, records: practiceRecords } = practiceData;
    const pStats = buildPracticeStats(track, progressMap, practiceRecords);
    const totalAttemptedUnsolved = track.questions.filter((q) => {
      const p = progressMap.get(q.id);
      return p && !p.solved && p.attempts > 0;
    }).length;
    const practiceProgressPercent = calcProgressPercent(
      pStats.uniqueSolved,
      pStats.totalCurriculum
    );
    const nextUnsolvedId = findNextUnsolvedId(null, progressMap, track.questions);
    const nextUnsolvedQuestion = nextUnsolvedId
      ? track.questions.find((q) => q.id === nextUnsolvedId)
      : null;

    const topicAnalysis = buildTopicAnalysis(practiceRecords);
    const strongTopics = topicAnalysis
      .filter((t) => t.status === "strong")
      .map((t) => t.topic);
    const weakTopics = topicAnalysis
      .filter((t) => t.status === "weak")
      .map((t) => t.topic);

    // 4. Company-Wise Mock Tests (strictly scoped to user's assigned role, NO rankings)
    const roleTests = allUserTests.filter(
      (r) => r.mockTestId && allowedMockIds.has(r.mockTestId)
    );
    const attemptsByMockId = new Map();
    for (const r of roleTests) {
      if (!attemptsByMockId.has(r.mockTestId)) {
        attemptsByMockId.set(r.mockTestId, []);
      }
      attemptsByMockId.get(r.mockTestId).push(r);
    }

    const latestUnlockedWeek = getLatestUnlockedWeek(schedule, nowMs);
    let completedScheduled = 0;
    let totalPast = 0;
    let completedPast = 0;
    let activeTest = null;
    let upcomingTest = null;

    for (const t of schedule) {
      const unlockMs = Date.parse(t.unlockAt);
      const locked = nowMs < unlockMs;
      const attempts = attemptsByMockId.get(t.id) || [];
      const completed = attempts.length > 0;
      const bestAccuracy = completed
        ? Math.max(...attempts.map((a) => a.accuracy || 0))
        : null;
      const bestScore = completed
        ? Math.max(...attempts.map((a) => a.score || 0))
        : null;

      if (completed) completedScheduled += 1;

      if (locked) {
        if (!upcomingTest || unlockMs < Date.parse(upcomingTest.unlockAt)) {
          upcomingTest = {
            id: t.id,
            week: t.week,
            company: t.company,
            title: t.title,
            accent: t.accent,
            duration: t.duration,
            totalQuestions: t.totalQuestions,
            unlockAt: t.unlockAt,
            unlockInMs: Math.max(0, unlockMs - nowMs),
          };
        }
      } else if (t.week === latestUnlockedWeek) {
        activeTest = {
          id: t.id,
          week: t.week,
          company: t.company,
          title: t.title,
          accent: t.accent,
          duration: t.duration,
          totalQuestions: t.totalQuestions,
          unlockAt: t.unlockAt,
          completed,
          attempts: attempts.length,
          bestAccuracy,
          bestScore,
        };
      } else {
        totalPast += 1;
        if (completed) completedPast += 1;
      }
    }

    const totalTestAttempts = roleTests.length;
    const latestTest = roleTests[0] || null;
    const latestAccuracy = latestTest ? latestTest.accuracy : 0;
    const averageAccuracy =
      totalTestAttempts > 0
        ? Math.round(
            roleTests.reduce((sum, r) => sum + (r.accuracy || 0), 0) /
              totalTestAttempts
          )
        : 0;
    const latestLevel = latestTest ? latestTest.level : "beginner";

    let trend = "stable";
    let trendValue = 0;
    if (roleTests.length >= 2) {
      trendValue = roleTests[0].accuracy - roleTests[1].accuracy;
      trend =
        trendValue > 0 ? "improving" : trendValue < 0 ? "declining" : "stable";
    }

    const recentChart = roleTests
      .slice(0, 10)
      .reverse()
      .map((t, i) => ({
        name: t.week ? `W${t.week}` : `T${i + 1}`,
        company: t.company || "Mock",
        accuracy: t.accuracy,
      }));

    const recentCompletedTests = roleTests.slice(0, 4).map((t) => ({
      testId: t.testId,
      mockTestId: t.mockTestId,
      week: t.week,
      company: t.company,
      title: t.title,
      score: t.score,
      totalQuestions: t.totalQuestions,
      accuracy: t.accuracy,
      isPastTest: Boolean(t.isPastTest),
      completedAt: t.createdAt,
    }));

    // 5. Phase-wise Roadmap summary (no day-wise data)
    let roadmapProgress = {
      hasRoadmap: false,
      legacyDetected: false,
      completedTopics: 0,
      totalTopics: 0,
      inProgressTopics: 0,
      notStartedTopics: 0,
      progressPercent: 0,
      targetTimeLabel: null,
      currentLevelLabel: null,
      targetGoalLabel: null,
      phases: [],
    };

    if (roadmapDoc) {
      if (Array.isArray(roadmapDoc.phases) && roadmapDoc.phases.length > 0) {
        const computed = computeRoadmapMetrics(roadmapDoc);
        roadmapProgress = {
          hasRoadmap: true,
          legacyDetected: false,
          completedTopics: computed.completedTopics,
          totalTopics: computed.totalTopics,
          inProgressTopics: computed.inProgressTopics,
          notStartedTopics: computed.notStartedTopics,
          progressPercent: computed.progressPercent,
          targetTimeLabel: computed.targetTimeLabel,
          currentLevelLabel: computed.currentLevelLabel,
          targetGoalLabel: computed.targetGoalLabel,
          phases: computed.phases.map((p) => ({
            phaseId: p.phaseId,
            phaseNumber: p.phaseNumber,
            title: p.title,
            accent: p.accent,
            total: p.total,
            completed: p.completed,
            inProgress: p.inProgress,
            notStarted: p.notStarted,
            progressPercent: p.progressPercent,
            isPhaseComplete: p.isPhaseComplete,
          })),
        };
      } else {
        roadmapProgress.legacyDetected = true;
      }
    }

    // 6. Consistency Tracker (permanent stats, 28-day preview, last 7 days relative-time activity)
    const recentActivity = (consistency.recentActivity || []).slice(0, 7);

    // 7. Overall readiness score (role-scoped weighted metric)
    const readinessScore = Math.round(
      latestAccuracy * 0.4 +
        pStats.accuracy * 0.3 +
        roadmapProgress.progressPercent * 0.3
    );

    res.status(200).json({
      serverTime: new Date(nowMs).toISOString(),
      activeTrack: {
        id: track.id,
        label: track.label,
        shortLabel: track.shortLabel,
        description: track.description,
        accent: track.accent,
      },
      user: {
        name: user.name,
        email: req.userEmail || null,
        targetCompany: user.targetCompany,
        targetRole: track.label,
        targetRoleId: track.id,
        degree: user.degree,
        background: user.background,
      },
      readinessScore,
      readinessMessage: `You are ${readinessScore}% ready for ${track.label} at ${user.targetCompany}`,
      practiceStats: {
        totalSolved: pStats.uniqueSolved,
        totalQuestions: pStats.totalCurriculum,
        totalUnsolved: pStats.remainingUnsolved,
        totalAttempted: totalAttemptedUnsolved,
        totalAttempts: pStats.total,
        correct: pStats.correct,
        wrong: pStats.wrong,
        accuracy: pStats.accuracy,
        progressPercent: practiceProgressPercent,
        nextUnsolvedId,
        nextUnsolvedTopic: nextUnsolvedQuestion?.topic || null,
        nextUnsolvedTitle: nextUnsolvedQuestion?.question || null,
      },
      testStats: {
        totalTests: totalTestAttempts,
        totalScheduled: schedule.length,
        completedScheduled,
        latestAccuracy,
        averageAccuracy,
        latestLevel,
        trend,
        trendValue,
        latestFeedback: latestTest ? latestTest.feedback : null,
        activeTest,
        upcomingTest,
        pastSummary: {
          totalPast,
          completedPast,
          recentCompleted: recentCompletedTests,
        },
        recentChart,
      },
      skillInsights: {
        strongTopics,
        weakTopics,
        topicAnalysis,
      },
      roadmapProgress,
      consistencyStats: {
        currentStreak: consistency.currentStreak,
        maxStreak: consistency.maxStreak,
        totalActiveDays: consistency.totalActiveDays,
        totalActionsPastYear: consistency.totalActionsPastYear,
        lastActive: consistency.lastActiveDate,
        recent28Days: (consistency.heatmap || []).slice(-28),
        recentActivity,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

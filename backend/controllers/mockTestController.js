const { supabaseAdmin } = require("../config/supabase");
const { getProfileById } = require("../config/profile");
const { normalizeTrackId, getTrackConfig } = require("../config/practiceCurriculum");
const companyPatterns = require("../config/companyPatterns");
const {
  mockTestById,
  getMockScheduleForTrack,
} = require("../config/mockTestSchedule");
const { recordStudyActivity, formatMockTestDescription } = require("./consistencyController");
const { runCode } = require("../utils/codeRunner");
const { writeWithSchemaFallback, extractMockTestId } = require("../utils/supabaseCompat");

// Always derive authorized role track from the user's database profile
const getAuthorizedTrack = async (userId) => {
  const profile = await getProfileById(userId);
  const trackId = normalizeTrackId(profile?.targetRole);
  return getTrackConfig(trackId);
};

const getTestLifecycleStatus = (test, nowMs, latestUnlockedWeek) => {
  const unlockMs = Date.parse(test.unlockAt);
  if (nowMs < unlockMs) return "upcoming";
  if (test.week === latestUnlockedWeek) return "available";
  return "past";
};

const getLatestUnlockedWeek = (schedule, nowMs) => {
  let latest = 0;
  for (const t of schedule) {
    if (Date.parse(t.unlockAt) <= nowMs && t.week > latest) {
      latest = t.week;
    }
  }
  return latest;
};

const sanitizeQuestionForExam = (q) => {
  const base = {
    id: q.id,
    topic: q.topic,
    type: q.type || "MCQ",
    difficulty: q.difficulty,
    question: q.question,
    description: q.description || null,
    source: q.source || null,
    sourceUrl: q.sourceUrl || null,
  };

  if (base.type === "MCQ") {
    base.options = q.options;
  } else if (base.type === "written") {
    base.minWords = q.minWords || 10;
    base.conceptLabels = (q.conceptGroups || []).map((g) => g.label);
  } else if (base.type === "coding") {
    base.examples = q.examples || [];
    base.constraints = q.constraints || [];
    base.functionName = q.functionName;
    base.starterCode = q.starterCode;
    base.sampleTests = (q.testCases || [])
      .filter((tc) => tc.isSample)
      .map((tc, idx) => ({
        index: idx + 1,
        input: tc.args.map((a) => JSON.stringify(a)).join(", "),
        expected: JSON.stringify(tc.expected),
      }));
    base.totalTestCount = (q.testCases || []).length;
  }

  return base;
};

const evaluateWrittenQuestion = (q, rawText) => {
  const trimmed = (rawText || "").trim();
  const words = trimmed.split(/\s+/).filter(Boolean);
  const lower = trimmed.toLowerCase();
  const groups = q.conceptGroups || [];

  const matchedConcepts = [];
  const missingConcepts = [];
  for (const g of groups) {
    const found = (g.terms || []).some((term) => lower.includes(term.toLowerCase()));
    if (found) matchedConcepts.push(g.label);
    else missingConcepts.push(g.label);
  }

  const totalGroups = groups.length || 1;
  const scorePercent = Math.round((matchedConcepts.length / totalGroups) * 100);
  const minWords = q.minWords || 10;
  const hasMinWords = words.length >= minWords;
  const isCorrect = hasMinWords && scorePercent >= 60;

  let verdict = "Accepted";
  if (!trimmed) verdict = "Not Answered";
  else if (!hasMinWords) verdict = "Too Short";
  else if (!isCorrect) verdict = "Needs Improvement";

  return {
    isCorrect,
    verdict,
    scorePercent,
    matchedConcepts,
    missingConcepts,
    wordCount: words.length,
    minWords,
    writtenAnswer: trimmed.slice(0, 2000),
  };
};

const mapTestResultRow = (r) => ({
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
});

const fetchUserTestResults = async (userId) => {
  const { data, error } = await supabaseAdmin
    .from("test_results")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Supabase fetchUserTestResults error:", error.message);
    throw new Error(`Failed to fetch test results: ${error.message}`);
  }
  return (data || []).map(mapTestResultRow);
};

// ─── GET WEEKLY SCHEDULE FOR LOGGED-IN USER'S ROLE ONLY (NO RANKINGS) ───
exports.getSchedule = async (req, res) => {
  try {
    const userId = req.userId;
    const track = await getAuthorizedTrack(userId);
    const schedule = getMockScheduleForTrack(track.id);
    const allowedMockIds = new Set(schedule.map((t) => t.id));

    const nowMs = Date.now();
    const latestUnlockedWeek = getLatestUnlockedWeek(schedule, nowMs);

    const userTests = await fetchUserTestResults(userId);
    const attemptsByMockId = new Map();

    for (const r of userTests) {
      if (!r.mockTestId || !allowedMockIds.has(r.mockTestId)) continue;
      if (!attemptsByMockId.has(r.mockTestId)) {
        attemptsByMockId.set(r.mockTestId, []);
      }
      attemptsByMockId.get(r.mockTestId).push(r);
    }

    let completedCount = 0;
    let availableCount = 0;
    let pastCount = 0;
    let upcomingCount = 0;

    const tests = schedule.map((t) => {
      const unlockMs = Date.parse(t.unlockAt);
      const locked = nowMs < unlockMs;
      const status = getTestLifecycleStatus(t, nowMs, latestUnlockedWeek);
      const attempts = attemptsByMockId.get(t.id) || [];
      const completed = attempts.length > 0;
      const bestAccuracy = completed ? Math.max(...attempts.map((a) => a.accuracy || 0)) : null;
      const bestScore = completed ? Math.max(...attempts.map((a) => a.score || 0)) : null;
      const lastAccuracy = completed ? attempts[0].accuracy : null;

      if (completed) completedCount += 1;
      if (status === "available") availableCount += 1;
      else if (status === "past") pastCount += 1;
      else upcomingCount += 1;

      return {
        id: t.id,
        track: t.track,
        week: t.week,
        company: t.company,
        accent: t.accent,
        title: t.title,
        description: t.description,
        duration: t.duration,
        totalQuestions: t.totalQuestions,
        breakdown: t.breakdown,
        tips: t.tips,
        unlockAt: t.unlockAt,
        locked,
        status,
        soloPractice: status === "past",
        completed,
        attempts: attempts.length,
        bestScore,
        bestAccuracy,
        lastAccuracy,
      };
    });

    res.status(200).json({
      serverTime: new Date(nowMs).toISOString(),
      activeTrack: {
        id: track.id,
        label: track.label,
        shortLabel: track.shortLabel,
        accent: track.accent,
      },
      summary: {
        totalTests: tests.length,
        completedCount,
        availableCount,
        pastCount,
        upcomingCount,
      },
      tests,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── GET SINGLE SCHEDULED TEST (ENFORCES ROLE + UNLOCK LOCK) ───
exports.getScheduledTest = async (req, res) => {
  try {
    const { testId } = req.params;
    const test = mockTestById.get(testId);
    if (!test) {
      return res.status(404).json({ message: "Mock test not found" });
    }

    const track = await getAuthorizedTrack(req.userId);
    if (test.track !== track.id) {
      return res.status(403).json({
        message: `Access denied: this mock test belongs to a different role track. Your account is set to ${track.label}.`,
      });
    }

    const nowMs = Date.now();
    const unlockMs = Date.parse(test.unlockAt);
    if (nowMs < unlockMs) {
      return res.status(403).json({
        message: `Week ${test.week} (${test.company}) mock test is locked until ${test.unlockAt}.`,
        locked: true,
        unlockAt: test.unlockAt,
        serverTime: new Date(nowMs).toISOString(),
      });
    }

    const schedule = getMockScheduleForTrack(track.id);
    const latestUnlockedWeek = getLatestUnlockedWeek(schedule, nowMs);
    const status = getTestLifecycleStatus(test, nowMs, latestUnlockedWeek);

    res.status(200).json({
      id: test.id,
      track: test.track,
      week: test.week,
      company: test.company,
      accent: test.accent,
      title: test.title,
      description: test.description,
      duration: test.duration,
      totalQuestions: test.totalQuestions,
      breakdown: test.breakdown,
      tips: test.tips,
      unlockAt: test.unlockAt,
      status,
      soloPractice: status === "past",
      questions: test.questions.map(sanitizeQuestionForExam),
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── RUN SAMPLE CODE INSIDE A MOCK TEST (ENFORCES ROLE + LOCK) ───
exports.runSampleCode = async (req, res) => {
  try {
    const { testId, questionId, language = "javascript", code } = req.body;
    const test = testId ? mockTestById.get(testId) : null;
    if (!test) {
      return res.status(404).json({ message: "Mock test not found" });
    }

    const track = await getAuthorizedTrack(req.userId);
    if (test.track !== track.id) {
      return res.status(403).json({
        message: `Access denied: this mock test belongs to a different role track. Your account is set to ${track.label}.`,
      });
    }

    if (Date.now() < Date.parse(test.unlockAt)) {
      return res.status(403).json({
        message: `Week ${test.week} (${test.company}) mock test is locked until ${test.unlockAt}.`,
        locked: true,
        unlockAt: test.unlockAt,
      });
    }

    const question = test.questions.find((q) => q.id === questionId && q.type === "coding");
    if (!question) {
      return res.status(404).json({ message: "Coding question not found in this mock test" });
    }

    const result = runCode({ language, code, problem: question, mode: "sample" });
    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ message: "Runner error", error: error.message });
  }
};

// ─── SUBMIT TEST (GRADES MCQs + WRITTEN + CODING SERVER-SIDE) ───
exports.submitTest = async (req, res) => {
  try {
    const userId = req.userId;
    const { testId, answers, timeTaken } = req.body;

    if (!answers || !Array.isArray(answers)) {
      return res.status(400).json({ message: "No answers submitted" });
    }

    const scheduledTest = testId ? mockTestById.get(testId) : null;
    if (!scheduledTest) {
      return res.status(404).json({ message: "Mock test not found" });
    }

    const track = await getAuthorizedTrack(userId);
    if (scheduledTest.track !== track.id) {
      return res.status(403).json({
        message: `Access denied: this mock test belongs to a different role track. Your account is set to ${track.label}.`,
      });
    }

    const nowMs = Date.now();
    if (nowMs < Date.parse(scheduledTest.unlockAt)) {
      return res.status(403).json({
        message: `Week ${scheduledTest.week} (${scheduledTest.company}) mock test is locked until ${scheduledTest.unlockAt}.`,
        locked: true,
        unlockAt: scheduledTest.unlockAt,
      });
    }

    const schedule = getMockScheduleForTrack(track.id);
    const allowedMockIds = new Set(schedule.map((t) => t.id));
    const latestUnlockedWeek = getLatestUnlockedWeek(schedule, nowMs);
    const status = getTestLifecycleStatus(scheduledTest, nowMs, latestUnlockedWeek);

    const submittedByQId = new Map();
    for (const a of answers) {
      if (a && a.questionId !== undefined) {
        submittedByQId.set(a.questionId, a);
      }
    }

    let correct = 0;
    const topicMap = {};
    const typeMap = {
      MCQ: { type: "MCQ", correct: 0, total: 0 },
      written: { type: "written", correct: 0, total: 0 },
      coding: { type: "coding", correct: 0, total: 0 },
    };

    const review = scheduledTest.questions.map((q) => {
      const sub = submittedByQId.get(q.id) || {};
      const qType = q.type || "MCQ";
      if (!topicMap[q.topic]) topicMap[q.topic] = { topic: q.topic, correct: 0, total: 0 };
      topicMap[q.topic].total += 1;
      if (!typeMap[qType]) typeMap[qType] = { type: qType, correct: 0, total: 0 };
      typeMap[qType].total += 1;

      if (qType === "MCQ") {
        const userIdx = sub.userAnswerIndex !== undefined ? Number(sub.userAnswerIndex) : -1;
        const isCorrect = userIdx === q.answer;
        if (isCorrect) {
          correct += 1;
          topicMap[q.topic].correct += 1;
          typeMap[qType].correct += 1;
        }
        return {
          questionId: q.id,
          type: "MCQ",
          topic: q.topic,
          difficulty: q.difficulty,
          question: q.question,
          options: q.options,
          userAnswerIndex: userIdx,
          correctAnswerIndex: q.answer,
          isCorrect,
          verdict: isCorrect ? "Accepted" : "Wrong Answer",
          explanation: q.explanation,
        };
      }

      if (qType === "written") {
        const evalRes = evaluateWrittenQuestion(q, sub.writtenAnswer);
        if (evalRes.isCorrect) {
          correct += 1;
          topicMap[q.topic].correct += 1;
          typeMap[qType].correct += 1;
        }
        return {
          questionId: q.id,
          type: "written",
          topic: q.topic,
          difficulty: q.difficulty,
          question: q.question,
          writtenAnswer: evalRes.writtenAnswer,
          scorePercent: evalRes.scorePercent,
          matchedConcepts: evalRes.matchedConcepts,
          missingConcepts: evalRes.missingConcepts,
          wordCount: evalRes.wordCount,
          minWords: evalRes.minWords,
          modelAnswer: q.modelAnswer,
          isCorrect: evalRes.isCorrect,
          verdict: evalRes.verdict,
          explanation: evalRes.isCorrect
            ? `Accepted (${evalRes.scorePercent}% concept coverage).`
            : `${evalRes.verdict} (${evalRes.scorePercent}% concept coverage).`,
        };
      }

      // coding question — execute against sample + hidden test cases
      const language = sub.language || "javascript";
      const code = typeof sub.code === "string" ? sub.code : "";
      const hasUserCode = Boolean(code.trim());
      const runRes = hasUserCode
        ? runCode({ language, code, problem: q, mode: "submit" })
        : {
            verdict: "Not Attempted",
            accepted: false,
            passedTests: 0,
            totalTests: (q.testCases || []).length,
            runtimeMs: 0,
            error: "No code submitted.",
            testResults: [],
          };

      if (runRes.accepted) {
        correct += 1;
        topicMap[q.topic].correct += 1;
        typeMap[qType].correct += 1;
      }

      return {
        questionId: q.id,
        type: "coding",
        topic: q.topic,
        difficulty: q.difficulty,
        question: q.question,
        language,
        verdict: runRes.verdict,
        passedTests: runRes.passedTests,
        totalTests: runRes.totalTests,
        runtimeMs: runRes.runtimeMs,
        error: runRes.error,
        isCorrect: runRes.accepted,
        explanation: runRes.accepted
          ? `Accepted! Passed all ${runRes.totalTests}/${runRes.totalTests} test cases in ${runRes.runtimeMs}ms.`
          : runRes.error
          ? `${runRes.verdict}: ${runRes.error}`
          : `${runRes.verdict} — passed ${runRes.passedTests}/${runRes.totalTests} test cases.`,
      };
    });

    const totalQuestions = scheduledTest.questions.length;
    const wrong = totalQuestions - correct;
    const score = correct;
    const accuracy = totalQuestions > 0 ? Math.round((correct / totalQuestions) * 100) : 0;
    const topicBreakdown = Object.values(topicMap);
    const typeBreakdown = Object.values(typeMap).filter((tb) => tb.total > 0);
    const level = accuracy >= 80 ? "advanced" : accuracy >= 50 ? "intermediate" : "beginner";

    const pastTests = (await fetchUserTestResults(userId)).filter(
      (r) => r.mockTestId && allowedMockIds.has(r.mockTestId)
    );

    const feedback = [];
    typeBreakdown.forEach((tb) => {
      const label = tb.type === "coding" ? "Coding" : tb.type === "written" ? "Written" : "MCQs";
      feedback.push(`${label}: ${tb.correct}/${tb.total} passed`);
    });
    topicBreakdown.forEach((t) => {
      const acc = Math.round((t.correct / t.total) * 100);
      if (acc >= 80) feedback.push(`Strong on ${t.topic} — ${acc}% accuracy`);
      else if (acc < 50) feedback.push(`Focus more on ${t.topic} — ${acc}% accuracy`);
    });

    if (pastTests.length > 0) {
      const diff = accuracy - pastTests[0].accuracy;
      if (diff > 0) feedback.push(`Personal improvement: +${diff}% vs. your last test!`);
      else if (diff < 0) feedback.push(`${diff}% vs. your last test. Review the explanations below.`);
      else feedback.push("Matched your previous test accuracy.");
    } else {
      feedback.push("First mixed mock test completed! Keep working through weekly sets.");
    }

    const patternDuration = scheduledTest.duration || companyPatterns[scheduledTest.company]?.duration || 90 * 60;
    const safeTimeTaken = Math.max(0, Math.min(Number(timeTaken) || 0, patternDuration * 2));
    const timeBonus = safeTimeTaken > 0 ? Math.min(patternDuration / safeTimeTaken, 1) : 1;
    const readinessScore = Math.min(Math.round(accuracy * 0.75 + timeBonus * 25), 100);

    const attemptId = `test_${Date.now()}_${scheduledTest.id}`;
    const testPayload = {
      user_id: userId,
      test_id: attemptId,
      mock_test_id: scheduledTest.id,
      week: scheduledTest.week,
      company: scheduledTest.company,
      title: scheduledTest.title,
      is_past_test: status === "past",
      score,
      total_questions: totalQuestions,
      accuracy,
      time_taken: safeTimeTaken,
      topic_breakdown: topicBreakdown,
      type_breakdown: typeBreakdown,
      level,
      feedback: feedback.join(" | "),
      readiness_score: readinessScore,
    };

    const { data: insertedTest, error: insertErr } = await writeWithSchemaFallback(
      (payload) => supabaseAdmin.from("test_results").insert(payload).select().single(),
      testPayload,
      ["user_id", "test_id", "score", "total_questions", "accuracy"],
      "test_results"
    );

    if (insertErr || !insertedTest) {
      console.error("Supabase test_results insert error:", insertErr?.message);
      return res.status(500).json({
        message: "Failed to save mock test result to database",
        error: insertErr?.message,
      });
    }

    const testResult = mapTestResultRow(insertedTest);

    try {
      await recordStudyActivity(userId, {
        type: "mock_test",
        description: formatMockTestDescription(
          `Week ${scheduledTest.week} ${scheduledTest.company}`,
          score,
          totalQuestions,
          accuracy
        ),
        status: "completed",
        topic: scheduledTest.company,
        sourceId: testResult.testId,
        timestamp: testResult.createdAt,
      });
    } catch (logErr) {
      console.error("Activity log error (mock test):", logErr.message);
    }

    res.status(201).json({
      message: "Test submitted successfully",
      result: {
        testId: attemptId,
        mockTestId: scheduledTest.id,
        track: scheduledTest.track,
        week: scheduledTest.week,
        company: scheduledTest.company,
        title: scheduledTest.title,
        isPastTest: status === "past",
        score,
        totalQuestions,
        correct,
        wrong,
        accuracy,
        level,
        readinessScore,
        timeTaken: safeTimeTaken,
        topicBreakdown,
        typeBreakdown,
        feedback,
        review,
      },
      improvement: pastTests.length > 0 ? accuracy - pastTests[0].accuracy : null,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── GET ALL PERSONAL TEST RESULTS FOR USER'S ROLE ONLY ───
exports.getMyTests = async (req, res) => {
  try {
    const userId = req.userId;
    const track = await getAuthorizedTrack(userId);
    const allowedMockIds = new Set(getMockScheduleForTrack(track.id).map((t) => t.id));

    const allTests = await fetchUserTestResults(userId);
    const tests = allTests.filter((r) => r.mockTestId && allowedMockIds.has(r.mockTestId));

    if (tests.length === 0) {
      return res.status(200).json({
        track: track.id,
        totalTests: 0,
        latestAccuracy: 0,
        trend: "stable",
        trendValue: 0,
        tests: [],
      });
    }

    const latestAccuracy = tests[0].accuracy;
    const oldestAccuracy = tests[tests.length - 1].accuracy;
    const trend = latestAccuracy - oldestAccuracy;

    res.status(200).json({
      track: track.id,
      totalTests: tests.length,
      latestAccuracy,
      trend: trend > 0 ? "improving" : trend < 0 ? "declining" : "stable",
      trendValue: trend,
      tests,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

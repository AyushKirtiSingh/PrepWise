const { supabaseAdmin } = require("../config/supabase");
const { getProfileById } = require("../config/profile");
const { awardXP } = require("./xpController");
const { recordStudyActivity, formatQuestionDescription } = require("./consistencyController");
const {
  allPracticeQuestions,
  getTrackConfig,
} = require("../config/practiceCurriculum");
const { runCode } = require("../utils/codeRunner");
const { writeWithSchemaFallback } = require("../utils/supabaseCompat");

const questionById = new Map(allPracticeQuestions.map((q) => [q.id, q]));

// Always derive the authorized track strictly from the user's profile in DB.
// Never trust client-supplied ?track= parameters.
const getAuthorizedTrack = async (userId) => {
  const profile = await getProfileById(userId);
  return getTrackConfig(profile?.targetRole);
};

const formatSafeQuestion = (q, statusInfo = null) => {
  const base = {
    id: q.id,
    track: q.track,
    topic: q.topic,
    type: q.type,
    difficulty: q.difficulty,
    source: q.source || "PrepWise Core",
    sourceUrl: q.sourceUrl || null,
    question: q.question,
    description: q.description || null,
    status: statusInfo?.status || "unsolved",
    solved: Boolean(statusInfo?.solved),
    attempts: statusInfo?.attempts || 0,
    lastVerdict: statusInfo?.lastVerdict || null,
    lastLanguage: statusInfo?.lastLanguage || null,
    lastCode: statusInfo?.lastCode || null,
  };

  if (q.type === "MCQ") {
    base.options = q.options;
  } else if (q.type === "written") {
    base.minWords = q.minWords || 10;
    base.conceptLabels = (q.conceptGroups || []).map((g) => g.label);
  } else if (q.type === "coding") {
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

const isRecordSolved = (r) =>
  Boolean(r?.isCorrect || r?.status === "solved" || r?.verdict === "Accepted");

const calcProgressPercent = (solved, total) => {
  if (!total || solved <= 0) return 0;
  if (solved >= total) return 100;
  const raw = (solved / total) * 100;
  return raw < 10 ? Number(raw.toFixed(1)) : Math.round(raw);
};

const buildPracticeStats = (track, progressMap, records) => {
  const totalAttempts = records.length;
  const correctAttempts = records.filter(isRecordSolved).length;
  const accuracy = totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 100) : 0;
  const uniqueSolved = track.questions.filter((q) => progressMap.get(q.id)?.solved).length;
  const totalCurriculum = track.questions.length;

  return {
    track: track.id,
    total: totalAttempts,
    uniqueSolved,
    totalCurriculum,
    remainingUnsolved: totalCurriculum - uniqueSolved,
    correct: correctAttempts,
    wrong: totalAttempts - correctAttempts,
    accuracy,
  };
};

const buildTopicAnalysis = (records) => {
  if (records.length === 0) return [];
  const topicMap = {};
  records.forEach((r) => {
    if (!topicMap[r.topic]) topicMap[r.topic] = { total: 0, correct: 0 };
    topicMap[r.topic].total += 1;
    if (isRecordSolved(r)) topicMap[r.topic].correct += 1;
  });

  return Object.keys(topicMap)
    .map((topic) => {
      const { total, correct } = topicMap[topic];
      const accuracy = Math.round((correct / total) * 100);
      return {
        topic,
        total,
        correct,
        wrong: total - correct,
        accuracy,
        status: accuracy >= 80 ? "strong" : accuracy >= 50 ? "average" : "weak",
      };
    })
    .sort((a, b) => b.accuracy - a.accuracy);
};

const buildCurriculumPayload = (track, progressMap) => {
  let totalQuestions = 0;
  let totalSolved = 0;
  let totalAttempted = 0;
  const typeCounts = { MCQ: 0, written: 0, coding: 0 };

  const sections = track.sections.map((sec) => {
    const secQuestions = track.questions
      .filter((q) => q.topic === sec.id)
      .map((q) => {
        const p = progressMap.get(q.id);
        typeCounts[q.type] = (typeCounts[q.type] || 0) + 1;
        if (p && !p.solved && p.attempts > 0) totalAttempted += 1;
        return {
          id: q.id,
          track: q.track,
          topic: q.topic,
          type: q.type,
          difficulty: q.difficulty,
          source: q.source || "PrepWise Core",
          question: q.question,
          status: p?.status || "unsolved",
          solved: Boolean(p?.solved),
          attempts: p?.attempts || 0,
          lastVerdict: p?.lastVerdict || null,
        };
      });

    const secSolved = secQuestions.filter((q) => q.solved).length;
    totalQuestions += secQuestions.length;
    totalSolved += secSolved;

    return {
      id: sec.id,
      name: sec.name,
      shortName: sec.shortName,
      accent: sec.accent,
      total: secQuestions.length,
      solved: secSolved,
      remaining: secQuestions.length - secSolved,
      completed: secQuestions.length > 0 && secSolved === secQuestions.length,
      questions: secQuestions,
    };
  });

  return {
    activeTrack: {
      id: track.id,
      label: track.label,
      shortLabel: track.shortLabel,
      description: track.description,
      accent: track.accent,
    },
    summary: {
      totalQuestions,
      totalSolved,
      totalAttempted,
      totalUnsolved: totalQuestions - totalSolved,
      progressPercent: calcProgressPercent(totalSolved, totalQuestions),
      typeCounts,
    },
    sections,
  };
};

const mapPracticeRow = (r) => ({
  _id: r.id,
  id: r.id,
  userId: r.user_id,
  questionId: r.question_id,
  track: r.track || null,
  topic: r.topic,
  type: r.type,
  isCorrect: Boolean(r.is_correct),
  status: r.status || (r.is_correct ? "solved" : "attempted"),
  verdict: r.verdict || null,
  language: r.language || null,
  code: r.code || null,
  passedTests: r.passed_tests ?? null,
  totalTests: r.total_tests ?? null,
  scorePercent: r.score_percent ?? null,
  timeTaken: r.time_taken || 0,
  userAnswer: r.user_answer || "",
  correctAnswer: r.correct_answer || "",
  difficulty: r.difficulty || null,
  createdAt: r.created_at,
});

const getUserProgressMap = async (userId, allowedIds = null) => {
  const { data, error } = await supabaseAdmin
    .from("practice_records")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Supabase getUserProgressMap error:", error.message);
    throw new Error(`Failed to fetch practice records: ${error.message}`);
  }

  const records = (data || []).map(mapPracticeRow);
  const filteredRecords = allowedIds
    ? records.filter((r) => allowedIds.has(r.questionId))
    : records;

  const map = new Map();

  for (const r of filteredRecords) {
    const recordSolved = isRecordSolved(r);
    if (!map.has(r.questionId)) {
      map.set(r.questionId, {
        solved: false,
        attempts: 0,
        lastVerdict: r.verdict || (recordSolved ? "Accepted" : "Wrong Answer"),
        lastLanguage: r.language || null,
        lastCode: r.code || null,
        status: "unsolved",
      });
    }
    const entry = map.get(r.questionId);
    entry.attempts += 1;
    if (recordSolved) {
      entry.solved = true;
      entry.lastVerdict = "Accepted";
    }
    if (!entry.lastCode && r.code) {
      entry.lastCode = r.code;
      entry.lastLanguage = r.language || entry.lastLanguage;
    }
  }

  for (const entry of map.values()) {
    entry.status = entry.solved ? "solved" : entry.attempts > 0 ? "attempted" : "unsolved";
  }

  return { progressMap: map, records: filteredRecords };
};

const findNextUnsolvedId = (currentQuestionId, progressMap, trackQuestions, filter = {}) => {
  const { topic, type, difficulty } = filter;

  const matches = (q) => {
    if (topic && topic !== "all" && q.topic.toLowerCase() !== topic.toLowerCase()) return false;
    if (type && type !== "all" && q.type.toLowerCase() !== type.toLowerCase()) return false;
    if (difficulty && difficulty !== "all" && q.difficulty !== difficulty) return false;
    return true;
  };

  const isUnsolved = (q) => !progressMap.get(q.id)?.solved && q.id !== currentQuestionId;
  const current = currentQuestionId ? questionById.get(currentQuestionId) : null;

  if (current) {
    const sameTopic = trackQuestions.filter((q) => q.topic === current.topic);
    const curIdx = sameTopic.findIndex((q) => q.id === current.id);
    const orderedTopic = [...sameTopic.slice(curIdx + 1), ...sameTopic.slice(0, Math.max(0, curIdx))];
    const nextInTopic = orderedTopic.find(isUnsolved);
    if (nextInTopic) return nextInTopic.id;
  }

  const nextFiltered = trackQuestions.find((q) => matches(q) && isUnsolved(q));
  if (nextFiltered) return nextFiltered.id;

  const nextAny = trackQuestions.find(isUnsolved);
  return nextAny ? nextAny.id : null;
};

const evaluateWrittenAnswer = (question, userText) => {
  const trimmed = (userText || "").trim();
  const words = trimmed.split(/\s+/).filter(Boolean);
  const lower = trimmed.toLowerCase();
  const groups = question.conceptGroups || [];

  const matchedConcepts = [];
  const missingConcepts = [];

  for (const g of groups) {
    const found = (g.terms || []).some((term) => lower.includes(term.toLowerCase()));
    if (found) matchedConcepts.push(g.label);
    else missingConcepts.push(g.label);
  }

  const totalGroups = groups.length || 1;
  const conceptScore = Math.round((matchedConcepts.length / totalGroups) * 100);
  const minWords = question.minWords || 10;
  const hasMinWords = words.length >= minWords;
  const isCorrect = hasMinWords && conceptScore >= 60;

  let verdict = "Accepted";
  if (!hasMinWords) verdict = "Too Short";
  else if (!isCorrect) verdict = "Needs Improvement";

  const explanation = isCorrect
    ? `Accepted (${conceptScore}% concept coverage)! Great explanation.`
    : !hasMinWords
    ? `Please write at least ${minWords} words covering the key concepts (currently ${words.length}).`
    : `Needs Improvement (${conceptScore}% coverage). Review the missing concepts and compare with the model answer.`;

  return {
    isCorrect,
    verdict,
    scorePercent: conceptScore,
    matchedConcepts,
    missingConcepts,
    wordCount: words.length,
    minWords,
    explanation,
  };
};

// ─── GET AUTHORIZED ROLE'S TOPIC-WISE CURRICULUM ──────
exports.getCurriculum = async (req, res) => {
  try {
    const userId = req.userId;
    const track = await getAuthorizedTrack(userId);
    const allowedIds = new Set(track.questions.map((q) => q.id));
    const { progressMap } = await getUserProgressMap(userId, allowedIds);

    const payload = buildCurriculumPayload(track, progressMap);
    const nextUnsolvedId = findNextUnsolvedId(null, progressMap, track.questions);

    res.status(200).json({
      ...payload,
      nextUnsolvedId,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── GET SINGLE QUESTION DETAIL (ROLE-ENFORCED) ───────
exports.getQuestionById = async (req, res) => {
  try {
    const { questionId } = req.params;
    const question = questionById.get(questionId);
    if (!question) return res.status(404).json({ message: "Question not found" });

    const track = await getAuthorizedTrack(req.userId);
    if (question.track !== track.id) {
      return res.status(403).json({
        message: `Access denied: this question belongs to a different role track. Your account is set to ${track.label}.`,
      });
    }

    const allowedIds = new Set(track.questions.map((q) => q.id));
    const { progressMap } = await getUserProgressMap(req.userId, allowedIds);
    const statusInfo = progressMap.get(questionId) || null;
    const nextUnsolvedId = findNextUnsolvedId(questionId, progressMap, track.questions);

    res.status(200).json({
      question: formatSafeQuestion(question, statusInfo),
      nextUnsolvedId,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── START PRACTICE: UNSOLVED QUESTIONS FOR USER'S ROLE ONLY ───
exports.getQuestions = async (req, res) => {
  try {
    const userId = req.userId;
    const { topic, type, difficulty, includeSolved } = req.query;
    const track = await getAuthorizedTrack(userId);
    const allowedIds = new Set(track.questions.map((q) => q.id));
    const { progressMap } = await getUserProgressMap(userId, allowedIds);

    let pool = [...track.questions];
    if (topic && topic !== "all") {
      pool = pool.filter((q) => q.topic.toLowerCase() === topic.toLowerCase());
    }
    if (type && type !== "all") {
      pool = pool.filter((q) => q.type.toLowerCase() === type.toLowerCase());
    }
    if (difficulty && difficulty !== "all") {
      pool = pool.filter((q) => q.difficulty === difficulty);
    }

    const totalMatching = pool.length;
    const unsolvedPool = pool.filter((q) => !progressMap.get(q.id)?.solved);
    const remainingUnsolved = unsolvedPool.length;
    const shouldIncludeSolved = includeSolved === "true";

    const selectedPool = shouldIncludeSolved ? pool : unsolvedPool;
    const safe = selectedPool.map((q) => formatSafeQuestion(q, progressMap.get(q.id)));

    res.status(200).json({
      track: track.id,
      questions: safe,
      total: safe.length,
      totalMatching,
      remainingUnsolved,
      allSolved: totalMatching > 0 && remainingUnsolved === 0,
      nextUnsolvedId: findNextUnsolvedId(null, progressMap, track.questions, { topic, type, difficulty }),
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── RUN CODING SOLUTION ON SAMPLE TESTS (ROLE-ENFORCED) ───
exports.runSampleCode = async (req, res) => {
  try {
    const { questionId, language = "javascript", code } = req.body;
    const question = questionById.get(questionId);
    if (!question || question.type !== "coding") {
      return res.status(404).json({ message: "Coding problem not found" });
    }

    const track = await getAuthorizedTrack(req.userId);
    if (question.track !== track.id) {
      return res.status(403).json({
        message: `Access denied: this coding problem belongs to a different role track. Your account is set to ${track.label}.`,
      });
    }

    const result = runCode({ language, code, problem: question, mode: "sample" });
    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ message: "Runner error", error: error.message });
  }
};

// ─── SUBMIT ANSWER (ROLE-ENFORCED) ────────────────────
exports.submitAnswer = async (req, res) => {
  try {
    const userId = req.userId;
    const {
      questionId,
      userAnswerIndex,
      writtenAnswer,
      language = "javascript",
      code,
      timeTaken,
    } = req.body;

    const question = questionById.get(questionId);
    if (!question) return res.status(404).json({ message: "Question not found" });

    const track = await getAuthorizedTrack(userId);
    if (question.track !== track.id) {
      return res.status(403).json({
        message: `Access denied: this question belongs to a different role track. Your account is set to ${track.label}.`,
      });
    }

    const { data: existingQuestionRows, error: solvedErr } = await supabaseAdmin
      .from("practice_records")
      .select("*")
      .eq("user_id", userId)
      .eq("question_id", questionId);

    if (solvedErr) {
      console.error("Supabase alreadySolved check error:", solvedErr.message);
      throw new Error(`Failed to check practice status: ${solvedErr.message}`);
    }
    const alreadySolved = (existingQuestionRows || []).some((row) =>
      isRecordSolved(mapPracticeRow(row))
    );

    let isCorrect = false;
    let verdict = "Wrong Answer";
    let explanation = "";
    let userAnswerText = "";
    let correctAnswerText = "";
    let extraResponse = {};

    if (question.type === "MCQ") {
      const idx = Number(userAnswerIndex);
      isCorrect = idx === question.answer;
      verdict = isCorrect ? "Accepted" : "Wrong Answer";
      userAnswerText = question.options[idx] ?? "";
      correctAnswerText = question.options[question.answer];
      explanation = isCorrect
        ? `Accepted! ${question.hint || "Well done."}`
        : `Wrong Answer. Correct option: ${correctAnswerText}. ${question.hint || ""}`;
    } else if (question.type === "written") {
      const evalResult = evaluateWrittenAnswer(question, writtenAnswer);
      isCorrect = evalResult.isCorrect;
      verdict = evalResult.verdict;
      userAnswerText = (writtenAnswer || "").trim().slice(0, 2000);
      correctAnswerText = question.modelAnswer;
      explanation = evalResult.explanation;
      extraResponse = {
        scorePercent: evalResult.scorePercent,
        matchedConcepts: evalResult.matchedConcepts,
        missingConcepts: evalResult.missingConcepts,
        wordCount: evalResult.wordCount,
        minWords: evalResult.minWords,
        modelAnswer: question.modelAnswer,
      };
    } else if (question.type === "coding") {
      const runResult = runCode({ language, code, problem: question, mode: "submit" });
      isCorrect = Boolean(runResult.accepted);
      verdict = runResult.verdict || "Runtime Error";
      userAnswerText = (code || "").slice(0, 5000);
      correctAnswerText = `${runResult.passedTests || 0}/${runResult.totalTests || 0} test cases passed`;
      explanation = isCorrect
        ? `Accepted! Passed all ${runResult.totalTests}/${runResult.totalTests} test cases in ${runResult.runtimeMs}ms.`
        : runResult.error
        ? `${verdict}: ${runResult.error}`
        : `Wrong Answer — passed ${runResult.passedTests || 0}/${runResult.totalTests || 0} test cases.`;
      extraResponse = {
        verdict,
        accepted: isCorrect,
        passedTests: runResult.passedTests || 0,
        totalTests: runResult.totalTests || 0,
        runtimeMs: runResult.runtimeMs || 0,
        error: runResult.error || null,
        testResults: runResult.testResults || [],
        language,
      };
    }

    const practicePayload = {
      user_id: userId,
      question_id: question.id,
      track: track.id,
      topic: question.topic,
      type: question.type,
      is_correct: isCorrect,
      status: isCorrect ? "solved" : "attempted",
      verdict,
      language: question.type === "coding" ? language : null,
      code: question.type === "coding" ? (code || "").slice(0, 8000) : null,
      passed_tests: extraResponse.passedTests ?? null,
      total_tests: extraResponse.totalTests ?? null,
      score_percent: extraResponse.scorePercent ?? null,
      time_taken: Number(timeTaken) || 0,
      user_answer: userAnswerText,
      correct_answer: correctAnswerText,
      difficulty: question.difficulty,
    };

    const { data: insertedRecord, error: insertErr } = await writeWithSchemaFallback(
      (payload) => supabaseAdmin.from("practice_records").insert(payload).select().single(),
      practicePayload,
      ["user_id", "question_id", "topic", "type", "is_correct"],
      "practice_records"
    );

    if (insertErr || !insertedRecord) {
      console.error("Supabase practice_records insert error:", insertErr?.message);
      return res.status(500).json({
        message: "Failed to save practice submission to database",
        error: insertErr?.message,
      });
    }

    const record = mapPracticeRow(insertedRecord);

    if (isCorrect) {
      try {
        await recordStudyActivity(userId, {
          type: "question",
          description: formatQuestionDescription(
            question.id,
            question.topic,
            true,
            question.difficulty
          ),
          status: "correct",
          topic: question.topic,
          sourceId: record.id,
          timestamp: record.createdAt,
        });
      } catch (logErr) {
        console.error("Activity log error (practice):", logErr.message);
      }
    }

    let xpResult = null;
    if (!alreadySolved) {
      const { count: totalRecords } = await supabaseAdmin
        .from("practice_records")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId);
      const { count: correctRecords } = await supabaseAdmin
        .from("practice_records")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("is_correct", true);

      const safeTotal = totalRecords || 0;
      const safeCorrect = correctRecords || 0;
      const practiceAccuracy = safeTotal > 0 ? Math.round((safeCorrect / safeTotal) * 100) : 0;

      const xpAction = isCorrect ? "PRACTICE_CORRECT" : "PRACTICE_WRONG";
      xpResult = await awardXP(userId, xpAction, {
        description: `${isCorrect ? "Solved" : "Attempted"} ${question.topic} ${question.type}: ${question.question.slice(0, 40)}`,
        totalSolved: safeCorrect,
        practiceAccuracy,
      });

      if (safeTotal === 1) {
        await awardXP(userId, "FIRST_PRACTICE", { description: "First practice question attempted" });
      }
    }

    const allowedIds = new Set(track.questions.map((q) => q.id));
    const { progressMap, records } = await getUserProgressMap(userId, allowedIds);
    const nextUnsolvedId = findNextUnsolvedId(question.id, progressMap, track.questions);
    const isQuestionSolved = isCorrect || Boolean(alreadySolved);
    const curriculumSnapshot = buildCurriculumPayload(track, progressMap);
    const practiceStats = buildPracticeStats(track, progressMap, records);
    const topicAnalysis = buildTopicAnalysis(records);
    const updatedSection = curriculumSnapshot.sections.find((s) => s.id === question.topic) || null;
    const updatedQuestionState = progressMap.get(question.id) || null;

    res.status(200).json({
      questionId: question.id,
      type: question.type,
      isCorrect,
      verdict,
      status: isQuestionSolved ? "solved" : "attempted",
      solved: isQuestionSolved,
      newlySolved: isCorrect && !alreadySolved,
      correctAnswer: correctAnswerText,
      hint: question.hint || null,
      explanation,
      nextUnsolvedId,
      xp: xpResult,
      summary: curriculumSnapshot.summary,
      practiceStats,
      topicAnalysis,
      sectionProgress: updatedSection
        ? {
            id: updatedSection.id,
            solved: updatedSection.solved,
            total: updatedSection.total,
            remaining: updatedSection.remaining,
            completed: updatedSection.completed,
          }
        : null,
      questionStatus: updatedQuestionState
        ? {
            status: updatedQuestionState.status,
            solved: updatedQuestionState.solved,
            attempts: updatedQuestionState.attempts,
            lastVerdict: updatedQuestionState.lastVerdict,
          }
        : null,
      ...extraResponse,
    });
  } catch (error) {
    console.error("submitAnswer error:", error);
    res.status(500).json({ message: error.message || "Server error", error: error.message });
  }
};

// ─── GET USER PRACTICE STATS (USER'S ROLE ONLY) ───────
exports.getMyPractice = async (req, res) => {
  try {
    const userId = req.userId;
    const track = await getAuthorizedTrack(userId);
    const allowedIds = new Set(track.questions.map((q) => q.id));
    const { progressMap, records } = await getUserProgressMap(userId, allowedIds);
    const stats = buildPracticeStats(track, progressMap, records);

    res.status(200).json({
      ...stats,
      records: records.map((r) => ({
        ...r,
        status: r.status || (isRecordSolved(r) ? "solved" : "attempted"),
        title: questionById.get(r.questionId)?.question || r.questionId,
      })),
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── TOPIC ANALYSIS (USER'S ROLE ONLY) ────────────────
exports.getTopicAnalysis = async (req, res) => {
  try {
    const userId = req.userId;
    const track = await getAuthorizedTrack(userId);
    const allowedIds = new Set(track.questions.map((q) => q.id));
    const { records } = await getUserProgressMap(userId, allowedIds);
    if (records.length === 0) return res.status(200).json({ topicAnalysis: [] });

    const topicAnalysis = buildTopicAnalysis(records);

    res.status(200).json({
      topicAnalysis,
      strongTopics: topicAnalysis.filter((t) => t.status === "strong").map((t) => t.topic),
      weakTopics: topicAnalysis.filter((t) => t.status === "weak").map((t) => t.topic),
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

exports.isRecordSolved = isRecordSolved;
exports.calcProgressPercent = calcProgressPercent;
exports.getUserProgressMap = getUserProgressMap;
exports.findNextUnsolvedId = findNextUnsolvedId;
exports.buildTopicAnalysis = buildTopicAnalysis;
exports.buildPracticeStats = buildPracticeStats;

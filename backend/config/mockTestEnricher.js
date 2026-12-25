// Upgrades every scheduled mock test (SWE & Data Analyst) to a realistic 90-minute,
// 15-question mixed assessment:
//   - 10 MCQs (8 original test-specific + 2 unique track MCQs)
//   - 2 Written-answer questions (with concept-group grading & model answers)
//   - 3 Executable Coding problems (JS / Python 3 / C++17 via utils/codeRunner.js)

const { sweQuestions } = require("./banks/sweBank");
const { dataAnalystQuestions } = require("./banks/dataAnalystBank");
const { SWE_CODING_PROBLEMS, DA_CODING_PROBLEMS } = require("./banks/codingProblems");

const MOCK_TEST_DURATION_SECONDS = 90 * 60; // 1.5 hours (90 minutes)

const sweMcqPool = sweQuestions.filter((q) => q.type === "MCQ");
const daMcqPool = dataAnalystQuestions.filter((q) => q.type === "MCQ");

const sweWrittenPool = sweQuestions.filter((q) => q.type === "written");
const daWrittenPool = dataAnalystQuestions.filter((q) => q.type === "written");

// Pick `count` distinct items from `pool` starting at a deterministic offset, skipping excluded texts
const pickDistinct = (pool, count, startIdx, excludeNormSet) => {
  const picked = [];
  const n = pool.length;
  for (let step = 0; step < n && picked.length < count; step++) {
    const candidate = pool[(startIdx + step) % n];
    const norm = candidate.question.trim().toLowerCase();
    if (excludeNormSet.has(norm)) continue;
    excludeNormSet.add(norm);
    picked.push(candidate);
  }
  return picked;
};

const enrichMockTest = (baseTest, testIndex) => {
  const isDA = baseTest.track === "Data Analyst";
  const mcqPool = isDA ? daMcqPool : sweMcqPool;
  const writtenPool = isDA ? daWrittenPool : sweWrittenPool;
  const codingPool = isDA ? DA_CODING_PROBLEMS : SWE_CODING_PROBLEMS;

  const usedTexts = new Set(
    baseTest.questions.map((q) => q.question.trim().toLowerCase())
  );

  // 1. Original 8 MCQs + 2 additional unique MCQs = 10 MCQs
  const extraMcqs = pickDistinct(mcqPool, 2, testIndex * 11, usedTexts).map((q) => ({
    topic: q.topic,
    type: "MCQ",
    difficulty: q.difficulty,
    question: q.question,
    options: q.options,
    answer: q.answer,
    explanation: q.hint || `Correct answer: ${q.options[q.answer]}`,
  }));

  // 2. 2 distinct written-answer questions
  const writtenItems = pickDistinct(writtenPool, 2, testIndex * 3, usedTexts).map((q) => ({
    topic: q.topic,
    type: "written",
    difficulty: q.difficulty,
    question: q.question,
    description: q.description || "Write a concise technical explanation covering the core concepts.",
    minWords: q.minWords || 10,
    conceptGroups: q.conceptGroups || [],
    modelAnswer: q.modelAnswer,
    explanation: q.modelAnswer,
  }));

  // 3. 3 distinct executable coding problems (rotate evenly across the verified pool)
  const codingItems = [];
  const usedCodingIds = new Set();
  for (let i = 0; codingItems.length < 3 && i < codingPool.length; i++) {
    const prob = codingPool[(testIndex * 3 + i) % codingPool.length];
    if (usedCodingIds.has(prob.id)) continue;
    usedCodingIds.add(prob.id);
    codingItems.push({
      topic: prob.topic,
      type: "coding",
      difficulty: prob.difficulty,
      source: prob.source || "PrepWise Coding",
      sourceUrl: prob.sourceUrl || null,
      question: prob.question,
      description: prob.description,
      examples: prob.examples || [],
      constraints: prob.constraints || [],
      functionName: prob.functionName,
      starterCode: prob.starterCode,
      cppHarness: prob.cppHarness,
      testCases: prob.testCases,
      explanation: prob.hint || `Implemented via ${prob.functionName}.`,
    });
  }

  const combined = [
    ...baseTest.questions.map((q) => ({ ...q, type: q.type || "MCQ" })),
    ...extraMcqs,
    ...writtenItems,
    ...codingItems,
  ].map((q, idx) => ({
    ...q,
    id: `${baseTest.id}_q${idx + 1}`,
  }));

  return {
    ...baseTest,
    duration: MOCK_TEST_DURATION_SECONDS,
    totalQuestions: combined.length,
    breakdown: {
      MCQ: baseTest.questions.length + extraMcqs.length,
      written: writtenItems.length,
      coding: codingItems.length,
    },
    questions: combined,
  };
};

module.exports = {
  MOCK_TEST_DURATION_SECONDS,
  enrichMockTest,
};


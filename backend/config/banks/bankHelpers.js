// Helper utilities to build clean, unique MCQ and written-answer question entries
// with deterministic option ordering (no answer-index bias).

const rotateOptions = (options, correctIndex, seed) => {
  const shift = seed % options.length;
  const rotated = [];
  for (let i = 0; i < options.length; i++) {
    rotated.push(options[(i + shift) % options.length]);
  }
  const newAnswer = (correctIndex - shift + options.length) % options.length;
  return { options: rotated, answer: newAnswer };
};

const makeMcqs = (track, topic, prefix, rows, defaultSource = "PrepWise Core") =>
  rows.map((row, idx) => {
    const [question, options, answer, difficulty = "medium", hint = "Review the core concept and contrast the trade-offs.", source = defaultSource, customId] = row;
    const rotated = options.length === 4 ? rotateOptions(options, answer, idx) : { options, answer };
    return {
      id: customId || `${prefix}_${idx + 1}`,
      track,
      topic,
      type: "MCQ",
      difficulty,
      source,
      question,
      options: rotated.options,
      answer: rotated.answer,
      hint,
    };
  });

const makeWritten = (track, topic, prefix, rows, defaultSource = "Interview Core") =>
  rows.map((row, idx) => {
    const [question, description, conceptGroups, modelAnswer, difficulty = "medium", source = defaultSource, customId] = row;
    return {
      id: customId || `${prefix}_w_${idx + 1}`,
      track,
      topic,
      type: "written",
      difficulty,
      source,
      question,
      description,
      minWords: 10,
      conceptGroups,
      modelAnswer,
      hint: "Cover the core mechanism, trade-off, and at least one practical example.",
    };
  });

// Concept-based MCQ generator from verified (term, definition, domain-specific tip) tuples.
// Produces distinct definition, scenario, and contrast MCQs without repeating question texts.
const makeConceptMcqSet = (track, topic, prefix, concepts, difficultyCycle = ["easy", "medium", "hard"]) => {
  const items = [];
  const total = concepts.length;
  for (let i = 0; i < total; i++) {
    const [term, def, scenario] = concepts[i];
    const d1 = concepts[(i + 1) % total][1];
    const d2 = concepts[(i + 3) % total][1];
    const d3 = concepts[(i + 5) % total][1];
    const t1 = concepts[(i + 1) % total][0];
    const t2 = concepts[(i + 4) % total][0];
    const t3 = concepts[(i + 7) % total][0];
    const diff = difficultyCycle[i % difficultyCycle.length];

    // Variant 1: Definition recall
    const r1 = rotateOptions([def, d1, d2, d3], 0, i);
    items.push({
      id: `${prefix}_c_${i + 1}_def`,
      track,
      topic,
      type: "MCQ",
      difficulty: diff,
      source: "PrepWise Bank",
      question: `In ${topic}, what best describes ${term}?`,
      options: r1.options,
      answer: r1.answer,
      hint: `Key distinction: ${def}`,
    });

    // Variant 2: Scenario / reverse lookup
    const r2 = rotateOptions([term, t1, t2, t3], 0, i + 2);
    items.push({
      id: `${prefix}_c_${i + 1}_app`,
      track,
      topic,
      type: "MCQ",
      difficulty: diff === "easy" ? "medium" : diff,
      source: "PrepWise Applied",
      question: `${scenario} Which concept applies directly?`,
      options: r2.options,
      answer: r2.answer,
      hint: `${term}: ${def}`,
    });
  }
  return items;
};

module.exports = {
  makeMcqs,
  makeWritten,
  makeConceptMcqSet,
};


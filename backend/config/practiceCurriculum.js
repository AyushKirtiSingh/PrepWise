// Unified track-based & topic-wise practice question bank (NO day-wise distribution).
// Supports both Software Engineer ("SWE") and Data Analyst ("Data Analyst") tracks,
// each with ~400 unique questions spanning MCQs, written-answer prompts, and executable coding problems.

const { SWE_SECTIONS, sweQuestions } = require("./banks/sweBank");
const { DA_SECTIONS, dataAnalystQuestions } = require("./banks/dataAnalystBank");

const TRACKS = {
  SWE: {
    id: "SWE",
    label: "Software Engineer",
    shortLabel: "SWE",
    description: "DSA, DBMS, Operating Systems, System Design, Computer Networks & OOP",
    accent: "#00ffc8",
    sections: SWE_SECTIONS,
    questions: sweQuestions,
  },
  "Data Analyst": {
    id: "Data Analyst",
    label: "Data Analyst",
    shortLabel: "Data Analyst",
    description: "SQL, Python & Pandas, Statistics & Probability, Excel & BI, Visualization & Product Analytics",
    accent: "#a78bfa",
    sections: DA_SECTIONS,
    questions: dataAnalystQuestions,
  },
};

const normalizeTrackId = (raw) => {
  if (!raw) return "SWE";
  const lower = String(raw).trim().toLowerCase();
  if (lower.includes("data") || lower.includes("analyst")) return "Data Analyst";
  return "SWE";
};

const getTrackConfig = (rawTrack) => TRACKS[normalizeTrackId(rawTrack)];

const allPracticeQuestions = [...sweQuestions, ...dataAnalystQuestions];
const practiceCurriculum = allPracticeQuestions;
const SECTIONS = [...SWE_SECTIONS, ...DA_SECTIONS];

module.exports = {
  TRACKS,
  SECTIONS,
  practiceCurriculum,
  allPracticeQuestions,
  normalizeTrackId,
  getTrackConfig,
};

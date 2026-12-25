const express = require("express");
const router = express.Router();
const {
  getCurriculum,
  getQuestionById,
  getQuestions,
  runSampleCode,
  submitAnswer,
  getMyPractice,
  getTopicAnalysis,
} = require("../controllers/practiceController");
const protect = require("../middleware/authMiddleware");

router.use((req, res, next) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.set("Pragma", "no-cache");
  res.set("Expires", "0");
  next();
});

router.get("/curriculum", protect, getCurriculum);
router.get("/question/:questionId", protect, getQuestionById);
router.get("/questions", protect, getQuestions);
router.post("/run", protect, runSampleCode);
router.post("/submit", protect, submitAnswer);
router.get("/", protect, getMyPractice);
router.get("/topics", protect, getTopicAnalysis);

module.exports = router;

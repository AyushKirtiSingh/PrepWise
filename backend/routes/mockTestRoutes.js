const express = require("express");
const router = express.Router();
const {
  getSchedule,
  getScheduledTest,
  runSampleCode,
  submitTest,
  getMyTests,
} = require("../controllers/mockTestController");
const protect = require("../middleware/authMiddleware");

router.get("/schedule", protect, getSchedule);
router.get("/schedule/:testId", protect, getScheduledTest);
router.post("/run", protect, runSampleCode);
router.post("/submit", protect, submitTest);
router.get("/", protect, getMyTests);

module.exports = router;

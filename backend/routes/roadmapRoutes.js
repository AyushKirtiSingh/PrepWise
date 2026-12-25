const express = require("express");
const router = express.Router();
const {
  generateRoadmap,
  getRoadmap,
  updateTopicStatus,
} = require("../controllers/roadmapController");
const protect = require("../middleware/authMiddleware");

router.post("/generate", protect, generateRoadmap);
router.get("/", protect, getRoadmap);
router.patch("/topic/:topicId/status", protect, updateTopicStatus);

module.exports = router;

const express = require("express");
const router = express.Router();
const { connectLeetCode, getLeetCodeStats, disconnectLeetCode } = require("../controllers/leetcodeController");
const protect = require("../middleware/authMiddleware");

router.post("/connect", protect, connectLeetCode);
router.get("/stats", protect, getLeetCodeStats);
router.delete("/disconnect", protect, disconnectLeetCode);

module.exports = router;

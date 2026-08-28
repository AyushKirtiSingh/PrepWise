const express = require("express");
const router = express.Router();
const { getMyXP } = require("../controllers/xpController");
const protect = require("../middleware/authMiddleware");

router.get("/", protect, getMyXP);

module.exports = router;

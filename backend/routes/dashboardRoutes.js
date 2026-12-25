const express = require("express");
const router = express.Router();
const { getDashboard } = require("../controllers/dashboardController");
const protect = require("../middleware/authMiddleware");

router.use((req, res, next) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.set("Pragma", "no-cache");
  res.set("Expires", "0");
  next();
});

router.get("/", protect, getDashboard);

module.exports = router;

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const authRoutes = require("./routes/authRoutes");
const eligibilityRoutes = require("./routes/eligibilityRoutes");
const skillGapRoutes = require("./routes/skillGapRoutes");
const roadmapRoutes = require("./routes/roadmapRoutes");
const practiceRoutes = require("./routes/practiceRoutes");
const mockTestRoutes = require("./routes/mockTestRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const consistencyRoutes = require("./routes/consistencyRoutes");
const leaderboardRoutes = require("./routes/leaderboardRoutes");
const xpRoutes = require("./routes/xpRoutes");
const leetcodeRoutes = require("./routes/leetcodeRoutes");
const discussionRoutes = require("./routes/discussionRoutes");

app.use("/api/auth", authRoutes);
app.use("/api/eligibility", eligibilityRoutes);
app.use("/api/skillgap", skillGapRoutes);
app.use("/api/roadmap", roadmapRoutes);
app.use("/api/practice", practiceRoutes);
app.use("/api/mocktest", mockTestRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/consistency", consistencyRoutes);
app.use("/api/leaderboard", leaderboardRoutes);
app.use("/api/xp", xpRoutes);
app.use("/api/leetcode", leetcodeRoutes);
app.use("/api/discussion", discussionRoutes);

app.get("/", (req, res) => {
  res.json({ message: "PrepWise backend is running" });
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected successfully");
    const startCronJobs = require("./config/cronJobs");
    startCronJobs();
    app.listen(process.env.PORT, () => {
      console.log(`Server running on port ${process.env.PORT}`);
    });
  })
  .catch((err) => {
    console.log("MongoDB connection failed:", err.message);
  });

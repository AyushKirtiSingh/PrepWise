const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

dotenv.config();

// Fail fast on startup if Supabase environment variables are missing
require("./config/supabase");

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
const xpRoutes = require("./routes/xpRoutes");
const leetcodeRoutes = require("./routes/leetcodeRoutes");

app.use("/api/auth", authRoutes);
app.use("/api/eligibility", eligibilityRoutes);
app.use("/api/skillgap", skillGapRoutes);
app.use("/api/roadmap", roadmapRoutes);
app.use("/api/practice", practiceRoutes);
app.use("/api/mocktest", mockTestRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/consistency", consistencyRoutes);
app.use("/api/xp", xpRoutes);
app.use("/api/leetcode", leetcodeRoutes);

app.get("/", (req, res) => {
  res.json({ message: "PrepWise backend is running" });
});

const PORT = process.env.PORT || 5001;

const startCronJobs = require("./config/cronJobs");
startCronJobs();

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT} (Supabase)`);
});

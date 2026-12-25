const { getProfileById } = require("../config/profile");
const Roadmap = require("../models/Roadmap");
const {
  TARGET_TIME_META,
  CURRENT_LEVEL_META,
  TARGET_GOAL_META,
  buildPhasesForProfile,
} = require("../config/roadmapBlueprint");

const computeRoadmapMetrics = (roadmapDoc) => {
  const obj = typeof roadmapDoc.toObject === "function" ? roadmapDoc.toObject() : roadmapDoc;
  const rawPhases = Array.isArray(obj.phases) ? obj.phases : [];

  let totalTopics = 0;
  let completedTopics = 0;
  let inProgressTopics = 0;
  let notStartedTopics = 0;

  const phases = rawPhases.map((phase) => {
    const topics = Array.isArray(phase.topics) ? phase.topics : [];
    const total = topics.length;
    const completed = topics.filter((t) => t.status === "completed").length;
    const inProgress = topics.filter((t) => t.status === "in_progress").length;
    const notStarted = total - completed - inProgress;
    const progressPercent = total > 0 ? Math.round((completed / total) * 100) : 0;

    totalTopics += total;
    completedTopics += completed;
    inProgressTopics += inProgress;
    notStartedTopics += notStarted;

    return {
      ...phase,
      total,
      completed,
      inProgress,
      notStarted,
      progressPercent,
      isPhaseComplete: total > 0 && completed === total,
    };
  });

  const progressPercent = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  return {
    ...obj,
    targetTimeLabel: TARGET_TIME_META[obj.targetTime]?.label || "3 Months Balanced",
    currentLevelLabel: CURRENT_LEVEL_META[obj.currentLevel]?.label || "Intermediate",
    targetGoalLabel: TARGET_GOAL_META[obj.targetGoal]?.label || "Product-Based",
    totalTopics,
    completedTopics,
    inProgressTopics,
    notStartedTopics,
    progressPercent,
    phases,
  };
};

// ─── GENERATE / REGENERATE PHASE-WISE ROADMAP ─────────
exports.generateRoadmap = async (req, res) => {
  try {
    const userId = req.userId;
    const {
      targetTime = "3_months",
      currentLevel = "intermediate",
      targetGoal = "product",
      preserveProgress = false,
    } = req.body || {};

    const user = await getProfileById(userId);
    const built = buildPhasesForProfile({ targetTime, currentLevel, targetGoal });

    // Optionally carry over existing topic statuses when regenerating
    const existing = await Roadmap.findOne({ userId });
    if (preserveProgress && existing && Array.isArray(existing.phases)) {
      const statusMap = new Map();
      existing.phases.forEach((p) => {
        (p.topics || []).forEach((t) => {
          statusMap.set(t.id, t.status);
        });
      });
      built.phases.forEach((p) => {
        p.topics.forEach((t) => {
          if (statusMap.has(t.id)) {
            t.status = statusMap.get(t.id);
          }
        });
      });
    }

    const roadmap = await Roadmap.findOneAndUpdate(
      { userId },
      {
        $set: {
          userId,
          targetRole: user?.targetRole || "SWE",
          targetCompany: user?.targetCompany || TARGET_GOAL_META[built.targetGoal]?.label || "Product-Based",
          targetTime: built.targetTime,
          currentLevel: built.currentLevel,
          targetGoal: built.targetGoal,
          phases: built.phases,
        },
        $unset: {
          plan: "",
          totalDays: "",
          level: "",
          background: "",
        },
      },
      { upsert: true, new: true }
    );

    res.status(201).json({
      message: "Personalized phase-wise roadmap generated",
      roadmap: computeRoadmapMetrics(roadmap),
    });
  } catch (error) {
    console.error("Roadmap generation error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── GET MY ROADMAP ───────────────────────────────────
exports.getRoadmap = async (req, res) => {
  try {
    const roadmap = await Roadmap.findOne({ userId: req.userId });
    if (!roadmap) {
      return res.status(200).json({ roadmap: null, legacyDetected: false });
    }

    // Legacy day-by-day roadmap detected -> ask user to generate the new phase-wise roadmap
    if (!Array.isArray(roadmap.phases) || roadmap.phases.length === 0) {
      return res.status(200).json({ roadmap: null, legacyDetected: true });
    }

    res.status(200).json({
      roadmap: computeRoadmapMetrics(roadmap),
      legacyDetected: false,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── UPDATE TOPIC STATUS (NOT STARTED / IN PROGRESS / COMPLETED) ───
exports.updateTopicStatus = async (req, res) => {
  try {
    const userId = req.userId;
    const { topicId } = req.params;
    const { status } = req.body;

    if (!["not_started", "in_progress", "completed"].includes(status)) {
      return res.status(400).json({
        message: "Status must be one of: not_started, in_progress, completed",
      });
    }

    const roadmap = await Roadmap.findOne({ userId });
    if (!roadmap || !Array.isArray(roadmap.phases) || roadmap.phases.length === 0) {
      return res.status(404).json({ message: "Phase-wise roadmap not found. Generate one first." });
    }

    let foundTopic = null;
    for (const phase of roadmap.phases) {
      const topic = (phase.topics || []).find((t) => t.id === topicId);
      if (topic) {
        topic.status = status;
        topic.updatedAt = new Date();
        foundTopic = topic;
        break;
      }
    }

    if (!foundTopic) {
      return res.status(404).json({ message: "Topic not found in your roadmap" });
    }

    roadmap.markModified("phases");
    await roadmap.save();

    res.status(200).json({
      message: "Topic status updated",
      roadmap: computeRoadmapMetrics(roadmap),
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

exports.computeRoadmapMetrics = computeRoadmapMetrics;

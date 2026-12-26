const { supabaseAdmin } = require("../config/supabase");
const { getProfileById } = require("../config/profile");
const { writeWithSchemaFallback } = require("../utils/supabaseCompat");
const {
  TARGET_TIME_META,
  CURRENT_LEVEL_META,
  TARGET_GOAL_META,
  buildPhasesForProfile,
} = require("../config/roadmapBlueprint");

const TARGET_TIME_TO_DAYS = {
  "1_month": 30,
  "3_months": 90,
  "6_months": 180,
};

const mapRoadmapRow = (row) => {
  if (!row) return null;
  const planObj =
    row.plan && typeof row.plan === "object" && !Array.isArray(row.plan)
      ? row.plan
      : null;
  const phases =
    Array.isArray(row.phases) && row.phases.length > 0
      ? row.phases
      : Array.isArray(planObj?.phases)
      ? planObj.phases
      : [];

  return {
    _id: row.id,
    id: row.id,
    userId: row.user_id,
    targetRole: row.target_role,
    targetCompany: row.target_company,
    targetTime: row.target_time || planObj?.targetTime || null,
    currentLevel: row.current_level || planObj?.currentLevel || row.level || null,
    targetGoal: row.target_goal || planObj?.targetGoal || null,
    phases,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

const computeRoadmapMetrics = (roadmapDoc) => {
  const obj = roadmapDoc && roadmapDoc.user_id ? mapRoadmapRow(roadmapDoc) : roadmapDoc;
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
    const { data: existingRow, error: existingErr } = await supabaseAdmin
      .from("roadmaps")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (existingErr) {
      console.error("Supabase roadmaps fetch error:", existingErr.message);
      throw new Error(`Failed to fetch existing roadmap: ${existingErr.message}`);
    }

    const existing = mapRoadmapRow(existingRow);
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

    const planPayload = {
      version: "phase_v1",
      targetTime: built.targetTime,
      currentLevel: built.currentLevel,
      targetGoal: built.targetGoal,
      phases: built.phases,
    };

    const payload = {
      user_id: userId,
      target_role: user?.targetRole || "SWE",
      target_company: user?.targetCompany || TARGET_GOAL_META[built.targetGoal]?.label || "Product-Based",
      level: built.currentLevel,
      background: user?.background || "technical",
      total_days: TARGET_TIME_TO_DAYS[built.targetTime] || 90,
      plan: planPayload,
      target_time: built.targetTime,
      current_level: built.currentLevel,
      target_goal: built.targetGoal,
      phases: built.phases,
      updated_at: new Date().toISOString(),
    };

    const { data: savedRow, error: saveErr } = await writeWithSchemaFallback(
      (data) =>
        existingRow
          ? supabaseAdmin
              .from("roadmaps")
              .update(data)
              .eq("user_id", userId)
              .select()
              .single()
          : supabaseAdmin.from("roadmaps").insert(data).select().single(),
      payload,
      ["user_id", "target_role", "target_company"],
      "roadmaps"
    );

    if (saveErr || !savedRow) {
      console.error("Supabase roadmaps save error:", saveErr?.message);
      return res.status(500).json({ message: "Failed to save roadmap", error: saveErr?.message });
    }

    res.status(201).json({
      message: "Personalized phase-wise roadmap generated",
      roadmap: computeRoadmapMetrics(savedRow),
    });
  } catch (error) {
    console.error("Roadmap generation error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── GET MY ROADMAP ───────────────────────────────────
exports.getRoadmap = async (req, res) => {
  try {
    const { data: roadmapRow, error } = await supabaseAdmin
      .from("roadmaps")
      .select("*")
      .eq("user_id", req.userId)
      .maybeSingle();

    if (error) {
      console.error("Supabase getRoadmap error:", error.message);
      return res.status(500).json({ message: "Failed to load roadmap", error: error.message });
    }

    if (!roadmapRow) {
      return res.status(200).json({ roadmap: null, legacyDetected: false });
    }

    const roadmap = mapRoadmapRow(roadmapRow);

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

    const { data: roadmapRow, error: fetchErr } = await supabaseAdmin
      .from("roadmaps")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (fetchErr) {
      console.error("Supabase updateTopicStatus fetch error:", fetchErr.message);
      return res.status(500).json({ message: "Failed to fetch roadmap", error: fetchErr.message });
    }

    const roadmap = mapRoadmapRow(roadmapRow);
    if (!roadmap || !Array.isArray(roadmap.phases) || roadmap.phases.length === 0) {
      return res.status(404).json({ message: "Phase-wise roadmap not found. Generate one first." });
    }

    let foundTopic = null;
    for (const phase of roadmap.phases) {
      const topic = (phase.topics || []).find((t) => t.id === topicId);
      if (topic) {
        topic.status = status;
        topic.updatedAt = new Date().toISOString();
        foundTopic = topic;
        break;
      }
    }

    if (!foundTopic) {
      return res.status(404).json({ message: "Topic not found in your roadmap" });
    }

    const planPayload = {
      version: "phase_v1",
      targetTime: roadmap.targetTime,
      currentLevel: roadmap.currentLevel,
      targetGoal: roadmap.targetGoal,
      phases: roadmap.phases,
    };

    const { data: updatedRow, error: updErr } = await writeWithSchemaFallback(
      (data) =>
        supabaseAdmin
          .from("roadmaps")
          .update(data)
          .eq("user_id", userId)
          .select()
          .single(),
      {
        plan: planPayload,
        phases: roadmap.phases,
        updated_at: new Date().toISOString(),
      },
      ["updated_at"],
      "roadmaps"
    );

    if (updErr || !updatedRow) {
      console.error("Supabase updateTopicStatus save error:", updErr?.message);
      return res.status(500).json({ message: "Failed to save topic status", error: updErr?.message });
    }

    res.status(200).json({
      message: "Topic status updated",
      roadmap: computeRoadmapMetrics(updatedRow),
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

exports.computeRoadmapMetrics = computeRoadmapMetrics;
exports.mapRoadmapRow = mapRoadmapRow;

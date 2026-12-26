const { supabaseAdmin } = require("../config/supabase");

// XP values for each action
const XP_VALUES = {
  PRACTICE_CORRECT: 10,
  PRACTICE_WRONG: 2,
  MOCK_TEST_COMPLETED: 50,
  ROADMAP_DAY_COMPLETED: 30,
  STREAK_3_DAYS: 50,
  STREAK_7_DAYS: 100,
  STREAK_30_DAYS: 500,
  FIRST_TEST: 75,
  FIRST_PRACTICE: 25,
  PROFILE_COMPLETE: 50,
  ELIGIBILITY_CHECKED: 20,
};

// Level thresholds
const LEVELS = [
  { name: "Bronze", minXP: 0, maxXP: 499, number: 1, color: "#cd7f32" },
  { name: "Silver", minXP: 500, maxXP: 1499, number: 2, color: "#c0c0c0" },
  { name: "Gold", minXP: 1500, maxXP: 3999, number: 3, color: "#ffd700" },
  { name: "Platinum", minXP: 4000, maxXP: 9999, number: 4, color: "#00ffc8" },
  { name: "Diamond", minXP: 10000, maxXP: Infinity, number: 5, color: "#a78bfa" },
];

// Badge definitions
const BADGES = [
  { id: "first_blood", name: "First Blood", description: "Solve your first practice question", icon: "⚔️" },
  { id: "hot_streak", name: "Hot Streak", description: "Maintain a 3-day streak", icon: "🔥" },
  { id: "week_warrior", name: "Week Warrior", description: "Maintain a 7-day streak", icon: "🗡️" },
  { id: "test_rookie", name: "Test Rookie", description: "Complete your first mock test", icon: "📋" },
  { id: "century", name: "Century", description: "Solve 100 practice questions", icon: "💯" },
  { id: "road_runner", name: "Road Runner", description: "Complete 10 roadmap days", icon: "🏃" },
  { id: "silver_tongue", name: "Silver Achiever", description: "Reach Silver level", icon: "🥈" },
  { id: "golden_coder", name: "Golden Coder", description: "Reach Gold level", icon: "🥇" },
  { id: "platinum_pro", name: "Platinum Pro", description: "Reach Platinum level", icon: "💎" },
  { id: "diamond_elite", name: "Diamond Elite", description: "Reach Diamond level", icon: "👑" },
  { id: "accuracy_king", name: "Accuracy King", description: "Achieve 80%+ practice accuracy", icon: "🎯" },
  { id: "speed_demon", name: "Speed Demon", description: "Complete a test in under 20 minutes", icon: "⚡" },
];

const getLevel = (totalXP) => {
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (totalXP >= LEVELS[i].minXP) return LEVELS[i];
  }
  return LEVELS[0];
};

const getNextLevel = (currentLevelNumber) => {
  return LEVELS.find(l => l.number === currentLevelNumber + 1) || null;
};

const getOrCreateUserXP = async (userId) => {
  const { data: existing, error: fetchErr } = await supabaseAdmin
    .from("user_xp")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (fetchErr) {
    console.error("Supabase user_xp fetch error:", fetchErr.message);
    throw new Error(`Failed to fetch XP: ${fetchErr.message}`);
  }

  if (existing) {
    return {
      ...existing,
      totalXP: existing.total_xp || 0,
      levelNumber: existing.level_number || 1,
      badges: Array.isArray(existing.badges) ? existing.badges : [],
      xpLog: Array.isArray(existing.xp_log) ? existing.xp_log : [],
    };
  }

  const { data: created, error: createErr } = await supabaseAdmin
    .from("user_xp")
    .insert({
      user_id: userId,
      total_xp: 0,
      level: "Bronze",
      level_number: 1,
      badges: [],
      xp_log: [],
    })
    .select()
    .single();

  if (createErr || !created) {
    console.error("Supabase user_xp create error:", createErr?.message);
    throw new Error(`Failed to initialize XP: ${createErr?.message}`);
  }

  return {
    ...created,
    totalXP: created.total_xp || 0,
    levelNumber: created.level_number || 1,
    badges: [],
    xpLog: [],
  };
};

// ─── AWARD XP ─────────────────────────────────────────
exports.awardXP = async (userId, action, extraData = {}) => {
  try {
    let xpToAdd = XP_VALUES[action] || 0;
    if (xpToAdd === 0) return null;

    const userXP = await getOrCreateUserXP(userId);

    const oldXP = userXP.totalXP;
    userXP.totalXP += xpToAdd;

    // determine new level
    const newLevel = getLevel(userXP.totalXP);
    const oldLevel = getLevel(oldXP);
    userXP.level = newLevel.name;
    userXP.levelNumber = newLevel.number;

    // check badges to unlock
    const newBadges = [];
    const existingBadgeIds = userXP.badges.map(b => b.id);

    const checkBadge = (id) => {
      const badge = BADGES.find(b => b.id === id);
      if (badge && !existingBadgeIds.includes(id)) {
        userXP.badges.push({ ...badge, unlockedAt: new Date() });
        newBadges.push(badge);
      }
    };

    // action based badge checks
    if (action === "PRACTICE_CORRECT" && !existingBadgeIds.includes("first_blood")) {
      checkBadge("first_blood");
    }
    if (action === "FIRST_TEST") checkBadge("test_rookie");
    if (action === "STREAK_3_DAYS") checkBadge("hot_streak");
    if (action === "STREAK_7_DAYS") checkBadge("week_warrior");

    // XP based badge checks
    if (extraData.totalSolved >= 100) checkBadge("century");
    if (extraData.roadmapDaysCompleted >= 10) checkBadge("road_runner");
    if (extraData.practiceAccuracy >= 80) checkBadge("accuracy_king");

    // level based badge checks
    if (newLevel.name === "Silver" && oldLevel.name === "Bronze") checkBadge("silver_tongue");
    if (newLevel.name === "Gold") checkBadge("golden_coder");
    if (newLevel.name === "Platinum") checkBadge("platinum_pro");
    if (newLevel.name === "Diamond") checkBadge("diamond_elite");

    // log xp transaction
    userXP.xpLog.push({
      action,
      xpEarned: xpToAdd,
      description: extraData.description || action,
      earnedAt: new Date(),
    });

    // keep only last 50 xp logs
    if (userXP.xpLog.length > 50) {
      userXP.xpLog = userXP.xpLog.slice(-50);
    }

    const { error: updErr } = await supabaseAdmin
      .from("user_xp")
      .update({
        total_xp: userXP.totalXP,
        level: userXP.level,
        level_number: userXP.levelNumber,
        badges: userXP.badges,
        xp_log: userXP.xpLog,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", userId);

    if (updErr) {
      console.error("Supabase user_xp update error:", updErr.message);
      return null;
    }

    return {
      xpEarned: xpToAdd,
      totalXP: userXP.totalXP,
      level: userXP.level,
      levelNumber: userXP.levelNumber,
      leveledUp: newLevel.name !== oldLevel.name,
      newLevel: newLevel.name !== oldLevel.name ? newLevel : null,
      newBadges,
    };
  } catch (error) {
    console.error("XP award error:", error.message);
    return null;
  }
};

// ─── GET MY XP ────────────────────────────────────────
exports.getMyXP = async (req, res) => {
  try {
    const userId = req.userId;
    const userXP = await getOrCreateUserXP(userId);

    const currentLevel = getLevel(userXP.totalXP);
    const nextLevel = getNextLevel(currentLevel.number);
    const xpForNextLevel = nextLevel ? nextLevel.minXP - userXP.totalXP : 0;
    const progressToNext = nextLevel
      ? Math.round(((userXP.totalXP - currentLevel.minXP) / (nextLevel.minXP - currentLevel.minXP)) * 100)
      : 100;

    res.status(200).json({
      totalXP: userXP.totalXP,
      level: currentLevel.name,
      levelNumber: currentLevel.number,
      levelColor: currentLevel.color,
      nextLevel: nextLevel?.name || "MAX",
      xpForNextLevel,
      progressToNext,
      badges: userXP.badges,
      recentXP: userXP.xpLog.slice(-10).reverse(),
      allBadges: BADGES.map(b => ({
        ...b,
        unlocked: userXP.badges.some(ub => ub.id === b.id),
        unlockedAt: userXP.badges.find(ub => ub.id === b.id)?.unlockedAt || null,
      })),
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports.XP_VALUES = XP_VALUES;
module.exports.LEVELS = LEVELS;
module.exports.BADGES = BADGES;

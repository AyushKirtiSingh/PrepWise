const { supabaseAdmin } = require("../config/supabase");
const { getProfileById, updateProfileById } = require("../config/profile");
const { mapRoadmapRow } = require("./roadmapController");

// LeetCode public GraphQL API — no auth needed for public profiles
const LEETCODE_API = "https://leetcode.com/graphql";

const fetchLeetCodeStats = async (username) => {
  const query = `
    query getUserProfile($username: String!) {
      matchedUser(username: $username) {
        username
        submitStats: submitStatsGlobal {
          acSubmissionNum {
            difficulty
            count
          }
        }
        profile {
          ranking
          reputation
        }
      }
      recentSubmissionList(username: $username, limit: 50) {
        title
        titleSlug
        timestamp
        statusDisplay
        lang
      }
    }
  `;

  const response = await fetch(LEETCODE_API, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Referer": "https://leetcode.com",
    },
    body: JSON.stringify({ query, variables: { username } }),
  });

  if (!response.ok) {
    throw new Error("Failed to fetch LeetCode data");
  }

  return response.json();
};

// ─── CONNECT LEETCODE ─────────────────────────────────
exports.connectLeetCode = async (req, res) => {
  try {
    const userId = req.userId;
    const { username } = req.body;

    if (!username) {
      return res.status(400).json({ message: "LeetCode username is required" });
    }

    // verify username exists on LeetCode
    let leetcodeData;
    try {
      leetcodeData = await fetchLeetCodeStats(username);
    } catch (e) {
      return res.status(400).json({ message: "Could not connect to LeetCode. Check your username." });
    }

    if (!leetcodeData?.data?.matchedUser) {
      return res.status(404).json({ message: "LeetCode username not found. Please check and try again." });
    }

    // save username to user profile
    await updateProfileById(userId, { leetcodeUsername: username });

    const stats = leetcodeData.data.matchedUser.submitStats.acSubmissionNum;
    const easy = stats.find(s => s.difficulty === "Easy")?.count || 0;
    const medium = stats.find(s => s.difficulty === "Medium")?.count || 0;
    const hard = stats.find(s => s.difficulty === "Hard")?.count || 0;

    res.status(200).json({
      message: `LeetCode account connected successfully`,
      username,
      stats: {
        easy,
        medium,
        hard,
        total: easy + medium + hard,
        ranking: leetcodeData.data.matchedUser.profile?.ranking || 0,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── GET LEETCODE STATS ───────────────────────────────
exports.getLeetCodeStats = async (req, res) => {
  try {
    const userId = req.userId;
    const user = await getProfileById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (!user.leetcodeUsername) {
      return res.status(200).json({
        connected: false,
        message: "LeetCode not connected",
      });
    }

    let leetcodeData;
    try {
      leetcodeData = await fetchLeetCodeStats(user.leetcodeUsername);
    } catch (e) {
      return res.status(200).json({
        connected: true,
        username: user.leetcodeUsername,
        error: "Could not fetch latest stats",
      });
    }

    if (!leetcodeData?.data?.matchedUser) {
      return res.status(200).json({
        connected: true,
        username: user.leetcodeUsername,
        error: "Profile not found",
      });
    }

    const stats = leetcodeData.data.matchedUser.submitStats.acSubmissionNum;
    const easy = stats.find(s => s.difficulty === "Easy")?.count || 0;
    const medium = stats.find(s => s.difficulty === "Medium")?.count || 0;
    const hard = stats.find(s => s.difficulty === "Hard")?.count || 0;

    // get recent accepted submissions
    const recentSolved = (leetcodeData.data.recentSubmissionList || [])
      .filter(s => s.statusDisplay === "Accepted")
      .map(s => s.titleSlug);

    // auto sync with phase-wise roadmap
    const { data: roadmapRow } = await supabaseAdmin
      .from("roadmaps")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    const roadmap = mapRoadmapRow(roadmapRow);
    let autoMarked = 0;
    if (roadmap && Array.isArray(roadmap.phases)) {
      roadmap.phases.forEach(phase => {
        (phase.topics || []).forEach(topic => {
          if (topic.status !== "completed" && Array.isArray(topic.resources?.articles)) {
            const hasMatch = topic.resources.articles.some(p => {
              const slug = p.url?.split("/problems/")[1]?.replace("/", "") || "";
              return slug && recentSolved.includes(slug);
            });
            if (hasMatch) {
              topic.status = "completed";
              topic.updatedAt = new Date().toISOString();
              autoMarked++;
            }
          }
        });
      });
      if (autoMarked > 0) {
        const { error: updErr } = await supabaseAdmin
          .from("roadmaps")
          .update({ phases: roadmap.phases, updated_at: new Date().toISOString() })
          .eq("user_id", userId);
        if (updErr) console.error("Supabase leetcode roadmap sync error:", updErr.message);
      }
    }

    res.status(200).json({
      connected: true,
      username: user.leetcodeUsername,
      stats: {
        easy,
        medium,
        hard,
        total: easy + medium + hard,
        ranking: leetcodeData.data.matchedUser.profile?.ranking || 0,
      },
      autoMarked,
      recentSolvedCount: recentSolved.length,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── DISCONNECT LEETCODE ──────────────────────────────
exports.disconnectLeetCode = async (req, res) => {
  try {
    await updateProfileById(req.userId, { leetcodeUsername: null });
    res.status(200).json({ message: "LeetCode disconnected" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

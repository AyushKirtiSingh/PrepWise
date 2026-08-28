const User = require("../models/User");
const TestResult = require("../models/TestResult");
const PracticeRecord = require("../models/PracticeRecord");
const ActivityLog = require("../models/ActivityLog");
const Roadmap = require("../models/Roadmap");

exports.getLeaderboard = async (req, res) => {
  try {
    const userId = req.userId;

    // get current user to know their target company
    const currentUser = await User.findById(userId);
    if (!currentUser) {
      return res.status(404).json({ message: "User not found" });
    }

    // find all users targeting same company and role
    const peers = await User.find({
      targetCompany: currentUser.targetCompany,
      targetRole: currentUser.targetRole,
    }).select("_id name degree background skills targetCompany targetRole createdAt");

    // build leaderboard data for each user
    const leaderboardData = await Promise.all(
      peers.map(async (peer) => {
        const peerId = peer._id;

        // get test stats
        const tests = await TestResult.find({ userId: peerId })
          .sort({ createdAt: -1 });
        const totalTests = tests.length;
        const latestAccuracy = tests[0]?.accuracy || 0;

        // get practice stats
        const practiceRecords = await PracticeRecord.find({ userId: peerId });
        const totalSolved = practiceRecords.length;
        const correctAnswers = practiceRecords.filter(r => r.isCorrect).length;
        const practiceAccuracy = totalSolved > 0
          ? Math.round((correctAnswers / totalSolved) * 100) : 0;

        // get roadmap progress
        const roadmap = await Roadmap.findOne({ userId: peerId });
        const completedDays = roadmap?.plan?.filter(p => p.isCompleted).length || 0;
        const totalDays = roadmap?.totalDays || 1;
        const roadmapProgress = Math.round((completedDays / totalDays) * 100);

        // get streak
        const today = new Date().toISOString().split("T")[0];
        const activityLog = await ActivityLog.findOne({ userId: peerId, date: today });
        const currentStreak = activityLog?.currentStreak || 0;

        // calculate readiness score same formula as dashboard
        const readinessScore = Math.round(
          latestAccuracy * 0.4 +
          practiceAccuracy * 0.3 +
          roadmapProgress * 0.3
        );

        return {
          userId: peerId,
          name: peer.name,
          degree: peer.degree,
          targetCompany: peer.targetCompany,
          targetRole: peer.targetRole,
          readinessScore,
          totalTests,
          totalSolved,
          practiceAccuracy,
          roadmapProgress,
          currentStreak,
          isCurrentUser: peerId.toString() === userId.toString(),
        };
      })
    );

    // sort by readiness score descending
    leaderboardData.sort((a, b) => b.readinessScore - a.readinessScore);

    // add rank
    const ranked = leaderboardData.map((user, index) => ({
      ...user,
      rank: index + 1,
    }));

    // find current user rank
    const myRank = ranked.find(u => u.isCurrentUser);

    res.status(200).json({
      company: currentUser.targetCompany,
      role: currentUser.targetRole,
      totalParticipants: ranked.length,
      myRank: myRank?.rank || null,
      myReadinessScore: myRank?.readinessScore || 0,
      leaderboard: ranked,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

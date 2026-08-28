const mongoose = require("mongoose");

const badgeSchema = new mongoose.Schema({
  id: String,
  name: String,
  description: String,
  icon: String,
  unlockedAt: { type: Date, default: Date.now },
}, { _id: false });

const xpLogSchema = new mongoose.Schema({
  action: String,
  xpEarned: Number,
  description: String,
  earnedAt: { type: Date, default: Date.now },
}, { _id: false });

const userXPSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    unique: true,
  },
  totalXP: { type: Number, default: 0 },
  level: { type: String, default: "Bronze" },
  levelNumber: { type: Number, default: 1 },
  badges: { type: [badgeSchema], default: [] },
  xpLog: { type: [xpLogSchema], default: [] },
}, { timestamps: true });

module.exports = mongoose.model("UserXP", userXPSchema);

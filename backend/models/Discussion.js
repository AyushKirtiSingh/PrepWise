const mongoose = require("mongoose");

const replySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  userName: { type: String, required: true },
  content: { type: String, required: true },
  upvotes: { type: Number, default: 0 },
  upvotedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  isAccepted: { type: Boolean, default: false },
}, { timestamps: true });

const discussionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  userName: { type: String, required: true },
  title: { type: String, required: true },
  content: { type: String, required: true },
  topic: {
    type: String,
    enum: ["DSA", "DBMS", "OS", "System Design", "General", "Mock Test"],
    required: true,
  },
  tags: [String],
  upvotes: { type: Number, default: 0 },
  upvotedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  replies: [replySchema],
  isResolved: { type: Boolean, default: false },
  views: { type: Number, default: 0 },
}, { timestamps: true });

discussionSchema.index({ topic: 1 });
discussionSchema.index({ userId: 1 });
discussionSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Discussion", discussionSchema);

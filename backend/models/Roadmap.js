const mongoose = require("mongoose");

const topicResourcesSchema = new mongoose.Schema(
  {
    youtube: [{ title: String, channel: String, url: String }],
    articles: [{ title: String, source: String, url: String }],
    internalPractice: [{ label: String, url: String, topic: String }],
    internalMocks: [{ label: String, url: String, note: String }],
  },
  { _id: false }
);

const topicSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, default: "" },
    priority: {
      type: String,
      enum: ["essential", "recommended", "deep_dive"],
      default: "essential",
    },
    paceTag: { type: String, default: "Self-paced" },
    keyFocus: { type: [String], default: [] },
    status: {
      type: String,
      enum: ["not_started", "in_progress", "completed"],
      default: "not_started",
    },
    resources: { type: topicResourcesSchema, default: null },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const phaseSchema = new mongoose.Schema(
  {
    phaseId: { type: String, required: true },
    phaseNumber: { type: Number, required: true },
    title: { type: String, required: true },
    subtitle: { type: String, default: "" },
    accent: { type: String, default: "#00ffc8" },
    topics: { type: [topicSchema], default: [] },
  },
  { _id: false }
);

const roadmapSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    targetRole: { type: String, default: "SWE" },
    targetCompany: { type: String, default: "Product Tech" },
    targetTime: {
      type: String,
      enum: ["1_month", "3_months", "6_months"],
      default: "3_months",
    },
    currentLevel: {
      type: String,
      enum: ["beginner", "intermediate", "revision"],
      default: "intermediate",
    },
    targetGoal: {
      type: String,
      enum: ["service", "product", "top_tech"],
      default: "product",
    },
    phases: { type: [phaseSchema], default: [] },
  },
  { timestamps: true }
);

roadmapSchema.index({ userId: 1 });

module.exports = mongoose.model("Roadmap", roadmapSchema);

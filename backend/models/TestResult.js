const mongoose = require("mongoose");

// sub-schema for per-topic breakdown inside a test
const topicBreakdownSchema = new mongoose.Schema(
  {
    topic: {
      type: String,
      required: true,        // e.g. "DSA"
    },
    correct: {
      type: Number,
      default: 0,
    },
    total: {
      type: Number,
      default: 0,
    },
  },
  { _id: false }
);

const testResultSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
    },

    testId: {
      type: String,
      required: true,        // unique ID for this test attempt
    },

    mockTestId: {
      type: String,          // links to weekly scheduled test ID (e.g. "wk01_google")
    },

    week: {
      type: Number,          // scheduled week number (1..18)
    },

    company: {
      type: String,          // e.g. "Google", "Amazon", "Microsoft"
    },

    title: {
      type: String,          // e.g. "Google — Algorithmic Depth & Systems"
    },

    isPastTest: {
      type: Boolean,         // true when taken as past/solo practice after newer week unlocked
      default: false,
    },

    score: {
      type: Number,
      required: true,        // raw score e.g. 72
    },

    totalQuestions: {
      type: Number,
      required: true,
    },

    accuracy: {
      type: Number,          // percentage e.g. 85.5
      required: true,
    },

    timeTaken: {
      type: Number,          // total seconds taken for the test
    },

    topicBreakdown: {
      type: [topicBreakdownSchema],  // array of per-topic results
      default: [],
    },

    typeBreakdown: {
      type: [
        new mongoose.Schema(
          {
            type: { type: String },
            correct: { type: Number, default: 0 },
            total: { type: Number, default: 0 },
          },
          { _id: false }
        ),
      ],
      default: [],
    },

    level: {
      type: String,
      enum: ["beginner", "intermediate", "advanced"],
      // detected level AFTER this test result
    },

    feedback: {
      type: String,          // e.g. "Focus more on DBMS"
    },

    readinessScore: {
      type: Number,          // e.g. 72 — "72% ready for Amazon"
    },
  },
  {
    timestamps: true,        // takenAt = createdAt
  }
);

// INDEX — fetch all test results for a user (dashboard + comparison)
testResultSchema.index({ userId: 1 });

// INDEX — fetch results sorted by date for trend analysis
// -1 means descending (latest first)
testResultSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model("TestResult", testResultSchema);
const mongoose = require("mongoose");

const activityEventSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["question", "mock_test"],
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["correct", "wrong", "completed"],
      default: "completed",
    },
    topic: {
      type: String,
    },
    sourceId: {
      type: String, // links to PracticeRecord._id or TestResult.testId to prevent duplicates
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const activityLogSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
    },

    date: {
      type: String,
      required: true,
      // stored as "YYYY-MM-DD" string (UTC) for consistent daily lookup
    },

    isActive: {
      type: Boolean,
      default: false,        // true only when user completed a study action (question / mock test)
    },

    count: {
      type: Number,
      default: 0,            // total completed study actions on this date
    },

    activitiesDone: {
      type: [String],        // legacy summary list kept for backward compatibility
      default: [],
    },

    events: {
      type: [activityEventSchema],
      default: [],
    },

    currentStreak: {
      type: Number,
      default: 0,            // consecutive active days at the time of logging
    },

    longestStreak: {
      type: Number,
      default: 0,            // best streak the user has ever hit
    },

    lastActiveDate: {
      type: String,          // "YYYY-MM-DD" of the last day user was active
    },

    inactiveDays: {
      type: Number,
      default: 0,            // how many days since last active — for alert logic
    },
  },
  {
    timestamps: true,
  }
);

// INDEX — consistency tracker fetches all logs by userId
activityLogSchema.index({ userId: 1 });

// INDEX — daily upsert/lookup by userId + date
activityLogSchema.index({ userId: 1, date: 1 });

module.exports = mongoose.model("ActivityLog", activityLogSchema);
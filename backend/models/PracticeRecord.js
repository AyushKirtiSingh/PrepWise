const mongoose = require("mongoose");

const practiceRecordSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
    },

    questionId: {
      type: String,
      required: true,        // unique ID of the question attempted
    },

    topic: {
      type: String,
      required: true,        // e.g. "DSA", "DBMS", "OS", "HR"
    },

    type: {
      type: String,
      enum: ["coding", "MCQ", "written", "HR"],
      required: true,
    },

    isCorrect: {
      type: Boolean,
      required: true,        // did user get it right?
    },

    status: {
      type: String,
      enum: ["solved", "attempted", "unsolved"],
      default: "attempted",  // "solved" when accepted/correct, "attempted" otherwise
    },

    track: {
      type: String,          // role track, e.g. "SWE" or "Data Analyst"
    },

    timeTaken: {
      type: Number,          // time in seconds — displayed but not searched
    },

    userAnswer: {
      type: String,          // what the user submitted
    },

    correctAnswer: {
      type: String,          // stored for review later
    },

    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
    },

    verdict: {
      type: String,          // e.g. "Accepted", "Wrong Answer", "Runtime Error", "Needs Revision"
    },

    language: {
      type: String,          // e.g. "javascript", "python", "cpp"
    },

    code: {
      type: String,          // submitted source code for coding problems
    },

    passedTests: {
      type: Number,
    },

    totalTests: {
      type: Number,
    },

    scorePercent: {
      type: Number,          // concept match score for written-answer questions
    },
  },
  {
    timestamps: true,        // attemptedAt = createdAt
  }
);

// INDEX — dashboard fetches all records for a user
practiceRecordSchema.index({ userId: 1 });

// INDEX — topic-wise performance analysis needs both userId + topic
// compound index for queries like: find({ userId: X, topic: "DSA" })
practiceRecordSchema.index({ userId: 1, topic: 1 });

// INDEX — fast lookup of solved status per user and question
practiceRecordSchema.index({ userId: 1, questionId: 1 });

module.exports = mongoose.model("PracticeRecord", practiceRecordSchema);
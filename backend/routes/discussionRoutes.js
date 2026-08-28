const express = require("express");
const router = express.Router();
const {
  createPost, getPosts, getPost,
  addReply, upvotePost, acceptReply, deletePost
} = require("../controllers/discussionController");
const protect = require("../middleware/authMiddleware");

router.post("/", protect, createPost);
router.get("/", protect, getPosts);
router.get("/:postId", protect, getPost);
router.post("/:postId/reply", protect, addReply);
router.patch("/:postId/upvote", protect, upvotePost);
router.patch("/:postId/reply/:replyId/accept", protect, acceptReply);
router.delete("/:postId", protect, deletePost);

module.exports = router;

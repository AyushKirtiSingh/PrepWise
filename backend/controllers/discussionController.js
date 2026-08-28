const Discussion = require("../models/Discussion");
const User = require("../models/User");

// ─── CREATE POST ──────────────────────────────────────
exports.createPost = async (req, res) => {
  try {
    const userId = req.userId;
    const { title, content, topic, tags } = req.body;

    if (!title || !content || !topic) {
      return res.status(400).json({ message: "Title, content and topic are required" });
    }

    const user = await User.findById(userId);
    const post = await Discussion.create({
      userId,
      userName: user.name,
      title,
      content,
      topic,
      tags: tags || [],
    });

    res.status(201).json({ message: "Post created", post });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── GET ALL POSTS ────────────────────────────────────
exports.getPosts = async (req, res) => {
  try {
    const { topic, sort = "latest", page = 1 } = req.query;
    const limit = 10;
    const skip = (page - 1) * limit;

    let filter = {};
    if (topic && topic !== "all") filter.topic = topic;

    let sortOption = { createdAt: -1 }; // latest
    if (sort === "popular") sortOption = { upvotes: -1 };
    if (sort === "unanswered") filter["replies.0"] = { $exists: false };

    const posts = await Discussion.find(filter)
      .sort(sortOption)
      .skip(skip)
      .limit(limit);

    const total = await Discussion.countDocuments(filter);

    res.status(200).json({
      posts,
      total,
      pages: Math.ceil(total / limit),
      currentPage: Number(page),
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── GET SINGLE POST ──────────────────────────────────
exports.getPost = async (req, res) => {
  try {
    const { postId } = req.params;
    const post = await Discussion.findByIdAndUpdate(
      postId,
      { $inc: { views: 1 } }, // increment views
      { new: true }
    );
    if (!post) return res.status(404).json({ message: "Post not found" });
    res.status(200).json({ post });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── ADD REPLY ────────────────────────────────────────
exports.addReply = async (req, res) => {
  try {
    const userId = req.userId;
    const { postId } = req.params;
    const { content } = req.body;

    if (!content) return res.status(400).json({ message: "Reply content is required" });

    const user = await User.findById(userId);
    const post = await Discussion.findById(postId);
    if (!post) return res.status(404).json({ message: "Post not found" });

    post.replies.push({
      userId,
      userName: user.name,
      content,
    });

    await post.save();
    res.status(201).json({ message: "Reply added", replies: post.replies });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── UPVOTE POST ──────────────────────────────────────
exports.upvotePost = async (req, res) => {
  try {
    const userId = req.userId;
    const { postId } = req.params;

    const post = await Discussion.findById(postId);
    if (!post) return res.status(404).json({ message: "Post not found" });

    const alreadyUpvoted = post.upvotedBy.includes(userId);
    if (alreadyUpvoted) {
      // remove upvote
      post.upvotes -= 1;
      post.upvotedBy = post.upvotedBy.filter(id => id.toString() !== userId);
    } else {
      // add upvote
      post.upvotes += 1;
      post.upvotedBy.push(userId);
    }

    await post.save();
    res.status(200).json({
      upvotes: post.upvotes,
      upvoted: !alreadyUpvoted,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── ACCEPT REPLY ─────────────────────────────────────
exports.acceptReply = async (req, res) => {
  try {
    const userId = req.userId;
    const { postId, replyId } = req.params;

    const post = await Discussion.findById(postId);
    if (!post) return res.status(404).json({ message: "Post not found" });

    // only post author can accept
    if (post.userId.toString() !== userId) {
      return res.status(403).json({ message: "Only the post author can accept a reply" });
    }

    // unaccept all replies first
    post.replies.forEach(r => r.isAccepted = false);

    // accept this reply
    const reply = post.replies.id(replyId);
    if (!reply) return res.status(404).json({ message: "Reply not found" });
    reply.isAccepted = true;
    post.isResolved = true;

    await post.save();
    res.status(200).json({ message: "Reply accepted", post });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── DELETE POST ──────────────────────────────────────
exports.deletePost = async (req, res) => {
  try {
    const userId = req.userId;
    const { postId } = req.params;

    const post = await Discussion.findById(postId);
    if (!post) return res.status(404).json({ message: "Post not found" });
    if (post.userId.toString() !== userId) {
      return res.status(403).json({ message: "You can only delete your own posts" });
    }

    await Discussion.findByIdAndDelete(postId);
    res.status(200).json({ message: "Post deleted" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

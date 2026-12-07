const mongoose = require("mongoose");
const Follow = require("../models/follow.model");
const User = require("../models/user.model");
const Article = require("../models/article.model");

// @desc    Follow another user
// @route   POST /api/v1/follows/:userId
// @access  Private

const followUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const followerId = req.user.id;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const targetUserId = new mongoose.Types.ObjectId(userId);
    const currentUserId = new mongoose.Types.ObjectId(followerId);

    if (targetUserId.equals(currentUserId)) {
      return res.status(400).json({
        success: false,
        message: "You cannot follow yourself",
      });
    }

    const userToFollow = await User.findById(targetUserId).select("_id");

    if (!userToFollow) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // The unique index prevents duplicate follows,
    // including simultaneous requests.
    const follow = await Follow.create({
      follower: currentUserId,
      following: targetUserId,
    });

    return res.status(201).json({
      success: true,
      message: "User followed successfully",
      follow,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You are already following this user",
      });
    }

    console.error("Follow user error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};
// @desc    Unfollow a user
// @route   DELETE /api/v1/follows/:userId
// @access  Private
const unfollowUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const followerId = req.user.id;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const follow = await Follow.findOneAndDelete({
      follower: followerId,
      following: userId,
    });

    if (!follow) {
      return res.status(404).json({
        success: false,
        message: "You are not following this user",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User unfollowed successfully",
    });
  } catch (error) {
    console.error("Unfollow user error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};

// @desc    Get accounts followed by the logged-in user
// @route   GET /api/v1/follows/following
// @access  Private
const getMyFollowing = async (req, res) => {
  try {
    const following = await Follow.find({
      follower: req.user.id,
    })
      .populate("following", "name username avatar bio")
      .sort({ createdAt: -1 });

    const availableFollowing = following.filter(
      (item) => item.following !== null
    );

    return res.status(200).json({
      success: true,
      total: availableFollowing.length,
      following: availableFollowing,
    });
  } catch (error) {
    console.error("Get following error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};

// @desc    Get followers of the logged-in user
// @route   GET /api/v1/follows/followers
// @access  Private
const getMyFollowers = async (req, res) => {
  try {
    const followers = await Follow.find({
      following: req.user.id,
    })
      .populate("follower", "name username avatar bio")
      .sort({ createdAt: -1 });

    const availableFollowers = followers.filter(
      (item) => item.follower !== null
    );

    return res.status(200).json({
      success: true,
      total: availableFollowers.length,
      followers: availableFollowers,
    });
  } catch (error) {
    console.error("Get followers error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};

// @desc    Get follower and following counts
// @route   GET /api/v1/follows/counts
// @access  Private
const getFollowCounts = async (req, res) => {
  try {
    const [followers, following] = await Promise.all([
      Follow.countDocuments({
        following: req.user.id,
      }),
      Follow.countDocuments({
        follower: req.user.id,
      }),
    ]);

    return res.status(200).json({
      success: true,
      followers,
      following,
    });
  } catch (error) {
    console.error("Get follow counts error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};

// @desc    Get articles from authors followed by the logged-in user
// @route   GET /api/v1/follows/feed
// @access  Private

const getFollowingFeed = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, parseInt(req.query.limit, 10) || 10)
    );

    const skip = (page - 1) * limit;

    // Find the authors followed by the logged-in user.
    const follows = await Follow.find({
      follower: req.user.id,
    }).select("following");

    const followingIds = follows.map((item) => item.following);

    // Return an empty feed if the user follows nobody.
    if (followingIds.length === 0) {
      return res.status(200).json({
        success: true,
        count: 0,
        totalArticles: 0,
        currentPage: page,
        totalPages: 0,
        articles: [],
      });
    }

    // Only show published articles that have not been deleted.
    const filter = {
      author: { $in: followingIds },
      status: "published",
      isDeleted: { $ne: true },
    };

    const [articles, totalArticles] = await Promise.all([
      Article.find(filter)
        .populate("author", "name username avatar")
        .populate("category")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),

      Article.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      count: articles.length,
      totalArticles,
      currentPage: page,
      totalPages: Math.ceil(totalArticles / limit),
      articles,
    });
  } catch (error) {
    console.error("Get following feed error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};

module.exports = {
  followUser,
  unfollowUser,
  getMyFollowing,
  getMyFollowers,
  getFollowCounts,
  getFollowingFeed,
};

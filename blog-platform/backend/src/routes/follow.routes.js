
const express = require("express");

const protect = require("../middleware/auth.middleware");

const {
  followUser,
  unfollowUser,
  getMyFollowing,
  getMyFollowers,
  getFollowCounts,
  getFollowingFeed,
} = require("../controllers/follow.controller");

const router = express.Router();

// All follow routes require authentication.
router.use(protect);

// Follow and unfollow users.
router.post("/:userId", followUser);
router.delete("/:userId", unfollowUser);

// Retrieve followers and following.
router.get("/following", getMyFollowing);
router.get("/followers", getMyFollowers);

// Retrieve follower and following counts.
router.get("/counts", getFollowCounts);

// Retrieve articles from followed authors.
router.get("/feed", getFollowingFeed);

module.exports = router;

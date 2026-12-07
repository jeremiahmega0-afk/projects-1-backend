
const mongoose = require("mongoose");

const followSchema = new mongoose.Schema(
  {
    follower: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    following: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// A user can follow another user only once.
followSchema.index(
  {
    follower: 1,
    following: 1,
  },
  {
    unique: true,
    name: "unique_follower_following",
  }
);

// Retrieve the accounts a user follows.
followSchema.index(
  {
    follower: 1,
    createdAt: -1,
  },
  {
    name: "user_following_createdAt",
  }
);

// Retrieve the followers of an author.
followSchema.index(
  {
    following: 1,
    createdAt: -1,
  },
  {
    name: "user_followers_createdAt",
  }
);

const Follow = mongoose.model("Follow", followSchema);

module.exports = Follow;


const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    password: {
      type: String,
      required: true
    },

    role: {
  type: String,
  enum: ["user", "admin"],
  default: "user"
},

    preferences: {
      theme: {
        type: String,
        enum: ["dark", "light"],
        default: "dark"
      },

      chatbotName: {
        type: String,
        default: "AI Assistant",
        trim: true
      }
    }
  },
  {
    timestamps: true
  }
);

const User = mongoose.model("User", userSchema);

module.exports = User;

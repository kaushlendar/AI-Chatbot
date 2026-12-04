
const mongoose = require("mongoose");

const chatSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    title: {
      type: String,
      default: "New Chat"
    },

    category: {
  type: String,
  enum: ["General", "Study", "Coding", "Work", "Personal"],
  default: "General"
},

    messages: [
      {
        role: {
          type: String,
          enum: ["user", "assistant"],
          required: true
        },

        content: {
          type: String,
          required: true
        },

        rating: {
  type: String,
  enum: ["good", "bad", null],
  default: null
},

        createdAt: {
          type: Date,
          default: Date.now
        }
      }
    ]
  },
  {
    timestamps: true
  }
);
// Database Query Optimization
chatSchema.index({ user: 1, updatedAt: -1 });

const Chat = mongoose.model("Chat", chatSchema);

module.exports = Chat;

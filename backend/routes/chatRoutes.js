const express = require("express");
const router = express.Router();

const {
  createChat,
  getChatHistory,
  sendMessage,
  deleteChat,
  renameChat,
  rateMessage,
  updateChatCategory
} = require("../controllers/chatController");

const protect = require("../middleware/authMiddleware");

// Create New Chat
router.post("/", protect, createChat);

// Get Chat History
router.get("/", protect, getChatHistory);

// Send Message
router.post("/:chatId/message", protect, sendMessage);

// Delete Chat
router.delete("/:chatId", protect, deleteChat);

// Rename Chat
router.put("/:chatId", protect, renameChat);

// Update Chat Category
router.put("/:chatId/category", protect, updateChatCategory);

// Rate AI Message
router.put(
  "/:chatId/message/:messageId/rating",
  protect,
  rateMessage
);

module.exports = router;
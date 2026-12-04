
const Chat = require("../models/Chat");
const generateAIResponse = require("../services/openaiService");

// Create New Chat
const createChat = async (req, res) => {
  try {
   const chat = await Chat.create({
  user: req.user,
  title: "New Chat",
  category: "General",
  messages: []
});

    res.status(201).json({
      success: true,
      message: "Chat created successfully",
      chat
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get User Chat History
const getChatHistory = async (req, res) => {
  try {
    const chats = await Chat.find({
      user: req.user
    }).sort({ updatedAt: -1 });

    res.status(200).json({
      success: true,
      count: chats.length,
      chats
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Delete Chat
const deleteChat = async (req, res) => {
  try {
    const { chatId } = req.params;

    // Validate Chat ID
    if (!/^[a-fA-F0-9]{24}$/.test(chatId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid chat ID"
      });
    }

    const chat = await Chat.findOneAndDelete({
      _id: chatId,
      user: req.user
    });

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: "Chat not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Chat deleted successfully"
    });

  } catch (error) {
    console.error("Delete Chat Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to delete chat"
    });
  }
};

// Rename Chat
const renameChat = async (req, res) => {
  try {
    const { chatId } = req.params;
    const { title } = req.body || {};

    // Validate Chat ID
    if (!/^[a-fA-F0-9]{24}$/.test(chatId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid chat ID"
      });
    }

    // Validate Title
    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Chat title is required"
      });
    }

    const cleanTitle = title.trim();

    // Maximum Title Length
    if (cleanTitle.length > 60) {
      return res.status(400).json({
        success: false,
        message: "Chat title cannot exceed 60 characters"
      });
    }

    const chat = await Chat.findOneAndUpdate(
      {
        _id: chatId,
        user: req.user
      },
      {
        title: cleanTitle
      },
      {
        returnDocument: "after",
        runValidators: true
      }
    );

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: "Chat not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Chat renamed successfully",
      chat
    });

  } catch (error) {
    console.error("Rename Chat Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to rename chat"
    });
  }
};

// Update Chat Category
const updateChatCategory = async (req, res) => {
  try {
    const { chatId } = req.params;
    const { category } = req.body || {};

    // Validate Chat ID
    if (!/^[a-fA-F0-9]{24}$/.test(chatId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid chat ID"
      });
    }

    // Validate Category
    const allowedCategories = [
      "General",
      "Study",
      "Coding",
      "Work",
      "Personal"
    ];

    if (
      typeof category !== "string" ||
      !allowedCategories.includes(category)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid chat category"
      });
    }

    const chat = await Chat.findOneAndUpdate(
      {
        _id: chatId,
        user: req.user
      },
      {
        category
      },
      {
        returnDocument: "after",
        runValidators: true
      }
    );

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: "Chat not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Chat category updated successfully",
      chat
    });

  } catch (error) {
    console.error("Update Category Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update chat category"
    });
  }
};

// Send Message and Generate AI Reply
const sendMessage = async (req, res) => {
  try {
    const { message } = req.body;
    const { chatId } = req.params;


    // Validate Chat ID
    if (!/^[a-fA-F0-9]{24}$/.test(chatId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid chat ID"
      });
    }

    // Validate Message
    if (
      typeof message !== "string" ||
      !message.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Message is required"
      });
    }

    // Maximum Message Length
    if (message.trim().length > 5000) {
      return res.status(400).json({
        success: false,
        message: "Message cannot exceed 5000 characters"
      });
    }


    // Find User Chat
    const chat = await Chat.findOne({
      _id: chatId,
      user: req.user
    });

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: "Chat not found"
      });
    }

// Generate Chat Title from First Message
if (chat.messages.length === 0) {
  chat.title = message.trim().slice(0, 40);
}

// Save User Message
chat.messages.push({
  role: "user",
  content: message.trim()
});

await chat.save();

    // Generate AI Response
    const aiReply = await generateAIResponse(message.trim());

    // Save AI Reply
    chat.messages.push({
      role: "assistant",
      content: aiReply
    });

    await chat.save();

    // Send AI Reply to all users in this chat room
const io = req.app.get("io");

if (io) {
  const latestMessage = chat.messages[chat.messages.length - 1];

  io.to(chatId).emit("new-message", {
    chatId,
    message: latestMessage
  });
}

    // Send Response
    res.status(200).json({
      success: true,
      message: "AI response generated successfully",
      chat
    });

  } catch (error) {
    console.error("Chat Error:", error.message);

    res.status(500).json({
      success: false,
      message: error.message || "Failed to generate AI response"
    });
  }
};

/// Rate AI Message
const rateMessage = async (req, res) => {
  try {
    const { chatId, messageId } = req.params;
    const { rating } = req.body || {};

    // Validate Chat ID
    if (!/^[a-fA-F0-9]{24}$/.test(chatId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid chat ID"
      });
    }

    // Validate Message ID
    if (!/^[a-fA-F0-9]{24}$/.test(messageId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid message ID"
      });
    }

    // Validate Rating
    if (
      typeof rating !== "string" ||
      !["good", "bad"].includes(rating)
    ) {
      return res.status(400).json({
        success: false,
        message: "Rating must be good or bad"
      });
    }

    // Find User Chat
    const chat = await Chat.findOne({
      _id: chatId,
      user: req.user
    });

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: "Chat not found"
      });
    }

    // Find AI Message
    const aiMessage = chat.messages.id(messageId);

    if (!aiMessage || aiMessage.role !== "assistant") {
      return res.status(404).json({
        success: false,
        message: "AI message not found"
      });
    }

    // Save Rating
    aiMessage.rating = rating;
    await chat.save();

    return res.status(200).json({
      success: true,
      message: "Rating submitted successfully",
      rating: aiMessage.rating
    });

  } catch (error) {
    console.error("Rate Message Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to submit rating"
    });
  }
};

module.exports = {
  createChat,
  getChatHistory,
  sendMessage,
  deleteChat,
  renameChat,
  rateMessage,
  updateChatCategory
};

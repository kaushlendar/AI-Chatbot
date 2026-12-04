const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const http = require("http");
const { Server } = require("socket.io");

dotenv.config();

const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const chatRoutes = require("./routes/chatRoutes");
const jwt = require("jsonwebtoken");
const Chat = require("./models/Chat");
const adminRoutes = require("./routes/adminRoutes");

const app = express();
app.set("trust proxy", 1);
const server = http.createServer(app);

// Allowed Frontend Origins
const allowedOrigins = [
  "http://localhost:3000",
  process.env.FRONTEND_URL
].filter(Boolean);

// Socket.io Setup
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"]
  }
});

app.set("io", io);

// Security
app.use(helmet());

// CORS
app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"]
  })
);

// Body Parser
app.use(express.json());

// API Rate Limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  message: {
    success: false,
    message: "Too many requests. Please try again after 15 minutes."
  },
  standardHeaders: "draft-8",
  legacyHeaders: false
});

app.use("/api", apiLimiter);

// Auth Routes
app.use("/api/auth", authRoutes);

// Chat Routes
app.use("/api/chats", chatRoutes);

app.use("/api/admin", adminRoutes);

// Home Route
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "AI Chatbot Backend is Running!"
  });
});

// Health Check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "AI Chatbot API is Working!"
  });
});

// Socket.io Authentication Middleware
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (!token) {
      return next(new Error("Authentication required"));
    }

    if (!process.env.JWT_SECRET) {
      return next(new Error("Server authentication configuration error"));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded.id || typeof decoded.id !== "string") {
      return next(new Error("Invalid token payload"));
    }

    socket.userId = decoded.id;
    next();
  } catch (error) {
    next(new Error("Invalid or expired token"));
  }
});

// Socket.io Connection
io.on("connection", (socket) => {
  console.log("Authenticated User Connected:", socket.userId);

socket.on("join-chat", async (chatId) => {
  try {
    // Leave previous chat room
    if (socket.currentChatRoom) {
      socket.leave(socket.currentChatRoom);

      console.log(
        `User ${socket.userId} left chat: ${socket.currentChatRoom}`
      );

      socket.currentChatRoom = null;
    }

    // Validate Chat ID
    if (
      typeof chatId !== "string" ||
      !/^[a-fA-F0-9]{24}$/.test(chatId)
    ) {
      socket.emit("socket-error", {
        message: "Invalid chat ID"
      });
      return;
    }

    // Verify Chat Ownership
    const chat = await Chat.findOne({
      _id: chatId,
      user: socket.userId
    }).select("_id");

    if (!chat) {
      socket.emit("socket-error", {
        message: "You are not authorized to join this chat."
      });
      return;
    }

    // Join New Chat Room
    socket.join(chatId);
    socket.currentChatRoom = chatId;

    console.log(`User ${socket.userId} joined chat: ${chatId}`);

  } catch (error) {
    console.error("Socket Join Error:", error.message);
  }
});

  socket.on("disconnect", () => {
    console.log("User Disconnected:", socket.id);
  });
});

// 404 Error Handler
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: "API route not found"
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error("API Error:", err.message);

  const statusCode = err.statusCode || err.status || 500;

  res.status(statusCode).json({
    success: false,
    message:
      statusCode === 500
        ? "Internal Server Error"
        : err.message
  });
});

// Start Server
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log("Socket.io is ready!");
    });
  } catch (error) {
    console.error("Server Startup Failed:", error.message);
    process.exit(1);
  }
};

startServer();

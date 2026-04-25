import express from "express";
import { createServer } from "http";
import { Server as SocketIOServer } from "socket.io";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  },
});

// Middleware
app.use(cors());
app.use(express.json());

// Mock data storage (للتطوير بدون MongoDB)
const users = new Map();
const messages = new Map();
const chats = new Map();

// Auth Routes (Mock)
app.post("/api/auth/register", (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password required" });
    }

    // Check if user exists
    for (let user of users.values()) {
      if (user.email === email) {
        return res.status(400).json({ error: "User already exists" });
      }
    }

    const userId = `user_${Date.now()}`;
    const user = {
      id: userId,
      username: username || email.split("@")[0],
      email,
      password, // In real app, hash this!
      profilePicture: `https://via.placeholder.com/150?text=${username || email}`,
    };

    users.set(userId, user);

    const token = `token_${userId}_${Date.now()}`;

    res.status(201).json({
      message: "User registered successfully",
      token,
      user: { id: user.id, username: user.username, email: user.email },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/auth/login", (req, res) => {
  try {
    const { email, password } = req.body;

    let user = null;
    for (let u of users.values()) {
      if (u.email === email) {
        user = u;
        break;
      }
    }

    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    if (user.password !== password) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = `token_${user.id}_${Date.now()}`;

    res.json({
      message: "Login successful",
      token,
      user: { id: user.id, username: user.username, email: user.email },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Messages Routes (Mock)
app.get("/api/messages/:chatId", (req, res) => {
  const { chatId } = req.params;
  const chatMessages = messages.get(chatId) || [];
  res.json(chatMessages);
});

app.post("/api/messages", (req, res) => {
  try {
    const { chatId, content } = req.body;
    const token = req.headers["authorization"]?.split(" ")[1];

    if (!token || !content) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const messageId = `msg_${Date.now()}`;
    const message = {
      _id: messageId,
      senderId: token.split("_")[1],
      chatId,
      content,
      messageType: "text",
      createdAt: new Date(),
    };

    if (!messages.has(chatId)) {
      messages.set(chatId, []);
    }
    messages.get(chatId).push(message);

    res.status(201).json(message);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Chats Routes (Mock)
app.get("/api/chats", (req, res) => {
  const allChats = Array.from(chats.values());
  res.json(allChats);
});

app.post("/api/chats", (req, res) => {
  try {
    const { participants, chatName } = req.body;

    const chatId = `chat_${Date.now()}`;
    const chat = {
      _id: chatId,
      participants,
      chatName: chatName || "Chat",
      isGroupChat: participants?.length > 2,
      createdAt: new Date(),
    };

    chats.set(chatId, chat);
    res.status(201).json(chat);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({
    status: "Server is running! ✅",
    timestamp: new Date(),
    users: users.size,
    chats: chats.size,
    messages: Array.from(messages.values()).reduce(
      (sum, arr) => sum + arr.length,
      0,
    ),
  });
});

// Socket.IO Events
io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("join-chat", (chatId) => {
    socket.join(chatId);
    console.log(`User ${socket.id} joined chat ${chatId}`);
  });

  socket.on("send-message", (data) => {
    io.to(data.chatId).emit("receive-message", {
      ...data,
      timestamp: new Date(),
    });
  });

  socket.on("typing", (data) => {
    socket.to(data.chatId).emit("user-typing", data);
  });

  socket.on("stop-typing", (data) => {
    socket.to(data.chatId).emit("user-stop-typing", data);
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
  console.log(`\n🚀 WhatsApp Server running on port ${PORT}`);
  console.log(`📡 Socket.IO ready for real-time messaging`);
  console.log(
    `🌐 Client URL: ${process.env.CLIENT_URL || "http://localhost:3000"}`,
  );
  console.log(`\n✅ Server Status: http://localhost:${PORT}/api/health\n`);
});

export { io };

const { Message, Chat } = require("../models/Chat");
const User = require("../models/User");

// Store online users
const onlineUsers = new Map();

exports.initializeSocket = (io) => {
  io.on("connection", (socket) => {
    console.log(`✅ Socket connected: ${socket.id}`);

    // User joins their personal room
    socket.on("join-room", async (userId) => {
      try {
        socket.join(`user_${userId}`);
        onlineUsers.set(userId, socket.id);

        // Broadcast online status
        io.emit("user-online", { userId });

        console.log(`User ${userId} joined room`);
      } catch (error) {
        console.error("Join room error:", error);
      }
    });

    // Notify delivery — message is already saved via HTTP, just fan out here
    // data: { chatId, messageId, message (populated), recipientUserId }
    socket.on("send-message", async (data) => {
      try {
        const { chatId, messageId, message, recipientUserId } = data;

        // Forward message to recipient
        if (recipientUserId) {
          io.to(`user_${recipientUserId}`).emit("new-message", {
            message,
            chatId,
          });
        }

        // Confirm delivery to sender using the real DB message id
        socket.emit("message-delivered", {
          messageId,
          chatId,
        });
      } catch (error) {
        console.error("Send message error:", error);
        socket.emit("message-error", { error: "Failed to deliver message" });
      }
    });

    // Mark messages as read
    socket.on("mark-read", async (data) => {
      try {
        const { chatId, userId, userRole } = data;

        const chat = await Chat.findById(chatId);
        await chat.markAsRead(userRole);

        // Update message status
        await Message.updateMany(
          {
            chat: chatId,
            sender: { $ne: userId },
            status: { $ne: "read" },
          },
          {
            status: "read",
            readAt: new Date(),
          },
        );

        // Notify sender
        const senderRole = userRole === "patient" ? "doctor" : "patient";
        const senderUserId =
          userRole === "patient"
            ? (await chat.populate("doctor")).doctor.user.toString()
            : (await chat.populate("patient")).patient.user.toString();

        io.to(`user_${senderUserId}`).emit("messages-read", {
          chatId,
        });
      } catch (error) {
        console.error("Mark read error:", error);
      }
    });

    // Typing indicator
    socket.on("typing", (data) => {
      const { chatId, userId, recipientId } = data;
      io.to(`user_${recipientId}`).emit("user-typing", {
        chatId,
        userId,
      });
    });

    socket.on("stop-typing", (data) => {
      const { chatId, userId, recipientId } = data;
      io.to(`user_${recipientId}`).emit("user-stop-typing", {
        chatId,
        userId,
      });
    });

    // Disconnect
    socket.on("disconnect", () => {
      // Find and remove user from online users
      for (const [userId, socketId] of onlineUsers.entries()) {
        if (socketId === socket.id) {
          onlineUsers.delete(userId);
          io.emit("user-offline", { userId });
          console.log(`User ${userId} disconnected`);
          break;
        }
      }
      console.log(`❌ Socket disconnected: ${socket.id}`);
    });
  });

  return io;
};

// Helper to emit notification
exports.emitNotification = (io, userId, notification) => {
  io.to(`user_${userId}`).emit("new-notification", notification);
};

// Helper to check if user is online
exports.isUserOnline = (userId) => {
  return onlineUsers.has(userId);
};

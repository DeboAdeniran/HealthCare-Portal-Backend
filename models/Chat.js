// models/Chat.js (ensure these methods exist)
const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    chat: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Chat",
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    senderRole: {
      type: String,
      enum: ["patient", "doctor"],
      required: true,
    },
    content: {
      type: String,
      required: [true, "Message content is required"],
      trim: true,
    },
    type: {
      type: String,
      enum: ["text", "image", "file"],
      default: "text",
    },
    attachment: {
      url: String,
      publicId: String,
      fileName: String,
      fileType: String,
      fileSize: Number,
    },
    status: {
      type: String,
      enum: ["sent", "delivered", "read"],
      default: "sent",
    },
    readAt: Date,
  },
  {
    timestamps: true,
  },
);

messageSchema.index({ chat: 1, createdAt: -1 });
messageSchema.index({ sender: 1 });

const chatSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },
    lastMessage: {
      content: String,
      sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
      timestamp: Date,
    },
    unreadCount: {
      patient: {
        type: Number,
        default: 0,
      },
      doctor: {
        type: Number,
        default: 0,
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

chatSchema.index({ patient: 1 });
chatSchema.index({ doctor: 1 });
chatSchema.index({ patient: 1, doctor: 1 }, { unique: true });

chatSchema.virtual("messages", {
  ref: "Message",
  localField: "_id",
  foreignField: "chat",
});

// Method to update last message
chatSchema.methods.updateLastMessage = async function (message) {
  this.lastMessage = {
    content: message.content,
    sender: message.sender,
    timestamp: message.createdAt,
  };
  await this.save();
};

// Method to increment unread count
chatSchema.methods.incrementUnread = async function (userRole) {
  if (userRole === "patient") {
    this.unreadCount.patient += 1;
  } else {
    this.unreadCount.doctor += 1;
  }
  await this.save();
};

// Method to mark messages as read
chatSchema.methods.markAsRead = async function (userRole) {
  if (userRole === "patient") {
    this.unreadCount.patient = 0;
  } else {
    this.unreadCount.doctor = 0;
  }
  await this.save();
};

const Message = mongoose.model("Message", messageSchema);
const Chat = mongoose.model("Chat", chatSchema);

module.exports = { Message, Chat };

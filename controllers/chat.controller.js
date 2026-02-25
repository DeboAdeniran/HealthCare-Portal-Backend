// controllers/chat.controller.js
const { Chat, Message } = require("../models/Chat");
const Patient = require("../models/Patient");
const Doctor = require("../models/Doctor");
const User = require("../models/User");

// Helper function to verify connection between patient and doctor
const verifyConnection = async (patientId, doctorId) => {
  // Check from patient side
  const patient = await Patient.findById(patientId);
  if (!patient) return false;

  const isConnectedAsPatient = patient.connectedDoctors?.some(
    (conn) =>
      conn.doctor.toString() === doctorId.toString() &&
      conn.status === "accepted",
  );

  // Check from doctor side
  const doctor = await Doctor.findById(doctorId);
  if (!doctor) return false;

  const isConnectedAsDoctor = doctor.patients?.some(
    (p) =>
      p.patient.toString() === patientId.toString() && p.status === "accepted",
  );

  return isConnectedAsPatient && isConnectedAsDoctor;
};

// Helper to get IDs based on user role
const getRoleIds = async (userId, userRole, targetId = null) => {
  if (userRole === "patient") {
    const patient = await Patient.findOne({ user: userId });
    if (!patient) throw new Error("Patient profile not found");

    return {
      patientId: patient._id,
      patientDoc: patient,
      doctorId: targetId ? await getDoctorId(targetId) : null,
    };
  } else {
    const doctor = await Doctor.findOne({ user: userId });
    if (!doctor) throw new Error("Doctor profile not found");

    return {
      doctorId: doctor._id,
      doctorDoc: doctor,
      patientId: targetId ? await getPatientId(targetId) : null,
    };
  }
};

const getDoctorId = async (identifier) => {
  // Try to find by user ID first
  let doctor = await Doctor.findOne({ user: identifier });
  if (!doctor) {
    // Try by doctor document ID
    doctor = await Doctor.findById(identifier);
  }
  return doctor?._id;
};

const getPatientId = async (identifier) => {
  // Try to find by user ID first
  let patient = await Patient.findOne({ user: identifier });
  if (!patient) {
    // Try by patient document ID
    patient = await Patient.findById(identifier);
  }
  return patient?._id;
};

// @desc    Create a new chat
// @route   POST /api/chats
// @access  Private
exports.createChat = async (req, res, next) => {
  try {
    let patientId, doctorId;

    if (req.user.role === "patient") {
      // Patient starting chat with doctor
      const patient = await Patient.findOne({ user: req.user.id });
      if (!patient) {
        return res.status(404).json({
          success: false,
          message: "Patient profile not found",
        });
      }
      patientId = patient._id;

      // Get doctor ID (can be user ID or doctor document ID)
      const doctorObj = await Doctor.findOne({
        user: req.body.doctorId,
      }).populate("user");
      if (!doctorObj) {
        return res.status(404).json({
          success: false,
          message: "Doctor not found",
        });
      }
      doctorId = doctorObj._id;

      // VERIFY CONNECTION: Check if patient is connected to this doctor
      const isConnected = patient.connectedDoctors?.some(
        (conn) =>
          conn.doctor.toString() === doctorId.toString() &&
          conn.status === "accepted",
      );

      if (!isConnected) {
        return res.status(403).json({
          success: false,
          message:
            "You can only chat with doctors you are connected with. Please book an appointment first.",
        });
      }
    } else if (req.user.role === "doctor") {
      // Doctor starting chat with patient
      const doctor = await Doctor.findOne({ user: req.user.id });
      if (!doctor) {
        return res.status(404).json({
          success: false,
          message: "Doctor profile not found",
        });
      }
      doctorId = doctor._id;

      // Get patient ID (can be user ID or patient document ID)
      const patientObj = await Patient.findOne({
        user: req.body.patientId,
      }).populate("user");
      if (!patientObj) {
        return res.status(404).json({
          success: false,
          message: "Patient not found",
        });
      }
      patientId = patientObj._id;

      // VERIFY CONNECTION: Check if doctor has this patient in their list
      const isConnected = doctor.patients?.some(
        (p) =>
          p.patient.toString() === patientId.toString() &&
          p.status === "accepted",
      );

      if (!isConnected) {
        return res.status(403).json({
          success: false,
          message:
            "You can only chat with patients whose appointments you have accepted.",
        });
      }
    }

    // Check if chat already exists
    let chat = await Chat.findOne({
      patient: patientId,
      doctor: doctorId,
    }).populate([
      { path: "patient", populate: { path: "user" } },
      { path: "doctor", populate: { path: "user" } },
    ]);

    if (chat) {
      return res.status(200).json({
        success: true,
        data: chat,
        message: "Chat already exists",
      });
    }

    // Create new chat
    chat = await Chat.create({
      patient: patientId,
      doctor: doctorId,
    });

    // Populate the chat data
    await chat.populate([
      { path: "patient", populate: { path: "user" } },
      { path: "doctor", populate: { path: "user" } },
    ]);

    res.status(201).json({
      success: true,
      data: chat,
    });
  } catch (error) {
    console.error("Create chat error:", error);
    next(error);
  }
};

// @desc    Get all chats for current user
// @route   GET /api/chats
// @access  Private
exports.getChats = async (req, res, next) => {
  try {
    let chats;

    if (req.user.role === "patient") {
      const patient = await Patient.findOne({ user: req.user.id });
      if (!patient) {
        return res.status(404).json({
          success: false,
          message: "Patient profile not found",
        });
      }

      chats = await Chat.find({ patient: patient._id })
        .populate({
          path: "doctor",
          populate: { path: "user", select: "fullName email profileImage" },
        })
        .populate({
          path: "patient",
          populate: { path: "user", select: "fullName email profileImage" },
        })
        .sort({ updatedAt: -1 });
    } else {
      const doctor = await Doctor.findOne({ user: req.user.id });
      if (!doctor) {
        return res.status(404).json({
          success: false,
          message: "Doctor profile not found",
        });
      }

      chats = await Chat.find({ doctor: doctor._id })
        .populate({
          path: "doctor",
          populate: { path: "user", select: "fullName email profileImage" },
        })
        .populate({
          path: "patient",
          populate: { path: "user", select: "fullName email profileImage" },
        })
        .sort({ updatedAt: -1 });
    }

    // Format chats for frontend
    const formattedChats = chats.map((chat) => {
      const isPatient = req.user.role === "patient";
      const otherParty = isPatient ? chat.doctor : chat.patient;
      const otherUser = otherParty?.user || {};

      return {
        id: chat._id,
        name: otherUser.fullName || "Unknown",
        avatar: (otherUser.fullName || "U")
          .split(" ")
          .map((n) => n[0])
          .slice(0, 2)
          .join("")
          .toUpperCase(),
        specialty: isPatient ? chat.doctor?.specialty || "Doctor" : "Patient",
        lastMessage: chat.lastMessage?.content || "No messages yet",
        timestamp: chat.lastMessage?.timestamp
          ? new Date(chat.lastMessage.timestamp).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })
          : new Date(chat.updatedAt).toLocaleDateString(),
        unread: isPatient
          ? chat.unreadCount?.patient || 0
          : chat.unreadCount?.doctor || 0,
        online: false, // Would need socket connection for real online status
        chatData: chat,
      };
    });

    res.status(200).json({
      success: true,
      data: formattedChats,
    });
  } catch (error) {
    console.error("Get chats error:", error);
    next(error);
  }
};

// @desc    Get single chat by ID
// @route   GET /api/chats/:id
// @access  Private
exports.getChat = async (req, res, next) => {
  try {
    const chat = await Chat.findById(req.params.id)
      .populate({
        path: "doctor",
        populate: { path: "user", select: "fullName email profileImage" },
      })
      .populate({
        path: "patient",
        populate: { path: "user", select: "fullName email profileImage" },
      });

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: "Chat not found",
      });
    }

    // Verify user is part of this chat
    const isPatient = req.user.role === "patient";
    const userProfile = isPatient
      ? await Patient.findOne({ user: req.user.id })
      : await Doctor.findOne({ user: req.user.id });

    if (!userProfile) {
      return res.status(403).json({
        success: false,
        message: "User profile not found",
      });
    }

    const isAuthorized = isPatient
      ? chat.patient._id.toString() === userProfile._id.toString()
      : chat.doctor._id.toString() === userProfile._id.toString();

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to view this chat",
      });
    }

    // Verify connection still exists
    const isConnected = await verifyConnection(
      chat.patient._id,
      chat.doctor._id,
    );

    if (!isConnected) {
      return res.status(403).json({
        success: false,
        message:
          "You are no longer connected with this user. Chat has been disabled.",
        connectionLost: true,
      });
    }

    res.status(200).json({
      success: true,
      data: chat,
    });
  } catch (error) {
    console.error("Get chat error:", error);
    next(error);
  }
};

// @desc    Get messages for a chat
// @route   GET /api/chats/:id/messages
// @access  Private
exports.getMessages = async (req, res, next) => {
  try {
    const { page = 1, limit = 50 } = req.query;

    // First verify user has access to this chat
    const chat = await Chat.findById(req.params.id);
    if (!chat) {
      return res.status(404).json({
        success: false,
        message: "Chat not found",
      });
    }

    // Verify user is part of this chat
    const isPatient = req.user.role === "patient";
    const userProfile = isPatient
      ? await Patient.findOne({ user: req.user.id })
      : await Doctor.findOne({ user: req.user.id });

    if (!userProfile) {
      return res.status(403).json({
        success: false,
        message: "User profile not found",
      });
    }

    const isAuthorized = isPatient
      ? chat.patient.toString() === userProfile._id.toString()
      : chat.doctor.toString() === userProfile._id.toString();

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to view these messages",
      });
    }

    // Verify connection still exists
    const isConnected = await verifyConnection(chat.patient, chat.doctor);

    if (!isConnected) {
      return res.status(403).json({
        success: false,
        message:
          "You are no longer connected with this user. Chat has been disabled.",
        connectionLost: true,
      });
    }

    // Get messages
    const messages = await Message.find({ chat: req.params.id })
      .populate("sender", "fullName profileImage role")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Message.countDocuments({ chat: req.params.id });

    // Mark messages as read
    await chat.markAsRead(req.user.role);

    res.status(200).json({
      success: true,
      count: messages.length,
      total: count,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      data: messages.reverse(), // Return in chronological order
    });
  } catch (error) {
    console.error("Get messages error:", error);
    next(error);
  }
};

// @desc    Send a message
// @route   POST /api/chats/:id/messages
// @access  Private
exports.sendMessage = async (req, res, next) => {
  try {
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message content is required",
      });
    }

    // Verify chat exists and user has access
    const chat = await Chat.findById(req.params.id);
    if (!chat) {
      return res.status(404).json({
        success: false,
        message: "Chat not found",
      });
    }

    // Verify user is part of this chat
    const isPatient = req.user.role === "patient";
    const userProfile = isPatient
      ? await Patient.findOne({ user: req.user.id })
      : await Doctor.findOne({ user: req.user.id });

    if (!userProfile) {
      return res.status(403).json({
        success: false,
        message: "User profile not found",
      });
    }

    const isAuthorized = isPatient
      ? chat.patient.toString() === userProfile._id.toString()
      : chat.doctor.toString() === userProfile._id.toString();

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to send messages in this chat",
      });
    }

    // CRITICAL: Verify connection still exists before allowing message
    const isConnected = await verifyConnection(chat.patient, chat.doctor);

    if (!isConnected) {
      return res.status(403).json({
        success: false,
        message:
          "You are no longer connected with this user. Cannot send messages.",
      });
    }

    // Create message
    const message = await Message.create({
      chat: req.params.id,
      sender: req.user.id,
      senderRole: req.user.role,
      content: content.trim(),
      type: "text",
      status: "sent",
    });

    // Populate sender info
    await message.populate("sender", "fullName profileImage role");

    // Update chat's last message
    await chat.updateLastMessage(message);

    // Increment unread count for the other party
    await chat.incrementUnread(
      req.user.role === "patient" ? "doctor" : "patient",
    );

    // Emit socket event for real-time updates
    const io = req.app.get("io");
    const recipientId = isPatient ? chat.doctor : chat.patient;
    const recipientUser = isPatient
      ? await Doctor.findById(recipientId).populate("user")
      : await Patient.findById(recipientId).populate("user");

    if (recipientUser?.user?._id) {
      io.to(`user_${recipientUser.user._id}`).emit("new-message", {
        chatId: chat._id,
        message,
        sender: req.user,
      });
    }

    res.status(201).json({
      success: true,
      data: message,
    });
  } catch (error) {
    console.error("Send message error:", error);
    next(error);
  }
};

// @desc    Mark messages as read
// @route   PUT /api/chats/:id/read
// @access  Private
exports.markAsRead = async (req, res, next) => {
  try {
    const chat = await Chat.findById(req.params.id);

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: "Chat not found",
      });
    }

    // Verify user is part of this chat
    const isPatient = req.user.role === "patient";
    const userProfile = isPatient
      ? await Patient.findOne({ user: req.user.id })
      : await Doctor.findOne({ user: req.user.id });

    if (!userProfile) {
      return res.status(403).json({
        success: false,
        message: "User profile not found",
      });
    }

    const isAuthorized = isPatient
      ? chat.patient.toString() === userProfile._id.toString()
      : chat.doctor.toString() === userProfile._id.toString();

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: "Not authorized",
      });
    }

    // Mark messages as read in the database
    await Message.updateMany(
      {
        chat: req.params.id,
        sender: { $ne: req.user.id },
        status: { $ne: "read" },
      },
      {
        status: "read",
        readAt: Date.now(),
      },
    );

    // Reset unread count
    await chat.markAsRead(req.user.role);

    res.status(200).json({
      success: true,
      message: "Messages marked as read",
    });
  } catch (error) {
    console.error("Mark as read error:", error);
    next(error);
  }
};

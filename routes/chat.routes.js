const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth");
const {
  getChats,
  getChat,
  getMessages,
  sendMessage,
  markAsRead,
  createChat,
} = require("../controllers/chat.controller");

router.post("/", protect, createChat);
router.get("/", protect, getChats);
router.get("/:id", protect, getChat);
router.get("/:id/messages", protect, getMessages);
router.post("/:id/messages", protect, sendMessage);
router.put("/:id/read", protect, markAsRead);

module.exports = router;

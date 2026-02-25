const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/auth");
const {
  addProgress,
  getProgress,
  getProgressByType,
  getLatestReadings,
  getAverage,
  deleteProgress,
} = require("../controllers/progress.controller");

router.post("/", protect, authorize("patient"), addProgress);
router.get("/", protect, getProgress);
router.get("/latest", protect, getLatestReadings);
router.get("/average/:type", protect, getAverage);
router.get("/:type", protect, getProgressByType);

router.delete("/:id", protect, authorize("patient"), deleteProgress);

module.exports = router;

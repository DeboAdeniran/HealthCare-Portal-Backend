const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/auth");
const {
  createAppointment,
  getAppointments,
  getAppointment,
  acceptAppointment,
  rejectAppointment,
  cancelAppointment,
  completeAppointment,
  getAppointmentsByPatient,
} = require("../controllers/appointment.controller");

router
  .route("/")
  .get(protect, getAppointments)
  .post(protect, authorize("patient"), createAppointment);

router.route("/:id").get(protect, getAppointment);

router.put("/:id/accept", protect, authorize("doctor"), acceptAppointment);
router.put("/:id/reject", protect, authorize("doctor"), rejectAppointment);
router.put("/:id/cancel", protect, cancelAppointment);
router.put("/:id/complete", protect, authorize("doctor"), completeAppointment);
router.get(
  "/patient/:patientId",
  protect,
  authorize("doctor"),
  getAppointmentsByPatient,
);

module.exports = router;

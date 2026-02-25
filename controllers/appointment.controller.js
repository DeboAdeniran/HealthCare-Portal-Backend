const Appointment = require("../models/Appointment");
const Patient = require("../models/Patient");
const Doctor = require("../models/Doctor");
const Notification = require("../models/Notification");
const { sendEmail, templates } = require("../utils/emailService");
const User = require("../models/User");

// Helper: find doctor by User ID OR Doctor document _id
const findDoctorByParam = async (id) => {
  let doctor = await Doctor.findOne({ user: id }).populate("user");
  if (!doctor) {
    doctor = await Doctor.findById(id).populate("user");
  }
  return doctor;
};

// @desc    Create appointment request
// @route   POST /api/appointments
// @access  Private (Patient only)
exports.createAppointment = async (req, res, next) => {
  try {
    const { doctorId, appointmentDate, appointmentTime, symptoms, type } =
      req.body;

    const patient = await Patient.findOne({ user: req.user.id });
    if (!patient) {
      return res
        .status(404)
        .json({ success: false, message: "Patient profile not found" });
    }

    const doctor = await findDoctorByParam(doctorId);
    if (!doctor) {
      return res
        .status(404)
        .json({ success: false, message: "Doctor not found" });
    }

    const appointment = await Appointment.create({
      patient: patient._id,
      doctor: doctor._id,
      appointmentDate,
      appointmentTime,
      symptoms,
      type: type || "consultation",
    });

    await appointment.populate([
      { path: "patient", populate: { path: "user" } },
      { path: "doctor", populate: { path: "user" } },
    ]);

    // Notify doctor
    await Notification.createNotification({
      recipient: doctor.user._id,
      recipientRole: "doctor",
      sender: req.user.id,
      type: "appointment-request",
      title: "New Appointment Request",
      message: `${req.user.fullName} has requested an appointment`,
      relatedModel: "Appointment",
      relatedId: appointment._id,
      link: `/dashboard/patient-profile/${patient._id}`,
      priority: "high",
    });

    // Email doctor
    try {
      const formattedDate = new Date(appointmentDate).toLocaleDateString();
      const emailTemplate = templates.appointmentRequest(
        doctor.user.fullName,
        req.user.fullName,
        formattedDate,
        appointmentTime,
      );
      await sendEmail({ email: doctor.user.email, ...emailTemplate });
    } catch (emailError) {
      console.error("Appointment request email failed:", emailError);
    }

    const io = req.app.get("io");
    io.to(`user_${doctor.user._id}`).emit("new-appointment-request", {
      appointment,
      patient: req.user,
    });

    res.status(201).json({ success: true, data: appointment });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all appointments
// @route   GET /api/appointments
// @access  Private
exports.getAppointments = async (req, res, next) => {
  try {
    const { status, startDate, endDate, page = 1, limit = 10 } = req.query;

    let query = {};

    if (req.user.role === "patient") {
      const patient = await Patient.findOne({ user: req.user.id });
      query.patient = patient._id;
    } else {
      const doctor = await Doctor.findOne({ user: req.user.id });
      query.doctor = doctor._id;
    }

    if (status) query.status = status;

    if (startDate || endDate) {
      query.appointmentDate = {};
      if (startDate) query.appointmentDate.$gte = new Date(startDate);
      if (endDate) query.appointmentDate.$lte = new Date(endDate);
    }

    const appointments = await Appointment.find(query)
      .populate("patient", "user")
      .populate("doctor", "user specialty")
      .sort({ appointmentDate: -1, appointmentTime: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Appointment.countDocuments(query);

    res.status(200).json({
      success: true,
      count: appointments.length,
      total: count,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      data: appointments,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single appointment
// @route   GET /api/appointments/:id
// @access  Private
exports.getAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate("patient", "user")
      .populate("doctor", "user specialty");

    if (!appointment) {
      return res
        .status(404)
        .json({ success: false, message: "Appointment not found" });
    }

    const isPatient = req.user.role === "patient";
    const patient = isPatient
      ? await Patient.findOne({ user: req.user.id })
      : null;
    const doctor = !isPatient
      ? await Doctor.findOne({ user: req.user.id })
      : null;

    const isAuthorized =
      (isPatient &&
        appointment.patient._id.toString() === patient._id.toString()) ||
      (!isPatient &&
        appointment.doctor._id.toString() === doctor._id.toString());

    if (!isAuthorized) {
      return res
        .status(403)
        .json({
          success: false,
          message: "Not authorized to view this appointment",
        });
    }

    res.status(200).json({ success: true, data: appointment });
  } catch (error) {
    next(error);
  }
};

// @desc    Accept appointment
// @route   PUT /api/appointments/:id/accept
// @access  Private (Doctor only)
exports.acceptAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate("patient", "user")
      .populate("doctor", "user specialty");

    if (!appointment) {
      return res
        .status(404)
        .json({ success: false, message: "Appointment not found" });
    }

    const doctor = await Doctor.findOne({ user: req.user.id });
    if (appointment.doctor._id.toString() !== doctor._id.toString()) {
      return res
        .status(403)
        .json({ success: false, message: "Not authorized" });
    }

    if (appointment.status !== "pending") {
      return res
        .status(400)
        .json({
          success: false,
          message: "Appointment has already been processed",
        });
    }

    appointment.status = "accepted";
    appointment.acceptedAt = Date.now();
    await appointment.save();

    // Update patient's connected doctors
    const patient = await Patient.findById(appointment.patient._id);
    const existingConnection = patient.connectedDoctors.find(
      (conn) => conn.doctor.toString() === doctor._id.toString(),
    );

    if (!existingConnection) {
      patient.connectedDoctors.push({
        doctor: doctor._id,
        status: "accepted",
        acceptedAt: Date.now(),
      });
      await patient.save();
    } else if (existingConnection.status !== "accepted") {
      existingConnection.status = "accepted";
      existingConnection.acceptedAt = Date.now();
      await patient.save();
    }

    // Update doctor's patients list
    const existingPatient = doctor.patients.find(
      (p) => p.patient.toString() === patient._id.toString(),
    );
    if (!existingPatient) {
      doctor.patients.push({
        patient: patient._id,
        status: "accepted",
        acceptedAt: Date.now(),
      });
      await doctor.save();
    }

    // Notify patient
    await Notification.createNotification({
      recipient: appointment.patient.user._id,
      recipientRole: "patient",
      sender: req.user.id,
      type: "appointment-accepted",
      title: "Appointment Confirmed",
      message: `Dr. ${req.user.fullName} has accepted your appointment request`,
      relatedModel: "Appointment",
      relatedId: appointment._id,
      link: `/dashboard/appointments/${appointment._id}`,
      priority: "high",
    });

    // Email patient
    try {
      const formattedDate = new Date(
        appointment.appointmentDate,
      ).toLocaleDateString();
      const patientUser = await User.findById(appointment.patient.user);
      const emailTemplate = templates.appointmentAccepted(
        patientUser.fullName,
        req.user.fullName,
        formattedDate,
        appointment.appointmentTime,
      );
      await sendEmail({ email: patientUser.email, ...emailTemplate });
    } catch (emailError) {
      console.error("Acceptance email failed:", emailError);
    }

    const io = req.app.get("io");
    io.to(`user_${appointment.patient.user}`).emit("appointment-accepted", {
      appointment,
    });

    res.status(200).json({ success: true, data: appointment });
  } catch (error) {
    next(error);
  }
};

// @desc    Reject appointment
// @route   PUT /api/appointments/:id/reject
// @access  Private (Doctor only)
exports.rejectAppointment = async (req, res, next) => {
  try {
    const { rejectionReason } = req.body;

    const appointment = await Appointment.findById(req.params.id)
      .populate("patient", "user")
      .populate("doctor", "user");

    if (!appointment) {
      return res
        .status(404)
        .json({ success: false, message: "Appointment not found" });
    }

    const doctor = await Doctor.findOne({ user: req.user.id });
    if (appointment.doctor._id.toString() !== doctor._id.toString()) {
      return res
        .status(403)
        .json({ success: false, message: "Not authorized" });
    }

    if (appointment.status !== "pending") {
      return res
        .status(400)
        .json({
          success: false,
          message: "Appointment has already been processed",
        });
    }

    appointment.status = "rejected";
    appointment.rejectionReason = rejectionReason;
    appointment.rejectedAt = Date.now();
    await appointment.save();

    // Notify patient
    await Notification.createNotification({
      recipient: appointment.patient.user._id,
      recipientRole: "patient",
      sender: req.user.id,
      type: "appointment-rejected",
      title: "Appointment Request Declined",
      message: `Dr. ${req.user.fullName} could not accept your appointment request`,
      relatedModel: "Appointment",
      relatedId: appointment._id,
      priority: "medium",
    });

    // ✅ NEW: Email patient on rejection
    try {
      const formattedDate = new Date(
        appointment.appointmentDate,
      ).toLocaleDateString();
      const patientUser = await User.findById(appointment.patient.user);
      const emailTemplate = templates.appointmentRejected(
        patientUser.fullName,
        req.user.fullName,
        formattedDate,
        appointment.appointmentTime,
        rejectionReason,
      );
      await sendEmail({ email: patientUser.email, ...emailTemplate });
    } catch (emailError) {
      console.error("Rejection email failed:", emailError);
    }

    const io = req.app.get("io");
    io.to(`user_${appointment.patient.user}`).emit("appointment-rejected", {
      appointment,
    });

    res.status(200).json({ success: true, data: appointment });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel appointment
// @route   PUT /api/appointments/:id/cancel
// @access  Private
exports.cancelAppointment = async (req, res, next) => {
  try {
    const { cancellationReason } = req.body;

    const appointment = await Appointment.findById(req.params.id)
      .populate("patient", "user")
      .populate("doctor", "user");

    if (!appointment) {
      return res
        .status(404)
        .json({ success: false, message: "Appointment not found" });
    }

    const isPatient = req.user.role === "patient";
    const patient = isPatient
      ? await Patient.findOne({ user: req.user.id })
      : null;
    const doctor = !isPatient
      ? await Doctor.findOne({ user: req.user.id })
      : null;

    const isAuthorized =
      (isPatient &&
        appointment.patient._id.toString() === patient._id.toString()) ||
      (!isPatient &&
        appointment.doctor._id.toString() === doctor._id.toString());

    if (!isAuthorized) {
      return res
        .status(403)
        .json({ success: false, message: "Not authorized" });
    }

    if (
      appointment.status === "completed" ||
      appointment.status === "cancelled"
    ) {
      return res
        .status(400)
        .json({
          success: false,
          message: `Appointment is already ${appointment.status}`,
        });
    }

    appointment.status = "cancelled";
    appointment.cancellationReason = cancellationReason;
    appointment.cancelledAt = Date.now();
    appointment.cancelledBy = req.user.role;
    await appointment.save();

    const recipientUserId = isPatient
      ? appointment.doctor.user._id
      : appointment.patient.user._id;
    const recipientRole = isPatient ? "doctor" : "patient";

    // Notify the other party
    await Notification.createNotification({
      recipient: recipientUserId,
      recipientRole,
      sender: req.user.id,
      type: "appointment-cancelled",
      title: "Appointment Cancelled",
      message: `${req.user.fullName} has cancelled the appointment`,
      relatedModel: "Appointment",
      relatedId: appointment._id,
      priority: "high",
    });

    // ✅ NEW: Email the other party on cancellation
    try {
      const formattedDate = new Date(
        appointment.appointmentDate,
      ).toLocaleDateString();
      const recipientUser = await User.findById(recipientUserId);
      const emailTemplate = templates.appointmentCancelled(
        recipientUser.fullName,
        req.user.fullName,
        formattedDate,
        appointment.appointmentTime,
        cancellationReason,
      );
      await sendEmail({ email: recipientUser.email, ...emailTemplate });
    } catch (emailError) {
      console.error("Cancellation email failed:", emailError);
    }

    const io = req.app.get("io");
    io.to(`user_${recipientUserId}`).emit("appointment-cancelled", {
      appointment,
    });

    res.status(200).json({ success: true, data: appointment });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark appointment as completed
// @route   PUT /api/appointments/:id/complete
// @access  Private (Doctor only)
exports.completeAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res
        .status(404)
        .json({ success: false, message: "Appointment not found" });
    }

    const doctor = await Doctor.findOne({ user: req.user.id });
    if (appointment.doctor.toString() !== doctor._id.toString()) {
      return res
        .status(403)
        .json({ success: false, message: "Not authorized" });
    }

    appointment.status = "completed";
    appointment.completedAt = Date.now();
    await appointment.save();

    res.status(200).json({ success: true, data: appointment });
  } catch (error) {
    next(error);
  }
};

// @desc    Get appointments by patient ID (for doctors)
// @route   GET /api/appointments/patient/:patientId
// @access  Private (Doctor only)
exports.getAppointmentsByPatient = async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const { status, limit = 50 } = req.query;

    const doctor = await Doctor.findOne({ user: req.user.id });
    if (!doctor) {
      return res
        .status(403)
        .json({ success: false, message: "Doctor profile not found" });
    }

    let patient = await Patient.findOne({ user: patientId });
    if (!patient) patient = await Patient.findById(patientId);

    if (!patient) {
      return res
        .status(404)
        .json({ success: false, message: "Patient not found" });
    }

    const isConnected = patient.connectedDoctors?.some(
      (conn) =>
        conn.doctor.toString() === doctor._id.toString() &&
        conn.status === "accepted",
    );

    if (!isConnected) {
      return res
        .status(403)
        .json({ success: false, message: "Not connected to this patient" });
    }

    let query = { patient: patient._id };
    if (status) query.status = status;

    const appointments = await Appointment.find(query)
      .populate("doctor", "user specialty")
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    res
      .status(200)
      .json({ success: true, count: appointments.length, data: appointments });
  } catch (error) {
    console.error("Error in getAppointmentsByPatient:", error);
    next(error);
  }
};

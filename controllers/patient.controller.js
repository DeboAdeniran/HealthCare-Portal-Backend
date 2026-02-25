const Patient = require("../models/Patient");
const User = require("../models/User");
const Doctor = require("../models/Doctor");

exports.getPatients = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ user: req.user.id });
    if (!doctor) {
      return res
        .status(403)
        .json({ success: false, message: "Only doctors can access this" });
    }

    const { page = 1, limit = 10 } = req.query;

    const patients = await Patient.find({
      "connectedDoctors.doctor": doctor._id,
      "connectedDoctors.status": "accepted",
    })
      .populate("user", "fullName email phone profileImage")
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const count = await Patient.countDocuments({
      "connectedDoctors.doctor": doctor._id,
      "connectedDoctors.status": "accepted",
    });

    res.status(200).json({
      success: true,
      count: patients.length,
      total: count,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      data: patients,
    });
  } catch (error) {
    next(error);
  }
};

exports.getPatient = async (req, res, next) => {
  try {
    const patient = await Patient.findOne({ user: req.params.id }) // ✅ FIXED
      .populate("user", "fullName email phone profileImage")
      .populate("connectedDoctors.doctor");

    if (!patient) {
      return res
        .status(404)
        .json({ success: false, message: "Patient not found" });
    }

    if (
      req.user.role === "patient" &&
      patient.user._id.toString() !== req.user.id
    ) {
      return res
        .status(403)
        .json({ success: false, message: "Not authorized" });
    }

    if (req.user.role === "doctor") {
      const doctor = await Doctor.findOne({ user: req.user.id });
      const isConnected = patient.connectedDoctors.some(
        (conn) =>
          conn.doctor.toString() === doctor._id.toString() &&
          conn.status === "accepted",
      );
      if (!isConnected) {
        return res
          .status(403)
          .json({ success: false, message: "Not connected to this patient" });
      }
    }

    res.status(200).json({ success: true, data: patient });
  } catch (error) {
    next(error);
  }
};

exports.updatePatient = async (req, res, next) => {
  try {
    console.log("Looking for patient with ID:", req.params.id);
    console.log("Logged in user:", req.user.id);

    // Try to find by user ID first (since that's what your original code expects)
    let patient = await Patient.findOne({ user: req.params.id });

    // If not found by user ID, try finding by patient document ID
    if (!patient) {
      patient = await Patient.findById(req.params.id);
    }

    console.log("Found patient:", patient);

    if (!patient) {
      return res
        .status(404)
        .json({ success: false, message: "Patient not found" });
    }

    // Check authorization - the patient can only update their own record
    if (patient.user.toString() !== req.user.id) {
      return res
        .status(403)
        .json({ success: false, message: "Not authorized" });
    }

    // Update the patient - use the patient's _id for the update
    const updatedPatient = await Patient.findByIdAndUpdate(
      patient._id, // Always use the patient document ID for the update
      req.body,
      { new: true, runValidators: true },
    ).populate("user");

    res.status(200).json({ success: true, data: updatedPatient });
  } catch (error) {
    console.error("Update patient error:", error);
    next(error);
  }
};

exports.addMedicalHistory = async (req, res, next) => {
  try {
    const patient = await Patient.findOne({ user: req.params.id }); // ✅ FIXED
    if (!patient) {
      return res
        .status(404)
        .json({ success: false, message: "Patient not found" });
    }

    if (
      req.user.role === "patient" &&
      patient.user.toString() !== req.user.id
    ) {
      return res
        .status(403)
        .json({ success: false, message: "Not authorized" });
    }

    patient.medicalHistory.push(req.body);
    await patient.save();

    res.status(200).json({ success: true, data: patient });
  } catch (error) {
    next(error);
  }
};

exports.getConnectedDoctors = async (req, res, next) => {
  try {
    const patient = await Patient.findOne({ user: req.params.id }).populate({
      // ✅ FIXED
      path: "connectedDoctors.doctor",
      populate: { path: "user", select: "fullName email profileImage" },
    });

    if (!patient) {
      return res
        .status(404)
        .json({ success: false, message: "Patient not found" });
    }

    if (patient.user.toString() !== req.user.id) {
      return res
        .status(403)
        .json({ success: false, message: "Not authorized" });
    }

    res.status(200).json({
      success: true,
      data: patient.connectedDoctors,
    });
  } catch (error) {
    next(error);
  }
};

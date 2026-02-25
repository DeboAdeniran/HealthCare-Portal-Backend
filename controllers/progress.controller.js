const Progress = require("../models/Progress");
const Patient = require("../models/Patient");
const Doctor = require("../models/Doctor");

exports.addProgress = async (req, res, next) => {
  try {
    const patient = await Patient.findOne({ user: req.user.id });
    if (!patient) {
      return res
        .status(403)
        .json({ success: false, message: "Only patients can log progress" });
    }
    const progress = await Progress.create({
      ...req.body,
      patient: patient._id,
      enteredBy: req.user.role,
    });
    res.status(201).json({ success: true, data: progress });
  } catch (error) {
    next(error);
  }
};

exports.getProgress = async (req, res, next) => {
  try {
    const { page = 1, limit = 50, patientId } = req.query;

    let targetPatientId;

    if (req.user.role === "doctor") {
      // Doctor must provide a patientId to view a patient's progress
      if (!patientId) {
        return res.status(400).json({
          success: false,
          message: "patientId query param is required for doctors",
        });
      }

      // Verify the doctor is connected to this patient
      const doctor = await Doctor.findOne({ user: req.user.id });
      if (!doctor) {
        return res
          .status(403)
          .json({ success: false, message: "Doctor profile not found" });
      }

      // IMPORTANT FIX: Find the patient document by their USER ID (what the frontend sends)
      // The patientId from frontend is the user._id, not the patient document _id
      const patient = await Patient.findOne({ user: patientId });

      if (!patient) {
        // Try finding by Patient document _id as fallback (some older code might send this)
        const patientById = await Patient.findById(patientId);
        if (!patientById) {
          return res
            .status(404)
            .json({ success: false, message: "Patient not found" });
        }
        targetPatientId = patientById._id;
      } else {
        // We found the patient by their user ID, use the patient document _id
        targetPatientId = patient._id;
      }

      // Check doctor is connected to this patient
      const isConnected = doctor.patients?.some(
        (p) =>
          p.patient.toString() === targetPatientId.toString() &&
          p.status === "accepted",
      );

      if (!isConnected) {
        return res
          .status(403)
          .json({ success: false, message: "Not connected to this patient" });
      }
    } else {
      // Patient — always fetch their own progress
      const patient = await Patient.findOne({ user: req.user.id });
      if (!patient) {
        return res
          .status(403)
          .json({ success: false, message: "Patient profile not found" });
      }
      targetPatientId = patient._id;
    }

    // Now query Progress with the correct patient document _id
    const progress = await Progress.find({ patient: targetPatientId })
      .sort({ date: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Progress.countDocuments({ patient: targetPatientId });

    res.status(200).json({
      success: true,
      count: progress.length,
      total: count,
      data: progress,
    });
  } catch (error) {
    console.error("Error in getProgress:", error);
    next(error);
  }
};

exports.getProgressByType = async (req, res, next) => {
  try {
    const { patientId } = req.query;
    let targetPatientId;

    if (req.user.role === "doctor") {
      if (!patientId) {
        return res.status(400).json({
          success: false,
          message: "patientId is required for doctors",
        });
      }

      // FIX: Find patient by user ID first
      const patient = await Patient.findOne({ user: patientId });

      if (!patient) {
        // Try finding by Patient document _id as fallback
        const patientById = await Patient.findById(patientId);
        if (!patientById) {
          return res
            .status(404)
            .json({ success: false, message: "Patient not found" });
        }
        targetPatientId = patientById._id;
      } else {
        targetPatientId = patient._id;
      }
    } else {
      const patient = await Patient.findOne({ user: req.user.id });
      if (!patient) {
        return res
          .status(403)
          .json({ success: false, message: "Patient profile not found" });
      }
      targetPatientId = patient._id;
    }

    const progress = await Progress.getByType(targetPatientId, req.params.type);
    res.status(200).json({ success: true, data: progress });
  } catch (error) {
    console.error("Error in getProgressByType:", error);
    next(error);
  }
};

exports.getLatestReadings = async (req, res, next) => {
  try {
    const { patientId } = req.query;
    let targetPatientId;

    if (req.user.role === "doctor") {
      if (!patientId) {
        return res.status(400).json({
          success: false,
          message: "patientId is required for doctors",
        });
      }

      // FIX: Find patient by user ID first
      const patient = await Patient.findOne({ user: patientId });

      if (!patient) {
        // Try finding by Patient document _id as fallback
        const patientById = await Patient.findById(patientId);
        if (!patientById) {
          return res
            .status(404)
            .json({ success: false, message: "Patient not found" });
        }
        targetPatientId = patientById._id;
      } else {
        targetPatientId = patient._id;
      }
    } else {
      const patient = await Patient.findOne({ user: req.user.id });
      if (!patient) {
        return res
          .status(403)
          .json({ success: false, message: "Patient profile not found" });
      }
      targetPatientId = patient._id;
    }

    const latestReadings = await Progress.getLatestReadings(targetPatientId);
    res.status(200).json({ success: true, data: latestReadings });
  } catch (error) {
    console.error("Error in getLatestReadings:", error);
    next(error);
  }
};

exports.getAverage = async (req, res, next) => {
  try {
    const { days = 7, patientId } = req.query;
    let targetPatientId;

    if (req.user.role === "doctor") {
      if (!patientId) {
        return res.status(400).json({
          success: false,
          message: "patientId is required for doctors",
        });
      }

      // FIX: Find patient by user ID first
      const patient = await Patient.findOne({ user: patientId });

      if (!patient) {
        // Try finding by Patient document _id as fallback
        const patientById = await Patient.findById(patientId);
        if (!patientById) {
          return res
            .status(404)
            .json({ success: false, message: "Patient not found" });
        }
        targetPatientId = patientById._id;
      } else {
        targetPatientId = patient._id;
      }
    } else {
      const patient = await Patient.findOne({ user: req.user.id });
      if (!patient) {
        return res
          .status(403)
          .json({ success: false, message: "Patient profile not found" });
      }
      targetPatientId = patient._id;
    }

    const average = await Progress.calculateAverage(
      targetPatientId,
      req.params.type,
      parseInt(days),
    );
    res.status(200).json({ success: true, data: average });
  } catch (error) {
    console.error("Error in getAverage:", error);
    next(error);
  }
};

exports.deleteProgress = async (req, res, next) => {
  try {
    const patient = await Patient.findOne({ user: req.user.id });
    const progress = await Progress.findById(req.params.id);

    if (!progress) {
      return res
        .status(404)
        .json({ success: false, message: "Progress record not found" });
    }

    // Only the patient who owns it can delete
    if (!patient || progress.patient.toString() !== patient._id.toString()) {
      return res
        .status(403)
        .json({ success: false, message: "Not authorized" });
    }

    await progress.deleteOne();
    res.status(200).json({ success: true, message: "Progress record deleted" });
  } catch (error) {
    next(error);
  }
};

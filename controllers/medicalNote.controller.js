const MedicalNote = require("../models/MedicalNote");
const Patient = require("../models/Patient");
const Doctor = require("../models/Doctor");
const Notification = require("../models/Notification");
const { sendEmail, templates } = require("../utils/emailService");
const User = require("../models/User");

exports.createMedicalNote = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ user: req.user.id });
    const medicalNote = await MedicalNote.create({
      ...req.body,
      doctor: doctor._id,
    });

    await medicalNote.populate([
      { path: "patient", populate: { path: "user" } },
      { path: "doctor", populate: { path: "user" } },
    ]);

    // Notify patient
    await Notification.createNotification({
      recipient: medicalNote.patient.user._id,
      recipientRole: "patient",
      sender: req.user.id,
      type: "new-medical-note",
      title: "New Medical Note",
      message: `Dr. ${req.user.fullName} has added a new medical note: ${medicalNote.title}`,
      relatedModel: "MedicalNote",
      relatedId: medicalNote._id,
      link: `/dashboard/medical-notes`,
      priority: "medium",
    });

    // Email patient
    try {
      const patientUser = await User.findById(medicalNote.patient.user);
      const emailTemplate = templates.newMedicalNote(
        patientUser.fullName,
        req.user.fullName,
        medicalNote.title,
      );
      await sendEmail({ email: patientUser.email, ...emailTemplate });
    } catch (emailError) {
      console.error("Medical note email failed:", emailError);
    }

    // Socket event
    const io = req.app.get("io");
    io.to(`user_${medicalNote.patient.user._id}`).emit("new-medical-note", {
      medicalNote,
    });

    res.status(201).json({ success: true, data: medicalNote });
  } catch (error) {
    next(error);
  }
};

exports.getMedicalNotes = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    let query = {};

    if (req.user.role === "patient") {
      const patient = await Patient.findOne({ user: req.user.id });
      query.patient = patient._id;
    } else {
      const doctor = await Doctor.findOne({ user: req.user.id });
      query.doctor = doctor._id;
    }

    const notes = await MedicalNote.find(query)
      .populate("patient doctor")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await MedicalNote.countDocuments(query);
    res
      .status(200)
      .json({ success: true, count: notes.length, total: count, data: notes });
  } catch (error) {
    next(error);
  }
};

exports.getMedicalNote = async (req, res, next) => {
  try {
    const note = await MedicalNote.findById(req.params.id).populate(
      "patient doctor",
    );
    if (!note)
      return res
        .status(404)
        .json({ success: false, message: "Note not found" });
    res.status(200).json({ success: true, data: note });
  } catch (error) {
    next(error);
  }
};

exports.updateMedicalNote = async (req, res, next) => {
  try {
    const note = await MedicalNote.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!note)
      return res
        .status(404)
        .json({ success: false, message: "Note not found" });
    res.status(200).json({ success: true, data: note });
  } catch (error) {
    next(error);
  }
};

exports.deleteMedicalNote = async (req, res, next) => {
  try {
    const note = await MedicalNote.findByIdAndDelete(req.params.id);
    if (!note)
      return res
        .status(404)
        .json({ success: false, message: "Note not found" });
    res.status(200).json({ success: true, message: "Note deleted" });
  } catch (error) {
    next(error);
  }
};

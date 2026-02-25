const LifestylePlan = require("../models/LifestylePlan");
const Patient = require("../models/Patient");
const Doctor = require("../models/Doctor");
const Notification = require("../models/Notification");
const { sendEmail, templates } = require("../utils/emailService");
const User = require("../models/User");

exports.createLifestylePlan = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ user: req.user.id });
    const plan = await LifestylePlan.create({
      ...req.body,
      doctor: doctor._id,
    });

    await plan.populate([
      { path: "patient", populate: { path: "user" } },
      { path: "doctor", populate: { path: "user" } },
    ]);

    // Notify patient
    await Notification.createNotification({
      recipient: plan.patient.user._id,
      recipientRole: "patient",
      sender: req.user.id,
      type: "new-lifestyle-plan",
      title: "New Lifestyle Plan",
      message: `Dr. ${req.user.fullName} has created a new lifestyle plan for you: ${plan.title}`,
      relatedModel: "LifestylePlan",
      relatedId: plan._id,
      link: `/dashboard/lifestyle-plans`,
      priority: "medium",
    });

    // Email patient
    try {
      const patientUser = await User.findById(plan.patient.user);
      const emailTemplate = templates.newLifestylePlan(
        patientUser.fullName,
        req.user.fullName,
        plan.title,
      );
      await sendEmail({ email: patientUser.email, ...emailTemplate });
    } catch (emailError) {
      console.error("Lifestyle plan email failed:", emailError);
    }

    // Socket event
    const io = req.app.get("io");
    io.to(`user_${plan.patient.user._id}`).emit("new-lifestyle-plan", { plan });

    res.status(201).json({ success: true, data: plan });
  } catch (error) {
    next(error);
  }
};

exports.getLifestylePlans = async (req, res, next) => {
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

    const plans = await LifestylePlan.find(query)
      .populate("patient doctor")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await LifestylePlan.countDocuments(query);
    res
      .status(200)
      .json({ success: true, count: plans.length, total: count, data: plans });
  } catch (error) {
    next(error);
  }
};

exports.getLifestylePlan = async (req, res, next) => {
  try {
    const plan = await LifestylePlan.findById(req.params.id).populate(
      "patient doctor",
    );
    if (!plan)
      return res
        .status(404)
        .json({ success: false, message: "Plan not found" });
    res.status(200).json({ success: true, data: plan });
  } catch (error) {
    next(error);
  }
};

exports.updateLifestylePlan = async (req, res, next) => {
  try {
    const plan = await LifestylePlan.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true },
    );
    if (!plan)
      return res
        .status(404)
        .json({ success: false, message: "Plan not found" });
    res.status(200).json({ success: true, data: plan });
  } catch (error) {
    next(error);
  }
};

exports.deleteLifestylePlan = async (req, res, next) => {
  try {
    const plan = await LifestylePlan.findByIdAndDelete(req.params.id);
    if (!plan)
      return res
        .status(404)
        .json({ success: false, message: "Plan not found" });
    res.status(200).json({ success: true, message: "Plan deleted" });
  } catch (error) {
    next(error);
  }
};

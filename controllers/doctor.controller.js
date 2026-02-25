const Doctor = require("../models/Doctor");
const User = require("../models/User");

// Helper: find doctor by User ID or Doctor _id
const findDoctorByParam = async (id) => {
  // Try by user field first (most common case — frontend passes User ID)
  let doctor = await Doctor.findOne({ user: id });
  if (!doctor) {
    // Fallback: try by Doctor document _id
    doctor = await Doctor.findById(id);
  }
  return doctor;
};

exports.getDoctors = async (req, res, next) => {
  try {
    const { specialty, page = 1, limit = 10, search } = req.query;

    // Removed isVerified: true — doctors are shown regardless of verification status
    let query = {};
    if (specialty && specialty !== "all") query.specialty = specialty;

    if (search) {
      const users = await User.find({
        role: "doctor",
        $or: [
          { fullName: { $regex: search, $options: "i" } },
          { email: { $regex: search, $options: "i" } },
        ],
      }).select("_id");

      query.user = { $in: users.map((u) => u._id) };
    }

    const doctors = await Doctor.find(query)
      .populate("user", "fullName email phone profileImage")
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ "rating.average": -1 });

    const count = await Doctor.countDocuments(query);

    res.status(200).json({
      success: true,
      count: doctors.length,
      total: count,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      data: doctors,
    });
  } catch (error) {
    next(error);
  }
};

exports.getDoctor = async (req, res, next) => {
  try {
    // Find by User ID (what frontend typically passes) OR Doctor _id
    let doctor = await Doctor.findOne({ user: req.params.id })
      .populate("user", "fullName email phone profileImage")
      .populate("reviews.patient");

    if (!doctor) {
      // Fallback: try Doctor document _id
      doctor = await Doctor.findById(req.params.id)
        .populate("user", "fullName email phone profileImage")
        .populate("reviews.patient");
    }

    if (!doctor) {
      return res
        .status(404)
        .json({ success: false, message: "Doctor not found" });
    }

    res.status(200).json({ success: true, data: doctor });
  } catch (error) {
    next(error);
  }
};

exports.updateDoctor = async (req, res, next) => {
  try {
    let doctor = await Doctor.findOne({ user: req.user.id });
    if (!doctor) {
      return res
        .status(404)
        .json({ success: false, message: "Doctor profile not found" });
    }

    doctor = await Doctor.findByIdAndUpdate(doctor._id, req.body, {
      new: true,
      runValidators: true,
    }).populate("user");

    res.status(200).json({ success: true, data: doctor });
  } catch (error) {
    next(error);
  }
};

exports.updateAvailability = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ user: req.user.id });
    if (!doctor) {
      return res
        .status(404)
        .json({ success: false, message: "Doctor profile not found" });
    }

    doctor.availability = req.body.availability;
    await doctor.save();

    res.status(200).json({ success: true, data: doctor.availability });
  } catch (error) {
    next(error);
  }
};

exports.addReview = async (req, res, next) => {
  try {
    const { rating, comment } = req.body;

    // Find by User ID or Doctor _id
    const doctor = await findDoctorByParam(req.params.id);

    if (!doctor) {
      return res
        .status(404)
        .json({ success: false, message: "Doctor not found" });
    }

    const Patient = require("../models/Patient");
    const patient = await Patient.findOne({ user: req.user.id });

    const alreadyReviewed = doctor.reviews.find(
      (r) => r.patient.toString() === patient._id.toString(),
    );

    if (alreadyReviewed) {
      return res
        .status(400)
        .json({ success: false, message: "Already reviewed this doctor" });
    }

    doctor.reviews.push({ patient: patient._id, rating, comment });
    await doctor.save();

    res.status(201).json({ success: true, data: doctor });
  } catch (error) {
    next(error);
  }
};

exports.getDoctorPatients = async (req, res, next) => {
  try {
    // Find by User ID or Doctor _id
    const doctor = await findDoctorByParam(req.params.id);

    if (!doctor) {
      return res
        .status(404)
        .json({ success: false, message: "Doctor not found" });
    }

    // Populate patients after finding
    await doctor.populate({
      path: "patients.patient",
      populate: { path: "user", select: "fullName email profileImage" },
    });

    if (doctor.user.toString() !== req.user.id) {
      return res
        .status(403)
        .json({ success: false, message: "Not authorized" });
    }

    const acceptedPatients = doctor.patients.filter(
      (p) => p.status === "accepted",
    );

    res.status(200).json({ success: true, data: acceptedPatients });
  } catch (error) {
    next(error);
  }
};

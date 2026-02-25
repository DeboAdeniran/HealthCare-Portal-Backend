const MedicalRecord = require("../models/MedicalRecord");
const Patient = require("../models/Patient");
const {
  uploadToCloudinary,
  deleteFromCloudinary,
} = require("../middleware/upload");

exports.uploadMedicalRecord = async (req, res, next) => {
  try {
    if (!req.file) {
      return res
        .status(400)
        .json({ success: false, message: "Please upload a file" });
    }

    const patient = await Patient.findOne({ user: req.user.id });
    const result = await uploadToCloudinary(
      req.file,
      "healthcare-portal/medical-records",
    );

    const record = await MedicalRecord.create({
      patient: patient._id,
      uploadedBy: { user: req.user.id, role: req.user.role },
      ...req.body,
      file: result,
    });

    res.status(201).json({ success: true, data: record });
  } catch (error) {
    next(error);
  }
};

exports.getMedicalRecords = async (req, res, next) => {
  try {
    const { type, page = 1, limit = 10 } = req.query;
    let query = {};

    if (req.user.role === "patient") {
      const patient = await Patient.findOne({ user: req.user.id });
      query.patient = patient._id;
    }

    if (type) query.type = type;

    const records = await MedicalRecord.find(query)
      .populate("patient uploadedBy.user doctor")
      .sort({ recordDate: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await MedicalRecord.countDocuments(query);
    res
      .status(200)
      .json({
        success: true,
        count: records.length,
        total: count,
        data: records,
      });
  } catch (error) {
    next(error);
  }
};

exports.getMedicalRecord = async (req, res, next) => {
  try {
    const record = await MedicalRecord.findById(req.params.id).populate(
      "patient uploadedBy.user doctor",
    );
    if (!record)
      return res
        .status(404)
        .json({ success: false, message: "Record not found" });
    res.status(200).json({ success: true, data: record });
  } catch (error) {
    next(error);
  }
};

exports.deleteMedicalRecord = async (req, res, next) => {
  try {
    const record = await MedicalRecord.findById(req.params.id);
    if (!record)
      return res
        .status(404)
        .json({ success: false, message: "Record not found" });

    await deleteFromCloudinary(record.file.publicId);
    await record.deleteOne();

    res.status(200).json({ success: true, message: "Record deleted" });
  } catch (error) {
    next(error);
  }
};

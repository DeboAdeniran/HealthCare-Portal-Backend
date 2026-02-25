const Prescription = require('../models/Prescription');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const Notification = require('../models/Notification');
const { sendEmail, templates } = require('../utils/emailService');
const User = require('../models/User');

exports.createPrescription = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ user: req.user.id });
    if (!doctor) {
      return res.status(403).json({ success: false, message: 'Only doctors can create prescriptions' });
    }

    const prescription = await Prescription.create({
      ...req.body,
      doctor: doctor._id
    });

    await prescription.populate([
      { path: 'patient', populate: { path: 'user' } },
      { path: 'doctor', populate: { path: 'user' } }
    ]);

    await Notification.createNotification({
      recipient: prescription.patient.user._id,
      recipientRole: 'patient',
      sender: req.user.id,
      type: 'new-prescription',
      title: 'New Prescription',
      message: `Dr. ${req.user.fullName} has prescribed ${prescription.medication}`,
      relatedModel: 'Prescription',
      relatedId: prescription._id,
      priority: 'high'
    });

    try {
      const patientUser = await User.findById(prescription.patient.user);
      const emailTemplate = templates.newPrescription(
        patientUser.fullName,
        req.user.fullName,
        prescription.medication
      );
      await sendEmail({ email: patientUser.email, ...emailTemplate });
    } catch (emailError) {
      console.error('Prescription email failed:', emailError);
    }

    const io = req.app.get('io');
    io.to(`user_${prescription.patient.user}`).emit('new-prescription', { prescription });

    res.status(201).json({ success: true, data: prescription });
  } catch (error) {
    next(error);
  }
};

exports.getPrescriptions = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    let query = {};

    if (req.user.role === 'patient') {
      const patient = await Patient.findOne({ user: req.user.id });
      query.patient = patient._id;
    } else {
      const doctor = await Doctor.findOne({ user: req.user.id });
      query.doctor = doctor._id;
    }

    if (status) query.status = status;

    const prescriptions = await Prescription.find(query)
      .populate('patient', 'user')
      .populate('doctor', 'user specialty')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Prescription.countDocuments(query);

    res.status(200).json({
      success: true,
      count: prescriptions.length,
      total: count,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      data: prescriptions
    });
  } catch (error) {
    next(error);
  }
};

exports.getPrescription = async (req, res, next) => {
  try {
    const prescription = await Prescription.findById(req.params.id)
      .populate('patient', 'user')
      .populate('doctor', 'user specialty');

    if (!prescription) {
      return res.status(404).json({ success: false, message: 'Prescription not found' });
    }

    const isPatient = req.user.role === 'patient';
    const patient = isPatient ? await Patient.findOne({ user: req.user.id }) : null;
    const doctor = !isPatient ? await Doctor.findOne({ user: req.user.id }) : null;

    const isAuthorized = 
      (isPatient && prescription.patient._id.toString() === patient._id.toString()) ||
      (!isPatient && prescription.doctor._id.toString() === doctor._id.toString());

    if (!isAuthorized) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    res.status(200).json({ success: true, data: prescription });
  } catch (error) {
    next(error);
  }
};

exports.updatePrescription = async (req, res, next) => {
  try {
    let prescription = await Prescription.findById(req.params.id);
    if (!prescription) {
      return res.status(404).json({ success: false, message: 'Prescription not found' });
    }

    const doctor = await Doctor.findOne({ user: req.user.id });
    if (prescription.doctor.toString() !== doctor._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    prescription = await Prescription.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    }).populate('patient doctor');

    res.status(200).json({ success: true, data: prescription });
  } catch (error) {
    next(error);
  }
};

exports.deletePrescription = async (req, res, next) => {
  try {
    const prescription = await Prescription.findById(req.params.id);
    if (!prescription) {
      return res.status(404).json({ success: false, message: 'Prescription not found' });
    }

    const doctor = await Doctor.findOne({ user: req.user.id });
    if (prescription.doctor.toString() !== doctor._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    await prescription.deleteOne();
    res.status(200).json({ success: true, message: 'Prescription deleted' });
  } catch (error) {
    next(error);
  }
};

const mongoose = require('mongoose');

const prescriptionSchema = new mongoose.Schema({
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true
  },
  doctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Doctor',
    required: true
  },
  appointment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Appointment'
  },
  medication: {
    type: String,
    required: [true, 'Medication name is required'],
    trim: true
  },
  dosage: {
    type: String,
    required: [true, 'Dosage is required'],
    trim: true
  },
  frequency: {
    type: String,
    required: [true, 'Frequency is required'],
    enum: [
      'Once daily',
      'Twice daily',
      '3 times daily',
      '4 times daily',
      'Every 4 hours',
      'Every 6 hours',
      'Every 8 hours',
      'Every 12 hours',
      'As needed',
      'Other'
    ]
  },
  duration: {
    type: String,
    required: [true, 'Duration is required'],
    enum: [
      '3 days',
      '5 days',
      '7 days',
      '10 days',
      '14 days',
      '21 days',
      '30 days',
      '60 days',
      '90 days',
      'Ongoing',
      'Other'
    ]
  },
  instructions: {
    type: String,
    trim: true
  },
  status: {
    type: String,
    enum: ['active', 'completed', 'discontinued', 'expired'],
    default: 'active'
  },
  startDate: {
    type: Date,
    default: Date.now
  },
  endDate: {
    type: Date
  },
  refillsAllowed: {
    type: Number,
    default: 0,
    min: 0
  },
  refillsUsed: {
    type: Number,
    default: 0,
    min: 0
  },
  notes: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

// Index for efficient querying
prescriptionSchema.index({ patient: 1, status: 1 });
prescriptionSchema.index({ doctor: 1, createdAt: -1 });

// Method to check if prescription has expired
prescriptionSchema.methods.isExpired = function() {
  if (!this.endDate) return false;
  return new Date() > this.endDate;
};

// Method to check if prescription is active
prescriptionSchema.methods.isActive = function() {
  return this.status === 'active' && !this.isExpired();
};

// Automatically update status to expired if end date has passed
prescriptionSchema.pre('save', function(next) {
  if (this.endDate && new Date() > this.endDate && this.status === 'active') {
    this.status = 'expired';
  }
  next();
});

// Static method to get active prescriptions for a patient
prescriptionSchema.statics.getActiveForPatient = function(patientId) {
  return this.find({
    patient: patientId,
    status: 'active',
    $or: [
      { endDate: { $gte: new Date() } },
      { endDate: null }
    ]
  })
  .populate('doctor', 'user specialty')
  .sort({ createdAt: -1 });
};

module.exports = mongoose.model('Prescription', prescriptionSchema);

const mongoose = require('mongoose');

const medicalRecordSchema = new mongoose.Schema({
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true
  },
  uploadedBy: {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['patient', 'doctor'],
      required: true
    }
  },
  doctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Doctor'
  },
  type: {
    type: String,
    enum: [
      'lab-result',
      'imaging',
      'prescription',
      'medical-report',
      'vaccination-record',
      'insurance-document',
      'consent-form',
      'other'
    ],
    required: true
  },
  title: {
    type: String,
    required: [true, 'Document title is required'],
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  file: {
    url: {
      type: String,
      required: true
    },
    publicId: {
      type: String,
      required: true
    },
    fileName: {
      type: String,
      required: true
    },
    fileType: {
      type: String,
      required: true
    },
    fileSize: {
      type: Number,
      required: true
    }
  },
  recordDate: {
    type: Date,
    default: Date.now
  },
  tags: [{
    type: String,
    trim: true
  }],
  isVerified: {
    type: Boolean,
    default: false
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Doctor'
  },
  verifiedAt: Date,
  notes: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

// Index for efficient querying
medicalRecordSchema.index({ patient: 1, type: 1 });
medicalRecordSchema.index({ patient: 1, recordDate: -1 });
medicalRecordSchema.index({ uploadedBy: 1 });

// Static method to get records for a patient
medicalRecordSchema.statics.getForPatient = function(patientId, options = {}) {
  const query = { patient: patientId };
  
  if (options.type) {
    query.type = options.type;
  }
  
  if (options.isVerified !== undefined) {
    query.isVerified = options.isVerified;
  }
  
  return this.find(query)
    .populate('uploadedBy.user', 'fullName email')
    .populate('doctor', 'user specialty')
    .populate('verifiedBy', 'user specialty')
    .sort({ recordDate: -1 })
    .limit(options.limit || 50);
};

module.exports = mongoose.model('MedicalRecord', medicalRecordSchema);

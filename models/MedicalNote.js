const mongoose = require('mongoose');

const medicalNoteSchema = new mongoose.Schema({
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
  title: {
    type: String,
    required: [true, 'Note title is required'],
    trim: true
  },
  type: {
    type: String,
    enum: ['consultation', 'follow-up', 'diagnosis', 'treatment-plan', 'lab-results', 'general', 'other'],
    default: 'general'
  },
  chiefComplaint: {
    type: String,
    trim: true
  },
  historyOfPresentIllness: {
    type: String,
    trim: true
  },
  physicalExamination: {
    type: String,
    trim: true
  },
  vitalSigns: {
    bloodPressure: {
      systolic: Number,
      diastolic: Number
    },
    heartRate: Number,
    temperature: {
      value: Number,
      unit: {
        type: String,
        enum: ['celsius', 'fahrenheit'],
        default: 'celsius'
      }
    },
    respiratoryRate: Number,
    oxygenSaturation: Number,
    weight: {
      value: Number,
      unit: {
        type: String,
        enum: ['kg', 'lbs'],
        default: 'kg'
      }
    },
    height: {
      value: Number,
      unit: {
        type: String,
        enum: ['cm', 'ft'],
        default: 'cm'
      }
    }
  },
  assessment: {
    type: String,
    trim: true
  },
  diagnosis: [{
    condition: String,
    icdCode: String,
    severity: {
      type: String,
      enum: ['mild', 'moderate', 'severe']
    }
  }],
  plan: {
    type: String,
    trim: true
  },
  labOrders: [{
    testName: String,
    status: {
      type: String,
      enum: ['ordered', 'completed', 'cancelled'],
      default: 'ordered'
    },
    orderedDate: Date,
    results: String
  }],
  referrals: [{
    specialty: String,
    doctorName: String,
    reason: String,
    status: {
      type: String,
      enum: ['pending', 'scheduled', 'completed'],
      default: 'pending'
    }
  }],
  followUp: {
    required: {
      type: Boolean,
      default: false
    },
    scheduledDate: Date,
    instructions: String
  },
  attachments: [{
    fileName: String,
    fileType: String,
    url: String,
    publicId: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  isPrivate: {
    type: Boolean,
    default: false
  },
  notes: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

// Index for efficient querying
medicalNoteSchema.index({ patient: 1, createdAt: -1 });
medicalNoteSchema.index({ doctor: 1, createdAt: -1 });
medicalNoteSchema.index({ type: 1 });

// Static method to get notes for a patient
medicalNoteSchema.statics.getForPatient = function(patientId, options = {}) {
  const query = { patient: patientId };
  
  if (options.type) {
    query.type = options.type;
  }
  
  return this.find(query)
    .populate('doctor', 'user specialty')
    .populate('appointment', 'appointmentDate appointmentTime')
    .sort({ createdAt: -1 })
    .limit(options.limit || 50);
};

module.exports = mongoose.model('MedicalNote', medicalNoteSchema);

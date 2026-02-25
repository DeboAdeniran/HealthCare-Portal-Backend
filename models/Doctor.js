const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  specialty: {
    type: String,
    required: [true, 'Please provide your specialty'],
    enum: [
      'Cardiologist',
      'General Practitioner',
      'Nutritionist',
      'Pediatrician',
      'Psychologist',
      'Physiotherapist',
      'Dermatologist',
      'Neurologist',
      'Orthopedic',
      'Other'
    ]
  },
  licenseNumber: {
    type: String,
    required: [true, 'Please provide your medical license number'],
    unique: true
  },
  yearsOfExperience: {
    type: Number,
    min: 0
  },
  education: [{
    degree: String,
    institution: String,
    year: Number
  }],
  certifications: [{
    name: String,
    issuingBody: String,
    year: Number
  }],
  languages: [{
    type: String,
    trim: true
  }],
  about: {
    type: String,
    maxlength: 1000
  },
  workLocation: {
    facilityName: String,
    address: {
      street: String,
      city: String,
      state: String,
      country: String,
      postalCode: String
    }
  },
  availability: {
    monday: {
      available: { type: Boolean, default: true },
      slots: [{ startTime: String, endTime: String }]
    },
    tuesday: {
      available: { type: Boolean, default: true },
      slots: [{ startTime: String, endTime: String }]
    },
    wednesday: {
      available: { type: Boolean, default: true },
      slots: [{ startTime: String, endTime: String }]
    },
    thursday: {
      available: { type: Boolean, default: true },
      slots: [{ startTime: String, endTime: String }]
    },
    friday: {
      available: { type: Boolean, default: true },
      slots: [{ startTime: String, endTime: String }]
    },
    saturday: {
      available: { type: Boolean, default: false },
      slots: [{ startTime: String, endTime: String }]
    },
    sunday: {
      available: { type: Boolean, default: false },
      slots: [{ startTime: String, endTime: String }]
    }
  },
  rating: {
    average: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    count: {
      type: Number,
      default: 0
    }
  },
  reviews: [{
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient'
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    },
    comment: String,
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  patients: [{
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient'
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected'],
      default: 'pending'
    },
    requestedAt: {
      type: Date,
      default: Date.now
    },
    acceptedAt: Date
  }],
  isVerified: {
    type: Boolean,
    default: false
  },
  verificationDocuments: [{
    type: {
      type: String,
      enum: ['license', 'certificate', 'degree', 'other']
    },
    url: String,
    publicId: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  totalPatientsSeen: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual populate for appointments
doctorSchema.virtual('appointments', {
  ref: 'Appointment',
  localField: '_id',
  foreignField: 'doctor'
});

// Method to calculate and update rating
doctorSchema.methods.calculateRating = function() {
  if (this.reviews.length === 0) {
    this.rating.average = 0;
    this.rating.count = 0;
    return;
  }
  
  const sum = this.reviews.reduce((acc, review) => acc + review.rating, 0);
  this.rating.average = (sum / this.reviews.length).toFixed(1);
  this.rating.count = this.reviews.length;
};

// Update rating before saving
doctorSchema.pre('save', function(next) {
  if (this.isModified('reviews')) {
    this.calculateRating();
  }
  next();
});

module.exports = mongoose.model('Doctor', doctorSchema);

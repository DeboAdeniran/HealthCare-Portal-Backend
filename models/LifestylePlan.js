const mongoose = require('mongoose');

const lifestylePlanSchema = new mongoose.Schema({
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
  type: {
    type: String,
    enum: ['meal-plan', 'exercise-plan', 'combined', 'other'],
    required: true
  },
  title: {
    type: String,
    required: [true, 'Plan title is required'],
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  goals: [{
    type: String,
    trim: true
  }],
  mealPlan: {
    breakfast: {
      type: String,
      trim: true
    },
    morningSnack: {
      type: String,
      trim: true
    },
    lunch: {
      type: String,
      trim: true
    },
    afternoonSnack: {
      type: String,
      trim: true
    },
    dinner: {
      type: String,
      trim: true
    },
    eveningSnack: {
      type: String,
      trim: true
    },
    hydration: {
      type: String,
      trim: true
    },
    restrictions: [{
      type: String,
      trim: true
    }],
    calorieTarget: {
      min: Number,
      max: Number
    }
  },
  exercisePlan: {
    monday: {
      exercises: [{
        name: String,
        duration: String,
        intensity: {
          type: String,
          enum: ['light', 'moderate', 'vigorous']
        },
        sets: Number,
        reps: Number
      }],
      restDay: {
        type: Boolean,
        default: false
      }
    },
    tuesday: {
      exercises: [{
        name: String,
        duration: String,
        intensity: {
          type: String,
          enum: ['light', 'moderate', 'vigorous']
        },
        sets: Number,
        reps: Number
      }],
      restDay: {
        type: Boolean,
        default: false
      }
    },
    wednesday: {
      exercises: [{
        name: String,
        duration: String,
        intensity: {
          type: String,
          enum: ['light', 'moderate', 'vigorous']
        },
        sets: Number,
        reps: Number
      }],
      restDay: {
        type: Boolean,
        default: false
      }
    },
    thursday: {
      exercises: [{
        name: String,
        duration: String,
        intensity: {
          type: String,
          enum: ['light', 'moderate', 'vigorous']
        },
        sets: Number,
        reps: Number
      }],
      restDay: {
        type: Boolean,
        default: false
      }
    },
    friday: {
      exercises: [{
        name: String,
        duration: String,
        intensity: {
          type: String,
          enum: ['light', 'moderate', 'vigorous']
        },
        sets: Number,
        reps: Number
      }],
      restDay: {
        type: Boolean,
        default: false
      }
    },
    saturday: {
      exercises: [{
        name: String,
        duration: String,
        intensity: {
          type: String,
          enum: ['light', 'moderate', 'vigorous']
        },
        sets: Number,
        reps: Number
      }],
      restDay: {
        type: Boolean,
        default: false
      }
    },
    sunday: {
      exercises: [{
        name: String,
        duration: String,
        intensity: {
          type: String,
          enum: ['light', 'moderate', 'vigorous']
        },
        sets: Number,
        reps: Number
      }],
      restDay: {
        type: Boolean,
        default: false
      }
    },
    weeklyGoal: {
      type: String,
      trim: true
    }
  },
  generalRecommendations: [{
    category: {
      type: String,
      enum: ['sleep', 'stress-management', 'hydration', 'supplements', 'other']
    },
    recommendation: String
  }],
  startDate: {
    type: Date,
    default: Date.now
  },
  endDate: {
    type: Date
  },
  duration: {
    value: Number,
    unit: {
      type: String,
      enum: ['days', 'weeks', 'months']
    }
  },
  status: {
    type: String,
    enum: ['active', 'completed', 'discontinued'],
    default: 'active'
  },
  notes: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

// Index for efficient querying
lifestylePlanSchema.index({ patient: 1, status: 1 });
lifestylePlanSchema.index({ doctor: 1, createdAt: -1 });

// Static method to get active plans for a patient
lifestylePlanSchema.statics.getActiveForPatient = function(patientId) {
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

module.exports = mongoose.model('LifestylePlan', lifestylePlanSchema);

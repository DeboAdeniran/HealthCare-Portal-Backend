const mongoose = require('mongoose');

const progressSchema = new mongoose.Schema({
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true
  },
  doctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Doctor'
  },
  type: {
    type: String,
    enum: ['weight', 'blood-pressure', 'blood-sugar', 'temperature', 'heart-rate', 'medication-adherence', 'exercise', 'diet', 'sleep', 'pain-level', 'mood', 'custom'],
    required: true
  },
  date: {
    type: Date,
    default: Date.now,
    required: true
  },
  value: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  unit: {
    type: String,
    trim: true
  },
  notes: {
    type: String,
    trim: true
  },
  tags: [{
    type: String,
    trim: true
  }],
  enteredBy: {
    type: String,
    enum: ['patient', 'doctor'],
    default: 'patient'
  }
}, {
  timestamps: true
});

// Index for efficient querying
progressSchema.index({ patient: 1, type: 1, date: -1 });
progressSchema.index({ doctor: 1, date: -1 });

// Static method to get progress data by type
progressSchema.statics.getByType = function(patientId, type, options = {}) {
  const query = {
    patient: patientId,
    type: type
  };
  
  if (options.startDate && options.endDate) {
    query.date = {
      $gte: new Date(options.startDate),
      $lte: new Date(options.endDate)
    };
  }
  
  return this.find(query)
    .sort({ date: -1 })
    .limit(options.limit || 100);
};

// Static method to get latest reading for each type
progressSchema.statics.getLatestReadings = async function(patientId) {
  const types = [
    'weight',
    'blood-pressure',
    'blood-sugar',
    'temperature',
    'heart-rate',
    'medication-adherence',
    'exercise',
    'diet',
    'sleep',
    'pain-level',
    'mood'
  ];
  
  const latestReadings = {};
  
  for (const type of types) {
    const reading = await this.findOne({
      patient: patientId,
      type: type
    }).sort({ date: -1 });
    
    if (reading) {
      latestReadings[type] = reading;
    }
  }
  
  return latestReadings;
};

// Static method to calculate averages
progressSchema.statics.calculateAverage = async function(patientId, type, days = 7) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  const readings = await this.find({
    patient: patientId,
    type: type,
    date: { $gte: startDate }
  });
  
  if (readings.length === 0) return null;
  
  // Handle different value types
  if (type === 'blood-pressure') {
    const systolicSum = readings.reduce((sum, r) => sum + (r.value.systolic || 0), 0);
    const diastolicSum = readings.reduce((sum, r) => sum + (r.value.diastolic || 0), 0);
    return {
      systolic: Math.round(systolicSum / readings.length),
      diastolic: Math.round(diastolicSum / readings.length),
      count: readings.length
    };
  } else if (typeof readings[0].value === 'number') {
    const sum = readings.reduce((sum, r) => sum + r.value, 0);
    return {
      average: Math.round((sum / readings.length) * 10) / 10,
      count: readings.length
    };
  }
  
  return { count: readings.length };
};

module.exports = mongoose.model('Progress', progressSchema);

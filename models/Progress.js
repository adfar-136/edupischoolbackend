const mongoose = require('mongoose');

const lectureProgressSchema = new mongoose.Schema({
  lectureId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },
  completed: {
    type: Boolean,
    default: false
  },
  completedAt: {
    type: Date
  },
  watchTime: {
    type: Number, // in seconds
    default: 0
  }
});

const assessmentAttemptSchema = new mongoose.Schema({
  assessmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Assessment',
    required: true
  },
  score: {
    type: Number,
    required: true
  },
  totalPoints: {
    type: Number,
    required: true
  },
  answers: [{
    questionIndex: Number,
    answer: mongoose.Schema.Types.Mixed // Can be string, number, or array
  }],
  completedAt: {
    type: Date,
    default: Date.now
  },
  timeSpent: {
    type: Number // in minutes
  }
});

const progressSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true
  },
  enrollmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Enrollment',
    required: true
  },
  lectureProgress: [lectureProgressSchema],
  assessmentAttempts: [assessmentAttemptSchema],
  overallProgress: {
    type: Number,
    default: 0
  },
  completedLectures: {
    type: Number,
    default: 0
  },
  totalLectures: {
    type: Number,
    default: 0
  },
  completedAssessments: {
    type: Number,
    default: 0
  },
  totalAssessments: {
    type: Number,
    default: 0
  },
  lastAccessed: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Calculate overall progress
progressSchema.methods.calculateProgress = function() {
  const lectureWeight = 0.7;
  const assessmentWeight = 0.3;
  
  const lectureProgress = this.totalLectures > 0 ? (this.completedLectures / this.totalLectures) * 100 : 0;
  const assessmentProgress = this.totalAssessments > 0 ? (this.completedAssessments / this.totalAssessments) * 100 : 0;
  
  this.overallProgress = Math.round((lectureProgress * lectureWeight) + (assessmentProgress * assessmentWeight));
  return this.overallProgress;
};

module.exports = mongoose.model('Progress', progressSchema);
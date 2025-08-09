const mongoose = require('mongoose');

const enrollmentSchema = new mongoose.Schema({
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
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'completed'],
    default: 'pending'
  },
  requestedAt: {
    type: Date,
    default: Date.now
  },
  approvedAt: {
    type: Date
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin'
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'refunded'],
    default: 'pending'
  },
  paymentMethod: {
    type: String,
    enum: ['offline', 'online'],
    default: 'offline'
  },
  feesPaid: {
    type: Number,
    default: 0
  },
  progress: {
    completedLectures: [{
      lectureId: mongoose.Schema.Types.ObjectId,
      completedAt: {
        type: Date,
        default: Date.now
      }
    }],
    completedAssessments: [{
      assessmentId: mongoose.Schema.Types.ObjectId,
      score: Number,
      completedAt: {
        type: Date,
        default: Date.now
      }
    }],
    overallProgress: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    }
  },
  enrollmentDate: {
    type: Date
  },
  completionDate: {
    type: Date
  },
  certificate: {
    issued: {
      type: Boolean,
      default: false
    },
    issuedAt: Date,
    certificateId: String
  }
}, {
  timestamps: true
});

// Prevent duplicate enrollments
enrollmentSchema.index({ studentId: 1, courseId: 1 }, { unique: true });

module.exports = mongoose.model('Enrollment', enrollmentSchema);
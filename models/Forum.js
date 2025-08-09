const mongoose = require('mongoose');

const forumSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  category: {
    type: String,
    required: true,
    enum: ['general', 'academics', 'technical', 'announcements', 'course-specific']
  },
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    default: null // null for general forums, courseId for course-specific forums
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    refPath: 'createdByModel'
  },
  createdByModel: {
    type: String,
    required: true,
    enum: ['Admin', 'Student']
  },
  moderators: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'moderators.userModel'
    },
    userModel: {
      type: String,
      enum: ['Admin', 'Student']
    }
  }],
  topicsCount: {
    type: Number,
    default: 0
  },
  repliesCount: {
    type: Number,
    default: 0
  },
  lastActivity: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for better performance
forumSchema.index({ category: 1, courseId: 1 });
forumSchema.index({ isActive: 1, lastActivity: -1 });

module.exports = mongoose.model('Forum', forumSchema);
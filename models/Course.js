const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    required: true,
    enum: ['Mathematics', 'Science', 'Web Development', 'Data Science', 'Robotics', 'Machine Learning']
  },
  description: {
    type: String,
    required: true
  },
  duration: {
    type: String,
    required: true
  },
  mode: {
    type: String,
    required: true,
    enum: ['Online', 'Offline', 'Hybrid']
  },
  hasCustomCurriculum: {
    type: Boolean,
    default: false
  },
  enrollmentCount: {
    type: Number,
    default: 0
  },
  maxEnrollments: {
    type: Number,
    default: null // null means unlimited
  },
  instructor: {
    type: String,
    required: true
  },
  image: {
    type: String,
    required: true
  },
  price: {
    type: Number,
    default: 0
  },
  level: {
    type: String,
    enum: ['Beginner', 'Intermediate', 'Advanced'],
    default: 'Beginner'
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Course', courseSchema);
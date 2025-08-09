const mongoose = require('mongoose');

const announcementSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  content: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['general', 'urgent', 'academic', 'event', 'system'],
    default: 'general'
  },
  priority: {
    type: String,
    enum: ['low', 'normal', 'high', 'urgent'],
    default: 'normal'
  },
  targetAudience: {
    type: String,
    enum: ['all', 'students', 'enrolled'], // all users, all students, or enrolled students only
    default: 'all'
  },
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    default: null // null for general announcements, courseId for course-specific
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  publishedAt: {
    type: Date,
    default: Date.now
  },
  expiresAt: {
    type: Date,
    default: null // null means no expiration
  },
  attachments: [{
    fileName: String,
    fileUrl: String,
    fileSize: Number,
    fileType: String
  }],
  readBy: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'readBy.userModel'
    },
    userModel: {
      type: String,
      enum: ['Admin', 'Student']
    },
    readAt: {
      type: Date,
      default: Date.now
    }
  }],
  stats: {
    totalViews: {
      type: Number,
      default: 0
    },
    totalReads: {
      type: Number,
      default: 0
    },
    targetCount: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true
});

// Index for better performance
announcementSchema.index({ isActive: 1, publishedAt: -1 });
announcementSchema.index({ type: 1, priority: 1 });
announcementSchema.index({ targetAudience: 1, courseId: 1 });
announcementSchema.index({ expiresAt: 1 });

// Virtual for checking if announcement is expired
announcementSchema.virtual('isExpired').get(function() {
  return this.expiresAt && this.expiresAt < new Date();
});

// Method to check if user has read the announcement
announcementSchema.methods.isReadBy = function(userId, userModel) {
  return this.readBy.some(read => 
    read.userId.toString() === userId.toString() && read.userModel === userModel
  );
};

// Method to mark as read by user
announcementSchema.methods.markAsRead = function(userId, userModel) {
  if (!this.isReadBy(userId, userModel)) {
    this.readBy.push({
      userId,
      userModel,
      readAt: new Date()
    });
    this.stats.totalReads += 1;
  }
};

module.exports = mongoose.model('Announcement', announcementSchema);
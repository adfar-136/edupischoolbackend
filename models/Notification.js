const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  message: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['announcement', 'course', 'assessment', 'enrollment', 'system', 'reminder'],
    required: true
  },
  priority: {
    type: String,
    enum: ['low', 'normal', 'high', 'urgent'],
    default: 'normal'
  },
  recipientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    refPath: 'senderModel'
  },
  senderModel: {
    type: String,
    enum: ['Admin', 'Student', 'System'],
    default: 'System'
  },
  relatedId: {
    type: mongoose.Schema.Types.ObjectId,
    default: null // Can reference Announcement, Course, Assessment, etc.
  },
  relatedModel: {
    type: String,
    enum: ['Announcement', 'Course', 'Assessment', 'Enrollment', 'Topic', 'Reply'],
    default: null
  },
  isRead: {
    type: Boolean,
    default: false
  },
  readAt: {
    type: Date,
    default: null
  },
  actionUrl: {
    type: String,
    default: null // URL to navigate when notification is clicked
  },
  actionText: {
    type: String,
    default: null // Text for action button (e.g., "View Announcement", "Take Quiz")
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {} // Additional data specific to notification type
  }
}, {
  timestamps: true
});

// Index for better performance
notificationSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ type: 1, priority: 1 });
notificationSchema.index({ relatedId: 1, relatedModel: 1 });

// Method to mark notification as read
notificationSchema.methods.markAsRead = function() {
  this.isRead = true;
  this.readAt = new Date();
  return this.save();
};

// Static method to create notification for announcement
notificationSchema.statics.createAnnouncementNotification = async function(announcement, studentId) {
  const priorityMap = {
    'low': 'low',
    'normal': 'normal', 
    'high': 'high',
    'urgent': 'urgent'
  };

  const notification = new this({
    title: `New Announcement: ${announcement.title}`,
    message: announcement.content.length > 100 
      ? announcement.content.substring(0, 100) + '...'
      : announcement.content,
    type: 'announcement',
    priority: priorityMap[announcement.priority] || 'normal',
    recipientId: studentId,
    senderId: announcement.createdBy,
    senderModel: 'Admin',
    relatedId: announcement._id,
    relatedModel: 'Announcement',
    actionUrl: `/announcements/${announcement._id}`,
    actionText: 'View Announcement',
    metadata: {
      announcementType: announcement.type,
      courseId: announcement.courseId
    }
  });

  return notification.save();
};

// Static method to create bulk notifications for all students
notificationSchema.statics.createBulkAnnouncementNotifications = async function(announcement, studentIds) {
  const notifications = studentIds.map(studentId => ({
    title: `New Announcement: ${announcement.title}`,
    message: announcement.content.length > 100 
      ? announcement.content.substring(0, 100) + '...'
      : announcement.content,
    type: 'announcement',
    priority: announcement.priority,
    recipientId: studentId,
    senderId: announcement.createdBy,
    senderModel: 'Admin',
    relatedId: announcement._id,
    relatedModel: 'Announcement',
    actionUrl: `/announcements/${announcement._id}`,
    actionText: 'View Announcement',
    metadata: {
      announcementType: announcement.type,
      courseId: announcement.courseId
    }
  }));

  return this.insertMany(notifications);
};

module.exports = mongoose.model('Notification', notificationSchema);
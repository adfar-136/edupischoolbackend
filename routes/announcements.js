const express = require('express');
const router = express.Router();
const Announcement = require('../models/Announcement');
const Notification = require('../models/Notification');
const Student = require('../models/Student');
const Enrollment = require('../models/Enrollment');
const { authMiddleware, studentAuthMiddleware } = require('../middleware/auth');

// GET /api/announcements - Get all announcements (public view)
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, type, priority } = req.query;
    const skip = (page - 1) * limit;

    const filter = { 
      isActive: true,
      $or: [
        { expiresAt: null },
        { expiresAt: { $gt: new Date() } }
      ]
    };

    if (type) filter.type = type;
    if (priority) filter.priority = priority;

    const announcements = await Announcement.find(filter)
      .populate('createdBy', 'username email')
      .populate('courseId', 'title')
      .sort({ priority: -1, publishedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Announcement.countDocuments(filter);

    res.json({
      announcements,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        total,
        hasNext: skip + announcements.length < total,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// GET /api/announcements/:id - Get specific announcement
router.get('/:id', async (req, res) => {
  try {
    const announcement = await Announcement.findById(req.params.id)
      .populate('createdBy', 'username email')
      .populate('courseId', 'title');

    if (!announcement) {
      return res.status(404).json({ message: 'Announcement not found' });
    }

    // Increment view count
    announcement.stats.totalViews += 1;
    await announcement.save();

    res.json(announcement);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// POST /api/announcements - Create new announcement (Admin only)
router.post('/', authMiddleware, async (req, res) => {
  try {
    const {
      title,
      content,
      type,
      priority,
      targetAudience,
      courseId,
      expiresAt
    } = req.body;

    const announcement = new Announcement({
      title,
      content,
      type: type || 'general',
      priority: priority || 'normal',
      targetAudience: targetAudience || 'all',
      courseId: courseId || null,
      createdBy: req.admin._id,
      expiresAt: expiresAt ? new Date(expiresAt) : null
    });

    await announcement.save();

    // Create notifications for target audience
    let targetStudents = [];
    
    if (targetAudience === 'all' || targetAudience === 'students') {
      // Get all students
      targetStudents = await Student.find({}, '_id');
    } else if (targetAudience === 'enrolled' && courseId) {
      // Get students enrolled in specific course
      const enrollments = await Enrollment.find({ 
        courseId, 
        status: 'approved' 
      }).populate('studentId', '_id');
      targetStudents = enrollments.map(enrollment => ({ _id: enrollment.studentId._id }));
    }

    // Create notifications for target students
    if (targetStudents.length > 0) {
      const studentIds = targetStudents.map(student => student._id);
      await Notification.createBulkAnnouncementNotifications(announcement, studentIds);
      
      // Update target count
      announcement.stats.targetCount = studentIds.length;
      await announcement.save();
    }

    const populatedAnnouncement = await Announcement.findById(announcement._id)
      .populate('createdBy', 'username email')
      .populate('courseId', 'title');

    // Emit real-time notification to connected students
    if (global.io && targetStudents.length > 0) {
      const notificationData = {
        id: announcement._id,
        title: announcement.title,
        content: announcement.content.length > 100 
          ? announcement.content.substring(0, 100) + '...'
          : announcement.content,
        type: announcement.type,
        priority: announcement.priority,
        createdBy: populatedAnnouncement.createdBy.username,
        timestamp: new Date().toISOString(),
        actionUrl: `/announcements/${announcement._id}`
      };

      // Send popup notification to all connected students
      if (targetAudience === 'all' || targetAudience === 'students') {
        global.io.emit('new_announcement', notificationData);
        console.log(`📢 Broadcasting announcement "${announcement.title}" to all connected students`);
      } else if (targetAudience === 'enrolled' && courseId) {
        // Send to specific enrolled students (for now, we'll send to all as we don't track course enrollment in socket connections)
        global.io.emit('new_announcement', notificationData);
        console.log(`📢 Broadcasting course-specific announcement "${announcement.title}" to connected students`);
      }
    }

    res.status(201).json(populatedAnnouncement);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// PUT /api/announcements/:id - Update announcement (Admin only)
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const {
      title,
      content,
      type,
      priority,
      targetAudience,
      courseId,
      isActive,
      expiresAt
    } = req.body;

    const announcement = await Announcement.findByIdAndUpdate(
      req.params.id,
      {
        title,
        content,
        type,
        priority,
        targetAudience,
        courseId,
        isActive,
        expiresAt: expiresAt ? new Date(expiresAt) : null
      },
      { new: true }
    ).populate('createdBy', 'username email')
     .populate('courseId', 'title');

    if (!announcement) {
      return res.status(404).json({ message: 'Announcement not found' });
    }

    res.json(announcement);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// DELETE /api/announcements/:id - Delete announcement (Admin only)
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const announcement = await Announcement.findByIdAndDelete(req.params.id);

    if (!announcement) {
      return res.status(404).json({ message: 'Announcement not found' });
    }

    // Delete related notifications
    await Notification.deleteMany({ 
      relatedId: req.params.id, 
      relatedModel: 'Announcement' 
    });

    res.json({ message: 'Announcement deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// POST /api/announcements/:id/read - Mark announcement as read
router.post('/:id/read', studentAuthMiddleware, async (req, res) => {
  try {
    const announcement = await Announcement.findById(req.params.id);

    if (!announcement) {
      return res.status(404).json({ message: 'Announcement not found' });
    }

    // Mark as read
    if (!announcement.isReadBy(req.student._id, 'Student')) {
      announcement.markAsRead(req.student._id, 'Student');
      await announcement.save();

      // Also mark related notification as read
      await Notification.updateMany(
        {
          relatedId: req.params.id,
          relatedModel: 'Announcement',
          recipientId: req.student._id,
          isRead: false
        },
        {
          isRead: true,
          readAt: new Date()
        }
      );
    }

    res.json({ message: 'Announcement marked as read' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// GET /api/announcements/admin/stats - Get announcement statistics (Admin only)
router.get('/admin/stats', authMiddleware, async (req, res) => {
  try {
    const totalAnnouncements = await Announcement.countDocuments({ isActive: true });
    const urgentAnnouncements = await Announcement.countDocuments({ 
      isActive: true, 
      priority: 'urgent' 
    });
    const expiredAnnouncements = await Announcement.countDocuments({
      isActive: true,
      expiresAt: { $lt: new Date() }
    });

    // Get announcement engagement stats
    const announcements = await Announcement.find({ isActive: true })
      .select('stats title createdAt');

    const totalViews = announcements.reduce((sum, ann) => sum + ann.stats.totalViews, 0);
    const totalReads = announcements.reduce((sum, ann) => sum + ann.stats.totalReads, 0);
    const totalTargets = announcements.reduce((sum, ann) => sum + ann.stats.targetCount, 0);

    res.json({
      totalAnnouncements,
      urgentAnnouncements,
      expiredAnnouncements,
      totalViews,
      totalReads,
      totalTargets,
      readRate: totalTargets > 0 ? ((totalReads / totalTargets) * 100).toFixed(1) : 0,
      recentAnnouncements: announcements.slice(0, 5)
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
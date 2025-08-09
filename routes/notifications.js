const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const { studentAuthMiddleware } = require('../middleware/auth');

// GET /api/notifications - Get notifications for student
router.get('/', studentAuthMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 20, isRead, type, priority } = req.query;
    const skip = (page - 1) * limit;

    const filter = { recipientId: req.student._id };

    if (isRead !== undefined) {
      filter.isRead = isRead === 'true';
    }
    if (type) filter.type = type;
    if (priority) filter.priority = priority;

    const notifications = await Notification.find(filter)
      .populate('senderId', 'username email')
      .sort({ priority: -1, createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Notification.countDocuments(filter);
    const unreadCount = await Notification.countDocuments({
      recipientId: req.student._id,
      isRead: false
    });

    res.json({
      notifications,
      unreadCount,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        total,
        hasNext: skip + notifications.length < total,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// GET /api/notifications/unread-count - Get unread notification count
router.get('/unread-count', studentAuthMiddleware, async (req, res) => {
  try {
    const unreadCount = await Notification.countDocuments({
      recipientId: req.student._id,
      isRead: false
    });

    res.json({ unreadCount });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// PUT /api/notifications/:id/read - Mark notification as read
router.put('/:id/read', studentAuthMiddleware, async (req, res) => {
  try {
    const notification = await Notification.findOne({
      _id: req.params.id,
      recipientId: req.student._id
    });

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    if (!notification.isRead) {
      notification.isRead = true;
      notification.readAt = new Date();
      await notification.save();
    }

    res.json({ message: 'Notification marked as read' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// PUT /api/notifications/mark-all-read - Mark all notifications as read
router.put('/mark-all-read', studentAuthMiddleware, async (req, res) => {
  try {
    await Notification.updateMany(
      {
        recipientId: req.student._id,
        isRead: false
      },
      {
        isRead: true,
        readAt: new Date()
      }
    );

    res.json({ message: 'All notifications marked as read' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// DELETE /api/notifications/:id - Delete notification
router.delete('/:id', studentAuthMiddleware, async (req, res) => {
  try {
    const notification = await Notification.findOneAndDelete({
      _id: req.params.id,
      recipientId: req.student._id
    });

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    res.json({ message: 'Notification deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// GET /api/notifications/summary - Get notification summary by type
router.get('/summary', studentAuthMiddleware, async (req, res) => {
  try {
    const summary = await Notification.aggregate([
      { $match: { recipientId: req.student._id } },
      {
        $group: {
          _id: '$type',
          total: { $sum: 1 },
          unread: {
            $sum: { $cond: [{ $eq: ['$isRead', false] }, 1, 0] }
          }
        }
      }
    ]);

    const totalNotifications = await Notification.countDocuments({
      recipientId: req.student._id
    });

    const totalUnread = await Notification.countDocuments({
      recipientId: req.student._id,
      isRead: false
    });

    res.json({
      summary,
      totalNotifications,
      totalUnread
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
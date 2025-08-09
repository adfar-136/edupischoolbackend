const express = require('express');
const router = express.Router();
const Forum = require('../models/Forum');
const Topic = require('../models/Topic');
const Reply = require('../models/Reply');
const { authMiddleware, studentAuthMiddleware } = require('../middleware/auth');

// Middleware to check if user is admin or student
const checkAuth = async (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ message: 'Access denied. No token provided.' });
  }

  try {
    // Try admin auth first
    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    if (decoded.adminId) {
      const Admin = require('../models/Admin');
      const admin = await Admin.findById(decoded.adminId).select('-password');
      if (admin) {
        req.user = admin;
        req.userType = 'Admin';
        req.userId = admin._id;
        return next();
      }
    }
    
    if (decoded.studentId) {
      const Student = require('../models/Student');
      const student = await Student.findById(decoded.studentId).select('-password');
      if (student) {
        req.user = student;
        req.userType = 'Student';
        req.userId = student._id;
        return next();
      }
    }
    
    return res.status(401).json({ message: 'Invalid token.' });
  } catch (error) {
    res.status(401).json({ message: 'Invalid token.' });
  }
};

// GET /api/forums - Get all forums
router.get('/', async (req, res) => {
  try {
    const forums = await Forum.find({ isActive: true })
      .populate('createdBy', 'username studentName email')
      .populate('courseId', 'title')
      .sort({ category: 1, lastActivity: -1 });
    
    res.json(forums);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// GET /api/forums/:id - Get specific forum
router.get('/:id', async (req, res) => {
  try {
    const forum = await Forum.findById(req.params.id)
      .populate('createdBy', 'username studentName email')
      .populate('courseId', 'title');
    
    if (!forum) {
      return res.status(404).json({ message: 'Forum not found' });
    }
    
    res.json(forum);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// POST /api/forums - Create new forum (Admin only)
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { name, description, category, courseId } = req.body;
    
    const forum = new Forum({
      name,
      description,
      category,
      courseId: courseId || null,
      createdBy: req.admin._id,
      createdByModel: 'Admin'
    });
    
    await forum.save();
    
    const populatedForum = await Forum.findById(forum._id)
      .populate('createdBy', 'username email')
      .populate('courseId', 'title');
    
    res.status(201).json(populatedForum);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// GET /api/forums/:forumId/topics - Get topics in a forum
router.get('/:forumId/topics', async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;
    
    const topics = await Topic.find({ forumId: req.params.forumId })
      .populate('authorId', 'username studentName email')
      .populate('lastReplyBy.authorId', 'username studentName email')
      .sort({ isPinned: -1, lastReplyAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const totalTopics = await Topic.countDocuments({ forumId: req.params.forumId });
    
    res.json({
      topics,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalTopics / limit),
        totalTopics,
        hasNext: skip + topics.length < totalTopics,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// POST /api/forums/:forumId/topics - Create new topic
router.post('/:forumId/topics', checkAuth, async (req, res) => {
  try {
    const { title, content, tags } = req.body;
    
    const forum = await Forum.findById(req.params.forumId);
    if (!forum) {
      return res.status(404).json({ message: 'Forum not found' });
    }
    
    const authorName = req.userType === 'Admin' ? req.user.username : req.user.studentName;
    
    const topic = new Topic({
      title,
      content,
      forumId: req.params.forumId,
      authorId: req.userId,
      authorModel: req.userType,
      tags: tags || [],
      lastReplyBy: {
        authorId: req.userId,
        authorModel: req.userType,
        authorName
      }
    });
    
    await topic.save();
    
    // Update forum stats
    await Forum.findByIdAndUpdate(req.params.forumId, {
      $inc: { topicsCount: 1 },
      lastActivity: new Date()
    });
    
    const populatedTopic = await Topic.findById(topic._id)
      .populate('authorId', 'username studentName email');
    
    res.status(201).json(populatedTopic);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// GET /api/forums/topics/:topicId - Get specific topic with replies
router.get('/topics/:topicId', async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;
    
    const topic = await Topic.findById(req.params.topicId)
      .populate('authorId', 'username studentName email')
      .populate('forumId', 'name');
    
    if (!topic) {
      return res.status(404).json({ message: 'Topic not found' });
    }
    
    // Increment views count
    await Topic.findByIdAndUpdate(req.params.topicId, {
      $inc: { viewsCount: 1 }
    });
    
    const replies = await Reply.find({ topicId: req.params.topicId })
      .populate('authorId', 'username studentName email')
      .populate('parentReplyId')
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const totalReplies = await Reply.countDocuments({ topicId: req.params.topicId });
    
    res.json({
      topic,
      replies,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalReplies / limit),
        totalReplies,
        hasNext: skip + replies.length < totalReplies,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// POST /api/forums/topics/:topicId/replies - Create new reply
router.post('/topics/:topicId/replies', checkAuth, async (req, res) => {
  try {
    const { content, parentReplyId } = req.body;
    
    const topic = await Topic.findById(req.params.topicId);
    if (!topic) {
      return res.status(404).json({ message: 'Topic not found' });
    }
    
    if (topic.isLocked) {
      return res.status(403).json({ message: 'Topic is locked' });
    }
    
    const authorName = req.userType === 'Admin' ? req.user.username : req.user.studentName;
    
    const reply = new Reply({
      content,
      topicId: req.params.topicId,
      authorId: req.userId,
      authorModel: req.userType,
      parentReplyId: parentReplyId || null
    });
    
    await reply.save();
    
    // Update topic and forum stats
    await Topic.findByIdAndUpdate(req.params.topicId, {
      $inc: { repliesCount: 1 },
      lastReplyAt: new Date(),
      lastReplyBy: {
        authorId: req.userId,
        authorModel: req.userType,
        authorName
      }
    });
    
    await Forum.findByIdAndUpdate(topic.forumId, {
      $inc: { repliesCount: 1 },
      lastActivity: new Date()
    });
    
    const populatedReply = await Reply.findById(reply._id)
      .populate('authorId', 'username studentName email');
    
    res.status(201).json(populatedReply);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// PUT /api/forums/replies/:replyId/like - Toggle like on reply
router.put('/replies/:replyId/like', checkAuth, async (req, res) => {
  try {
    const reply = await Reply.findById(req.params.replyId);
    if (!reply) {
      return res.status(404).json({ message: 'Reply not found' });
    }
    
    const existingLike = reply.likes.find(
      like => like.userId.toString() === req.userId.toString() && like.userModel === req.userType
    );
    
    if (existingLike) {
      // Remove like
      reply.likes = reply.likes.filter(
        like => !(like.userId.toString() === req.userId.toString() && like.userModel === req.userType)
      );
      reply.likesCount = Math.max(0, reply.likesCount - 1);
    } else {
      // Add like
      reply.likes.push({
        userId: req.userId,
        userModel: req.userType
      });
      reply.likesCount += 1;
    }
    
    await reply.save();
    res.json({ liked: !existingLike, likesCount: reply.likesCount });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// DELETE /api/forums/topics/:topicId - Delete topic (Author or Admin only)
router.delete('/topics/:topicId', checkAuth, async (req, res) => {
  try {
    const topic = await Topic.findById(req.params.topicId);
    if (!topic) {
      return res.status(404).json({ message: 'Topic not found' });
    }
    
    // Check if user is author or admin
    const isAuthor = topic.authorId.toString() === req.userId.toString() && topic.authorModel === req.userType;
    const isAdmin = req.userType === 'Admin';
    
    if (!isAuthor && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to delete this topic' });
    }
    
    // Delete all replies for this topic
    await Reply.deleteMany({ topicId: req.params.topicId });
    
    // Delete the topic
    await Topic.findByIdAndDelete(req.params.topicId);
    
    // Update forum stats
    const repliesCount = await Reply.countDocuments({ topicId: req.params.topicId });
    await Forum.findByIdAndUpdate(topic.forumId, {
      $inc: { 
        topicsCount: -1,
        repliesCount: -repliesCount
      }
    });
    
    res.json({ message: 'Topic deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
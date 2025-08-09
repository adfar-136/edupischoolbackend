const express = require('express');
const router = express.Router();
const Enrollment = require('../models/Enrollment');
const Course = require('../models/Course');
const Student = require('../models/Student');
const { authMiddleware } = require('../middleware/auth');

// GET /api/enrollments - Get all enrollment requests (Admin only)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const enrollments = await Enrollment.find()
      .populate('studentId', 'studentName email phone')
      .populate('courseId', 'title price instructor')
      .populate('approvedBy', 'username email')
      .sort({ requestedAt: -1 });
    
    res.json(enrollments);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// GET /api/enrollments/student/:studentId - Get enrollments for a specific student
router.get('/student/:studentId', async (req, res) => {
  try {
    const enrollments = await Enrollment.find({ studentId: req.params.studentId })
      .populate('courseId', 'title price instructor image level duration')
      .sort({ requestedAt: -1 });
    
    res.json(enrollments);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// POST /api/enrollments - Create enrollment request
router.post('/', async (req, res) => {
  try {
    const { studentId, courseId } = req.body;
    
    // Check if already enrolled or has pending request
    const existingEnrollment = await Enrollment.findOne({ studentId, courseId });
    if (existingEnrollment) {
      return res.status(400).json({ 
        message: `You already have a ${existingEnrollment.status} enrollment for this course` 
      });
    }
    
    // Check course enrollment limit
    const course = await Course.findById(courseId);
    if (course.maxEnrollments) {
      const currentEnrollments = await Enrollment.countDocuments({ 
        courseId, 
        status: 'approved' 
      });
      if (currentEnrollments >= course.maxEnrollments) {
        return res.status(400).json({ message: 'Course enrollment limit reached' });
      }
    }
    
    const enrollment = new Enrollment({
      studentId,
      courseId
    });
    
    await enrollment.save();
    await enrollment.populate(['studentId', 'courseId']);
    
    res.status(201).json({
      message: 'Enrollment request submitted successfully',
      enrollment
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// PUT /api/enrollments/:id/approve - Approve enrollment (Admin only)
router.put('/:id/approve', authMiddleware, async (req, res) => {
  try {
    const { adminId, paymentReceived, feesPaid } = req.body;
    
    const enrollment = await Enrollment.findById(req.params.id);
    if (!enrollment) {
      return res.status(404).json({ message: 'Enrollment not found' });
    }
    
    if (enrollment.status !== 'pending') {
      return res.status(400).json({ message: 'Enrollment is not in pending status' });
    }
    
    enrollment.status = 'approved';
    enrollment.approvedAt = new Date();
    enrollment.approvedBy = adminId;
    enrollment.enrollmentDate = new Date();
    
    if (paymentReceived) {
      enrollment.paymentStatus = 'paid';
      enrollment.feesPaid = feesPaid || 0;
    }
    
    await enrollment.save();
    
    // Update course enrollment count
    await Course.findByIdAndUpdate(enrollment.courseId, {
      $inc: { enrollmentCount: 1 }
    });
    
    await enrollment.populate(['studentId', 'courseId', 'approvedBy']);
    
    res.json({
      message: 'Enrollment approved successfully',
      enrollment
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// PUT /api/enrollments/:id/reject - Reject enrollment (Admin only)
router.put('/:id/reject', authMiddleware, async (req, res) => {
  try {
    const { adminId, reason } = req.body;
    
    const enrollment = await Enrollment.findById(req.params.id);
    if (!enrollment) {
      return res.status(404).json({ message: 'Enrollment not found' });
    }
    
    if (enrollment.status !== 'pending') {
      return res.status(400).json({ message: 'Enrollment is not in pending status' });
    }
    
    enrollment.status = 'rejected';
    enrollment.approvedBy = adminId;
    enrollment.rejectionReason = reason;
    
    await enrollment.save();
    await enrollment.populate(['studentId', 'courseId', 'approvedBy']);
    
    res.json({
      message: 'Enrollment rejected',
      enrollment
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// PUT /api/enrollments/:id/payment - Update payment status (Admin only)
router.put('/:id/payment', authMiddleware, async (req, res) => {
  try {
    const { paymentStatus, feesPaid, paymentMethod } = req.body;
    
    const enrollment = await Enrollment.findByIdAndUpdate(
      req.params.id,
      {
        paymentStatus,
        feesPaid,
        paymentMethod
      },
      { new: true }
    ).populate(['studentId', 'courseId']);
    
    if (!enrollment) {
      return res.status(404).json({ message: 'Enrollment not found' });
    }
    
    res.json({
      message: 'Payment status updated',
      enrollment
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// GET /api/enrollments/:id/progress - Get enrollment progress
router.get('/:id/progress', async (req, res) => {
  try {
    const enrollment = await Enrollment.findById(req.params.id)
      .populate('courseId')
      .populate('progress.completedLectures.lectureId')
      .populate('progress.completedAssessments.assessmentId');
    
    if (!enrollment) {
      return res.status(404).json({ message: 'Enrollment not found' });
    }
    
    res.json(enrollment.progress);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// POST /api/enrollments/:id/complete-lecture - Mark lecture as completed
router.post('/:id/complete-lecture', async (req, res) => {
  try {
    const { lectureId } = req.body;
    
    const enrollment = await Enrollment.findById(req.params.id);
    if (!enrollment) {
      return res.status(404).json({ message: 'Enrollment not found' });
    }
    
    // Check if lecture already completed
    const alreadyCompleted = enrollment.progress.completedLectures.some(
      cl => cl.lectureId.toString() === lectureId
    );
    
    if (!alreadyCompleted) {
      enrollment.progress.completedLectures.push({ lectureId });
      await enrollment.save();
    }
    
    res.json({ message: 'Lecture marked as completed' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
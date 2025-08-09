const express = require('express');
const router = express.Router();
const Assessment = require('../models/Assessment');
const { authMiddleware } = require('../middleware/auth');

// GET /api/assessments/course/:courseId - Get all assessments for a course
router.get('/course/:courseId', async (req, res) => {
  try {
    const assessments = await Assessment.find({ courseId: req.params.courseId })
      .populate('courseId', 'title')
      .sort({ createdAt: -1 });
    
    res.json(assessments);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// GET /api/assessments/:id - Get specific assessment
router.get('/:id', async (req, res) => {
  try {
    const assessment = await Assessment.findById(req.params.id)
      .populate('courseId', 'title');
    
    if (!assessment) {
      return res.status(404).json({ message: 'Assessment not found' });
    }
    
    res.json(assessment);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// POST /api/assessments - Create new assessment
router.post('/', authMiddleware, async (req, res) => {
  try {
    const {
      courseId,
      moduleId,
      title,
      description,
      type,
      questions,
      timeLimit,
      totalPoints,
      passingScore,
      dueDate
    } = req.body;
    
    const assessment = new Assessment({
      courseId,
      moduleId,
      title,
      description,
      type,
      questions: questions || [],
      timeLimit,
      totalPoints: totalPoints || 0,
      passingScore: passingScore || 60,
      dueDate
    });
    
    await assessment.save();
    await assessment.populate('courseId', 'title');
    
    res.status(201).json(assessment);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// PUT /api/assessments/:id - Update assessment
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const {
      title,
      description,
      type,
      questions,
      timeLimit,
      totalPoints,
      passingScore,
      isActive,
      dueDate
    } = req.body;
    
    const assessment = await Assessment.findByIdAndUpdate(
      req.params.id,
      {
        title,
        description,
        type,
        questions,
        timeLimit,
        totalPoints,
        passingScore,
        isActive,
        dueDate
      },
      { new: true }
    ).populate('courseId', 'title');
    
    if (!assessment) {
      return res.status(404).json({ message: 'Assessment not found' });
    }
    
    res.json(assessment);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// DELETE /api/assessments/:id - Delete assessment
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const assessment = await Assessment.findByIdAndDelete(req.params.id);
    
    if (!assessment) {
      return res.status(404).json({ message: 'Assessment not found' });
    }
    
    res.json({ message: 'Assessment deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// POST /api/assessments/:id/questions - Add question to assessment
router.post('/:id/questions', authMiddleware, async (req, res) => {
  try {
    const { question, type, options, correctAnswer, points } = req.body;
    
    const assessment = await Assessment.findById(req.params.id);
    if (!assessment) {
      return res.status(404).json({ message: 'Assessment not found' });
    }
    
    assessment.questions.push({
      question,
      type,
      options: options || [],
      correctAnswer,
      points: points || 1
    });
    
    await assessment.save();
    res.json(assessment);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// DELETE /api/assessments/:id/questions/:questionId - Delete question
router.delete('/:id/questions/:questionId', authMiddleware, async (req, res) => {
  try {
    const assessment = await Assessment.findById(req.params.id);
    if (!assessment) {
      return res.status(404).json({ message: 'Assessment not found' });
    }
    
    assessment.questions.id(req.params.questionId).remove();
    await assessment.save();
    
    res.json({ message: 'Question deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
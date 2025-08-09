const express = require('express');
const router = express.Router();
const Progress = require('../models/Progress');
const Curriculum = require('../models/Curriculum');
const Assessment = require('../models/Assessment');
const Enrollment = require('../models/Enrollment');
const { studentAuthMiddleware } = require('../middleware/auth');

// Get student progress for a course
router.get('/course/:courseId', studentAuthMiddleware, async (req, res) => {
  try {
    const { courseId } = req.params;
    const studentId = req.student.id;

    let progress = await Progress.findOne({ studentId, courseId })
      .populate('assessmentAttempts.assessmentId', 'title type totalPoints');

    if (!progress) {
      // Create initial progress record
      const enrollment = await Enrollment.findOne({ studentId, courseId });
      if (!enrollment) {
        return res.status(404).json({ message: 'Enrollment not found' });
      }

      // Get curriculum and assessments to set totals
      const curriculum = await Curriculum.findOne({ courseId });
      const assessments = await Assessment.find({ courseId });

      const totalLectures = curriculum ? curriculum.modules.reduce((total, module) => total + module.lectures.length, 0) : 0;
      const totalAssessments = assessments.length;

      progress = new Progress({
        studentId,
        courseId,
        enrollmentId: enrollment._id,
        totalLectures,
        totalAssessments
      });

      await progress.save();
    }

    res.json(progress);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Mark lecture as complete
router.post('/lecture/:lectureId/complete', studentAuthMiddleware, async (req, res) => {
  try {
    const { lectureId } = req.params;
    const { courseId, watchTime } = req.body;
    const studentId = req.student.id;

    let progress = await Progress.findOne({ studentId, courseId });
    
    if (!progress) {
      return res.status(404).json({ message: 'Progress record not found' });
    }

    // Check if lecture is already completed
    const existingLecture = progress.lectureProgress.find(lp => lp.lectureId.toString() === lectureId);
    
    if (existingLecture) {
      if (!existingLecture.completed) {
        existingLecture.completed = true;
        existingLecture.completedAt = new Date();
        existingLecture.watchTime = watchTime || 0;
        progress.completedLectures += 1;
      }
    } else {
      progress.lectureProgress.push({
        lectureId,
        completed: true,
        completedAt: new Date(),
        watchTime: watchTime || 0
      });
      progress.completedLectures += 1;
    }

    progress.calculateProgress();
    progress.lastAccessed = new Date();
    await progress.save();

    // Update enrollment progress
    await Enrollment.findByIdAndUpdate(progress.enrollmentId, {
      'progress.overallProgress': progress.overallProgress,
      'progress.lastAccessed': new Date()
    });

    res.json(progress);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Submit quiz attempt
router.post('/assessment/:assessmentId/attempt', studentAuthMiddleware, async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const { courseId, answers, timeSpent } = req.body;
    const studentId = req.student.id;

    const assessment = await Assessment.findById(assessmentId);
    if (!assessment) {
      return res.status(404).json({ message: 'Assessment not found' });
    }

    // Calculate score
    let score = 0;
    const totalPoints = assessment.totalPoints || assessment.questions.reduce((total, q) => total + (q.points || 1), 0);

    assessment.questions.forEach((question, index) => {
      const userAnswer = answers.find(a => a.questionIndex === index);
      if (!userAnswer) return;

      if (question.type === 'multiple-choice') {
        const correctOption = question.options.find(opt => opt.isCorrect);
        const userSelectedOption = question.options[userAnswer.answer];
        if (userSelectedOption && userSelectedOption.isCorrect) {
          score += question.points || 1;
        }
      } else if (question.type === 'true-false') {
        if (userAnswer.answer === question.correctAnswer) {
          score += question.points || 1;
        }
      } else if (question.type === 'short-answer') {
        // For now, we'll need manual grading or more sophisticated matching
        // You could implement fuzzy matching here
        if (userAnswer.answer && question.correctAnswer && 
            userAnswer.answer.toLowerCase().trim() === question.correctAnswer.toLowerCase().trim()) {
          score += question.points || 1;
        }
      }
    });

    let progress = await Progress.findOne({ studentId, courseId });
    if (!progress) {
      return res.status(404).json({ message: 'Progress record not found' });
    }

    // Add assessment attempt
    const attemptData = {
      assessmentId,
      score,
      totalPoints,
      answers,
      timeSpent: timeSpent || 0,
      completedAt: new Date()
    };

    progress.assessmentAttempts.push(attemptData);

    // Check if this is the first completion of this assessment
    const previousAttempts = progress.assessmentAttempts.filter(
      attempt => attempt.assessmentId.toString() === assessmentId
    );
    
    if (previousAttempts.length === 1) { // First attempt
      progress.completedAssessments += 1;
    }

    progress.calculateProgress();
    progress.lastAccessed = new Date();
    await progress.save();

    // Update enrollment progress
    await Enrollment.findByIdAndUpdate(progress.enrollmentId, {
      'progress.overallProgress': progress.overallProgress,
      'progress.lastAccessed': new Date()
    });

    // Return the attempt result
    res.json({
      score,
      totalPoints,
      percentage: Math.round((score / totalPoints) * 100),
      passed: (score / totalPoints) * 100 >= (assessment.passingScore || 60),
      attempt: attemptData,
      overallProgress: progress.overallProgress
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get assessment attempts for a student
router.get('/assessment/:assessmentId/attempts', studentAuthMiddleware, async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const studentId = req.student.id;

    const progress = await Progress.findOne({ studentId })
      .populate('assessmentAttempts.assessmentId', 'title type totalPoints passingScore');

    if (!progress) {
      return res.json({ attempts: [] });
    }

    const attempts = progress.assessmentAttempts.filter(
      attempt => attempt.assessmentId._id.toString() === assessmentId
    );

    res.json({ attempts });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
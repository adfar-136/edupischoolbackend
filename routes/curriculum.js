const express = require('express');
const router = express.Router();
const Curriculum = require('../models/Curriculum');
const Assessment = require('../models/Assessment');
const { authMiddleware } = require('../middleware/auth');

// GET /api/curriculum/course/:courseId - Get curriculum modules for a course
router.get('/course/:courseId', async (req, res) => {
  try {
    const curriculum = await Curriculum.findOne({ courseId: req.params.courseId })
      .populate('courseId', 'title');
    
    if (!curriculum) {
      return res.json([]); // Return empty array if no curriculum exists
    }
    
    // Return the modules array which includes lectures
    res.json(curriculum.modules || []);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// GET /api/curriculum/:courseId - Get curriculum for a course (full document)
router.get('/:courseId', async (req, res) => {
  try {
    const curriculum = await Curriculum.findOne({ courseId: req.params.courseId })
      .populate('courseId', 'title');
    
    if (!curriculum) {
      return res.status(404).json({ message: 'Curriculum not found' });
    }
    
    res.json(curriculum);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// POST /api/curriculum - Create curriculum for a course
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { courseId, modules } = req.body;
    
    // Check if curriculum already exists
    const existingCurriculum = await Curriculum.findOne({ courseId });
    if (existingCurriculum) {
      return res.status(400).json({ message: 'Curriculum already exists for this course' });
    }
    
    const curriculum = new Curriculum({
      courseId,
      modules: modules || []
    });
    
    await curriculum.save();
    res.status(201).json(curriculum);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// PUT /api/curriculum/:courseId - Update curriculum
router.put('/:courseId', authMiddleware, async (req, res) => {
  try {
    const { modules, totalDuration } = req.body;
    
    const curriculum = await Curriculum.findOneAndUpdate(
      { courseId: req.params.courseId },
      { modules, totalDuration },
      { new: true, upsert: true }
    );
    
    res.json(curriculum);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// POST /api/curriculum/:courseId/modules - Add module to curriculum
router.post('/:courseId/modules', authMiddleware, async (req, res) => {
  try {
    const { title, description, order } = req.body;
    
    let curriculum = await Curriculum.findOne({ courseId: req.params.courseId });
    
    // Create curriculum if it doesn't exist
    if (!curriculum) {
      curriculum = new Curriculum({
        courseId: req.params.courseId,
        modules: []
      });
    }
    
    curriculum.modules.push({
      title,
      description,
      order: order || curriculum.modules.length + 1,
      lectures: []
    });
    
    await curriculum.save();
    res.json(curriculum);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// POST /api/curriculum/:courseId/modules/:moduleId/lectures - Add lecture to module
router.post('/:courseId/modules/:moduleId/lectures', authMiddleware, async (req, res) => {
  try {
    const { title, description, videoUrl, duration, order } = req.body;
    
    const curriculum = await Curriculum.findOne({ courseId: req.params.courseId });
    if (!curriculum) {
      return res.status(404).json({ message: 'Curriculum not found' });
    }
    
    const module = curriculum.modules.id(req.params.moduleId);
    if (!module) {
      return res.status(404).json({ message: 'Module not found' });
    }
    
    module.lectures.push({
      title,
      description,
      videoUrl,
      duration,
      order: order || module.lectures.length + 1
    });
    
    await curriculum.save();
    res.json(curriculum);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// DELETE /api/curriculum/:courseId/modules/:moduleId - Delete module
router.delete('/:courseId/modules/:moduleId', authMiddleware, async (req, res) => {
  try {
    const curriculum = await Curriculum.findOne({ courseId: req.params.courseId });
    if (!curriculum) {
      return res.status(404).json({ message: 'Curriculum not found' });
    }
    
    curriculum.modules.id(req.params.moduleId).remove();
    await curriculum.save();
    
    res.json({ message: 'Module deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// DELETE /api/curriculum/:courseId/modules/:moduleId/lectures/:lectureId - Delete lecture
router.delete('/:courseId/modules/:moduleId/lectures/:lectureId', authMiddleware, async (req, res) => {
  try {
    const curriculum = await Curriculum.findOne({ courseId: req.params.courseId });
    if (!curriculum) {
      return res.status(404).json({ message: 'Curriculum not found' });
    }
    
    const module = curriculum.modules.id(req.params.moduleId);
    if (!module) {
      return res.status(404).json({ message: 'Module not found' });
    }
    
    module.lectures.id(req.params.lectureId).remove();
    await curriculum.save();
    
    res.json({ message: 'Lecture deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
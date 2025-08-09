const express = require('express');
const router = express.Router();
const Registration = require('../models/Registration');
const { authMiddleware } = require('../middleware/auth');

// POST /api/registrations - Create new registration
router.post('/', async (req, res) => {
  try {
    const registration = new Registration(req.body);
    await registration.save();
    
    // Populate course details
    await registration.populate('courseId', 'title category instructor');
    
    res.status(201).json({
      message: 'Registration successful! We will contact you soon.',
      registration
    });
  } catch (error) {
    res.status(400).json({ 
      message: 'Error creating registration', 
      error: error.message 
    });
  }
});

// GET /api/registrations - Get all registrations (Admin only)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const registrations = await Registration.find()
      .populate('courseId', 'title category instructor')
      .sort({ createdAt: -1 });
    
    res.json(registrations);
  } catch (error) {
    res.status(500).json({ 
      message: 'Server error', 
      error: error.message 
    });
  }
});

// PUT /api/registrations/:id - Update registration status (Admin only)
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const registration = await Registration.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true }
    ).populate('courseId', 'title category instructor');
    
    if (!registration) {
      return res.status(404).json({ message: 'Registration not found' });
    }
    
    res.json(registration);
  } catch (error) {
    res.status(400).json({ 
      message: 'Error updating registration', 
      error: error.message 
    });
  }
});

module.exports = router;
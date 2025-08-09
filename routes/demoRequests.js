const express = require('express');
const router = express.Router();
const DemoRequest = require('../models/DemoRequest');
const { authMiddleware } = require('../middleware/auth');

// Create a new demo request (public route)
router.post('/', async (req, res) => {
  try {
    const { name, email, phone, course, preferredTime, message } = req.body;

    // Basic validation
    if (!name || !email || !phone) {
      return res.status(400).json({ 
        message: 'Name, email, and phone are required fields' 
      });
    }

    // Check if email already has a pending demo request
    const existingRequest = await DemoRequest.findOne({ 
      email, 
      status: 'pending' 
    });

    if (existingRequest) {
      return res.status(400).json({ 
        message: 'You already have a pending demo request. We will contact you soon.' 
      });
    }

    const demoRequest = new DemoRequest({
      name,
      email,
      phone,
      course,
      preferredTime,
      message
    });

    await demoRequest.save();

    res.status(201).json({
      message: 'Demo request submitted successfully! We will contact you soon.',
      demoRequest: {
        id: demoRequest._id,
        name: demoRequest.name,
        email: demoRequest.email,
        course: demoRequest.course,
        preferredTime: demoRequest.preferredTime,
        status: demoRequest.status,
        createdAt: demoRequest.createdAt
      }
    });
  } catch (error) {
    console.error('Error creating demo request:', error);
    res.status(500).json({ 
      message: 'Failed to submit demo request. Please try again.' 
    });
  }
});

// Get all demo requests (admin only)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    
    // Build filter
    const filter = {};
    if (status && status !== 'all') {
      filter.status = status;
    }

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Get demo requests with pagination
    const demoRequests = await DemoRequest.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count for pagination
    const total = await DemoRequest.countDocuments(filter);

    // Get status counts for dashboard stats
    const statusCounts = await DemoRequest.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const stats = {
      total,
      pending: 0,
      scheduled: 0,
      completed: 0,
      cancelled: 0
    };

    statusCounts.forEach(item => {
      stats[item._id] = item.count;
    });

    res.json({
      demoRequests,
      pagination: {
        current: parseInt(page),
        total: Math.ceil(total / limit),
        hasNext: skip + demoRequests.length < total,
        hasPrev: page > 1
      },
      stats
    });
  } catch (error) {
    console.error('Error fetching demo requests:', error);
    res.status(500).json({ 
      message: 'Failed to fetch demo requests' 
    });
  }
});

// Get a specific demo request (admin only)
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const demoRequest = await DemoRequest.findById(req.params.id);
    
    if (!demoRequest) {
      return res.status(404).json({ message: 'Demo request not found' });
    }

    res.json(demoRequest);
  } catch (error) {
    console.error('Error fetching demo request:', error);
    res.status(500).json({ message: 'Failed to fetch demo request' });
  }
});

// Update demo request status (admin only)
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { status, scheduledDate, notes } = req.body;
    
    const updateData = { updatedAt: Date.now() };
    
    if (status) updateData.status = status;
    if (scheduledDate) updateData.scheduledDate = new Date(scheduledDate);
    if (notes !== undefined) updateData.notes = notes;

    const demoRequest = await DemoRequest.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!demoRequest) {
      return res.status(404).json({ message: 'Demo request not found' });
    }

    res.json({
      message: 'Demo request updated successfully',
      demoRequest
    });
  } catch (error) {
    console.error('Error updating demo request:', error);
    res.status(500).json({ message: 'Failed to update demo request' });
  }
});

// Delete demo request (admin only)
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const demoRequest = await DemoRequest.findByIdAndDelete(req.params.id);
    
    if (!demoRequest) {
      return res.status(404).json({ message: 'Demo request not found' });
    }

    res.json({ message: 'Demo request deleted successfully' });
  } catch (error) {
    console.error('Error deleting demo request:', error);
    res.status(500).json({ message: 'Failed to delete demo request' });
  }
});

module.exports = router;
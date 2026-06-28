import express from 'express';
import { db } from '../models/index.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

// @desc    Get queries (Admin: all, Student: only their own)
// @route   GET /api/queries
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      const queries = await db.find('Query', {});
      queries.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      res.json(queries);
    } else {
      const queries = await db.find('Query', { studentId: req.user.id });
      queries.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      res.json(queries);
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching queries', error: error.message });
  }
});

// @desc    Create a student query
// @route   POST /api/queries
// @access  Private
router.post('/', protect, async (req, res) => {
  const { subject, message } = req.body;

  if (!subject || !message) {
    return res.status(400).json({ message: 'Please enter all fields' });
  }

  try {
    const newQuery = await db.create('Query', {
      studentId: req.user.id,
      studentName: req.user.name,
      subject,
      message,
      status: 'open',
      response: '',
      createdAt: new Date().toISOString()
    });

    res.status(201).json(newQuery);
  } catch (error) {
    res.status(500).json({ message: 'Server error creating query', error: error.message });
  }
});

// @desc    Resolve/respond to a student query
// @route   PUT /api/queries/:id/resolve
// @access  Private/Admin
router.put('/:id/resolve', protect, adminOnly, async (req, res) => {
  const { response } = req.body;

  if (!response) {
    return res.status(400).json({ message: 'Please enter a response message' });
  }

  try {
    const query = await db.findById('Query', req.params.id);
    if (!query) {
      return res.status(404).json({ message: 'Query not found' });
    }

    const updatedQuery = await db.findByIdAndUpdate('Query', req.params.id, {
      status: 'resolved',
      response
    });

    res.json(updatedQuery);
  } catch (error) {
    res.status(500).json({ message: 'Server error resolving query', error: error.message });
  }
});

export default router;

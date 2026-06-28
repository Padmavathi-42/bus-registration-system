import express from 'express';
import { db } from '../models/index.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

// @desc    Get all active bus routes
// @route   GET /api/routes
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const routes = await db.find('Route', { active: true });
    res.json(routes);
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching routes', error: error.message });
  }
});

// @desc    Create a new bus route
// @route   POST /api/routes
// @access  Private/Admin
router.post('/', protect, adminOnly, async (req, res) => {
  const { routeName, type, stops, ticketPrice, departureTime, totalSeats } = req.body;

  if (!routeName || !type || !ticketPrice || !departureTime || !totalSeats) {
    return res.status(400).json({ message: 'Please enter all required fields' });
  }

  try {
    const newRoute = await db.create('Route', {
      routeName,
      type, // 'long-distance' | 'short-distance'
      stops: Array.isArray(stops) ? stops : stops.split(',').map(s => s.trim()),
      ticketPrice: Number(ticketPrice),
      departureTime,
      totalSeats: Number(totalSeats),
      availableSeats: Number(totalSeats),
      active: true
    });

    res.status(201).json(newRoute);
  } catch (error) {
    res.status(500).json({ message: 'Server error creating route', error: error.message });
  }
});

// @desc    Update a bus route
// @route   PUT /api/routes/:id
// @access  Private/Admin
router.put('/:id', protect, adminOnly, async (req, res) => {
  const { routeName, type, stops, ticketPrice, departureTime, totalSeats, availableSeats, active } = req.body;

  try {
    const route = await db.findById('Route', req.params.id);
    if (!route) {
      return res.status(404).json({ message: 'Route not found' });
    }

    const updatedData = {};
    if (routeName !== undefined) updatedData.routeName = routeName;
    if (type !== undefined) updatedData.type = type;
    if (stops !== undefined) updatedData.stops = Array.isArray(stops) ? stops : stops.split(',').map(s => s.trim());
    if (ticketPrice !== undefined) updatedData.ticketPrice = Number(ticketPrice);
    if (departureTime !== undefined) updatedData.departureTime = departureTime;
    if (totalSeats !== undefined) updatedData.totalSeats = Number(totalSeats);
    if (availableSeats !== undefined) updatedData.availableSeats = Number(availableSeats);
    if (active !== undefined) updatedData.active = active;

    const updatedRoute = await db.findByIdAndUpdate('Route', req.params.id, updatedData);
    res.json(updatedRoute);
  } catch (error) {
    res.status(500).json({ message: 'Server error updating route', error: error.message });
  }
});

// @desc    Delete a bus route (Soft delete by deactivating)
// @route   DELETE /api/routes/:id
// @access  Private/Admin
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const route = await db.findById('Route', req.params.id);
    if (!route) {
      return res.status(404).json({ message: 'Route not found' });
    }

    // Soft delete
    await db.findByIdAndUpdate('Route', req.params.id, { active: false });
    res.json({ message: 'Route deactivated successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error deleting route', error: error.message });
  }
});

export default router;

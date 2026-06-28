import express from 'express';
import { db } from '../models/index.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

// @desc    Get tickets (Admin: all, Student: only their own)
// @route   GET /api/tickets
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      const tickets = await db.find('Ticket', {});
      // Sort newest first
      tickets.sort((a, b) => new Date(b.bookingDate) - new Date(a.bookingDate));
      res.json(tickets);
    } else {
      const tickets = await db.find('Ticket', { studentId: req.user.id });
      tickets.sort((a, b) => new Date(b.bookingDate) - new Date(a.bookingDate));
      res.json(tickets);
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching tickets', error: error.message });
  }
});

// @desc    Book a new ticket / Register for bus
// @route   POST /api/tickets
// @access  Private
router.post('/', protect, async (req, res) => {
  const { routeId, journeyDate } = req.body;

  if (!routeId || !journeyDate) {
    return res.status(400).json({ message: 'Please provide Route and Journey Date' });
  }

  try {
    const route = await db.findById('Route', routeId);
    if (!route || !route.active) {
      return res.status(404).json({ message: 'Selected route is inactive or does not exist' });
    }

    if (route.availableSeats <= 0) {
      return res.status(400).json({ message: 'No seats available on this route' });
    }

    // Check if student already has a pending ticket for this journey date
    const existingTicket = await db.findOne('Ticket', {
      studentId: req.user.id,
      journeyDate,
      status: 'pending'
    });

    if (existingTicket) {
      return res.status(400).json({ message: 'You already have a pending registration for this date' });
    }

    // Calculate queue waiting number and estimated waiting time
    // Find all pending tickets on this route
    const allPending = await db.find('Ticket', { routeId, status: 'pending' });
    const waitingNumber = allPending.length + 1;
    
    // Each person takes about 3 minutes of admin processing time (money collection/verification)
    const estimatedWaitingTime = waitingNumber * 3; 

    const newTicket = await db.create('Ticket', {
      studentId: req.user.id,
      studentName: req.user.name,
      rollNumber: req.user.rollNumber,
      routeId,
      routeName: route.routeName,
      journeyDate,
      status: 'pending',
      waitingNumber,
      estimatedWaitingTime,
      alertSent: false,
      bookingDate: new Date().toISOString()
    });

    res.status(201).json(newTicket);
  } catch (error) {
    res.status(500).json({ message: 'Server error creating booking', error: error.message });
  }
});

// @desc    Approve a booking ticket (RTC Admin collects money/approves)
// @route   POST /api/tickets/:id/approve
// @access  Private/Admin
router.post('/:id/approve', protect, adminOnly, async (req, res) => {
  try {
    const ticket = await db.findById('Ticket', req.params.id);
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    if (ticket.status === 'approved') {
      return res.status(400).json({ message: 'Ticket is already approved' });
    }

    const route = await db.findById('Route', ticket.routeId);
    if (!route) {
      return res.status(404).json({ message: 'Route not found' });
    }

    if (route.availableSeats <= 0) {
      return res.status(400).json({ message: 'No seats available to approve this registration' });
    }

    // Update route available seats
    await db.findByIdAndUpdate('Route', route.id, {
      availableSeats: route.availableSeats - 1
    });

    // Update this ticket status
    const updatedTicket = await db.findByIdAndUpdate('Ticket', req.params.id, {
      status: 'approved',
      waitingNumber: 0,
      estimatedWaitingTime: 0,
      alertSent: false // Trigger new alert on frontend
    });

    // Recalculate waiting list numbers for other pending students on the same route
    const pendingTickets = await db.find('Ticket', { routeId: ticket.routeId, status: 'pending' });
    
    // Sort by booking date ascending
    pendingTickets.sort((a, b) => new Date(a.bookingDate) - new Date(b.bookingDate));

    for (let i = 0; i < pendingTickets.length; i++) {
      const pTicket = pendingTickets[i];
      const newWaitingNum = i + 1;
      const newWaitingTime = newWaitingNum * 3;
      await db.findByIdAndUpdate('Ticket', pTicket.id || pTicket._id, {
        waitingNumber: newWaitingNum,
        estimatedWaitingTime: newWaitingTime
      });
    }

    res.json({ message: 'Registration approved successfully', ticket: updatedRouteTicket(updatedTicket) });
  } catch (error) {
    res.status(500).json({ message: 'Server error during approval', error: error.message });
  }
});

// Helper to format response ticket
const updatedRouteTicket = (t) => {
  return { ...t, status: 'approved', waitingNumber: 0, estimatedWaitingTime: 0 };
};

// @desc    Cancel a ticket booking
// @route   POST /api/tickets/:id/cancel
// @access  Private
router.post('/:id/cancel', protect, async (req, res) => {
  try {
    const ticket = await db.findById('Ticket', req.params.id);
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    // Students can only cancel their own tickets; Admin can cancel any
    if (req.user.role !== 'admin' && ticket.studentId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to cancel this ticket' });
    }

    // If approved ticket is cancelled, add seat back
    if (ticket.status === 'approved') {
      const route = await db.findById('Route', ticket.routeId);
      if (route) {
        await db.findByIdAndUpdate('Route', route.id, {
          availableSeats: Math.min(route.totalSeats, route.availableSeats + 1)
        });
      }
    }

    const updatedTicket = await db.findByIdAndUpdate('Ticket', req.params.id, {
      status: 'cancelled',
      waitingNumber: 0,
      estimatedWaitingTime: 0,
      alertSent: false // Trigger new alert on frontend
    });

    // If it was pending, recalculate queue for others
    if (ticket.status === 'pending') {
      const pendingTickets = await db.find('Ticket', { routeId: ticket.routeId, status: 'pending' });
      pendingTickets.sort((a, b) => new Date(a.bookingDate) - new Date(b.bookingDate));

      for (let i = 0; i < pendingTickets.length; i++) {
        const pTicket = pendingTickets[i];
        const newWaitingNum = i + 1;
        const newWaitingTime = newWaitingNum * 3;
        await db.findByIdAndUpdate('Ticket', pTicket.id || pTicket._id, {
          waitingNumber: newWaitingNum,
          estimatedWaitingTime: newWaitingTime
        });
      }
    }

    res.json({ message: 'Registration cancelled successfully', ticket: updatedTicket });
  } catch (error) {
    res.status(500).json({ message: 'Server error during cancellation', error: error.message });
  }
});

// @desc    Get live ticket status alerts for student
// @route   GET /api/tickets/alerts
// @access  Private
router.get('/alerts', protect, async (req, res) => {
  try {
    // Find tickets belonging to student where alert has not been sent but status is approved/cancelled
    const alerts = await db.find('Ticket', {
      studentId: req.user.id,
      alertSent: false
    });

    // Mark these alerts as sent so they only pop up once
    for (let ticket of alerts) {
      await db.findByIdAndUpdate('Ticket', ticket.id || ticket._id, { alertSent: true });
    }

    res.json(alerts);
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching alerts', error: error.message });
  }
});

export default router;

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB, getDB } from './config/db.js';
import authRoutes from './routes/auth.js';
import routeRoutes from './routes/routes.js';
import ticketRoutes from './routes/tickets.js';
import queryRoutes from './routes/queries.js';
import { seedDatabase } from './seed.js';

dotenv.config();

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/routes', routeRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/queries', queryRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'College Bus Registration API is online.' });
});

// Background queue simulation logic
const runQueueSimulation = async () => {
  const db = getDB();
  try {
    const pendingTickets = await db.find('Ticket', { status: 'pending' });
    if (pendingTickets.length === 0) return;

    for (let ticket of pendingTickets) {
      const currentWaitingTime = ticket.estimatedWaitingTime;
      
      // Calculate age of the ticket (in seconds)
      const bookingTime = new Date(ticket.bookingDate).getTime();
      const now = new Date().getTime();
      const ageSeconds = (now - bookingTime) / 1000;

      // 1. If it's been pending for more than 45 seconds, simulate auto-approval by RTC (30% chance per tick)
      if (ageSeconds > 45 && Math.random() < 0.3) {
        console.log(`[Simulator] Auto-approving ticket for ${ticket.studentName} to ${ticket.routeName}`);
        
        const route = await db.findById('Route', ticket.routeId);
        if (route && route.availableSeats > 0) {
          // Decrement route seat count
          await db.findByIdAndUpdate('Route', route.id || route._id, {
            availableSeats: route.availableSeats - 1
          });

          // Approve ticket
          await db.findByIdAndUpdate('Ticket', ticket.id || ticket._id, {
            status: 'approved',
            waitingNumber: 0,
            estimatedWaitingTime: 0,
            alertSent: false // frontend will fetch this as a new alert
          });

          // Shift others on the same route
          const otherPending = await db.find('Ticket', { routeId: ticket.routeId, status: 'pending' });
          otherPending.sort((a, b) => new Date(a.bookingDate) - new Date(b.bookingDate));
          
          for (let i = 0; i < otherPending.length; i++) {
            const p = otherPending[i];
            // Skip the one we just approved if it is still in this list query
            if (p.id === ticket.id || p._id === ticket._id) continue;
            
            const newWaitingNum = i + 1;
            await db.findByIdAndUpdate('Ticket', p.id || p._id, {
              waitingNumber: newWaitingNum,
              estimatedWaitingTime: newWaitingNum * 3
            });
          }
        }
      } 
      // 2. Otherwise, just decrement wait time slightly to show countdown action (decrement by 1 minute every tick)
      else if (currentWaitingTime > 1) {
        await db.findByIdAndUpdate('Ticket', ticket.id || ticket._id, {
          estimatedWaitingTime: currentWaitingTime - 1
        });
      }
    }
  } catch (error) {
    console.error('[Simulator Error]', error.message);
  }
};

const PORT = process.env.PORT || 5000;

// Start DB connection, run seeds, and boot server
const startServer = async () => {
  await connectDB();
  await seedDatabase();

  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    
    // Run background queue simulator every 10 seconds
    setInterval(runQueueSimulation, 10000);
    console.log('⚙️ Background Queue Simulator engine started (10s intervals).');
  });
};

startServer();

import mongoose from 'mongoose';

const TicketSchema = new mongoose.Schema({
  studentId: { type: String, required: true },
  studentName: { type: String, required: true },
  rollNumber: { type: String, required: true },
  routeId: { type: String, required: true },
  routeName: { type: String, required: true },
  bookingDate: { type: Date, default: Date.now },
  journeyDate: { type: String, required: true },
  status: { type: String, enum: ['pending', 'approved', 'cancelled'], default: 'pending' },
  waitingNumber: { type: Number, default: 0 },
  estimatedWaitingTime: { type: Number, default: 0 }, // in minutes
  alertSent: { type: Boolean, default: false }
});

export default mongoose.models.Ticket || mongoose.model('Ticket', TicketSchema);

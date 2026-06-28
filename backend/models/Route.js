import mongoose from 'mongoose';

const RouteSchema = new mongoose.Schema({
  routeName: { type: String, required: true },
  type: { type: String, enum: ['long-distance', 'short-distance'], required: true },
  stops: [{ type: String }],
  ticketPrice: { type: Number, required: true },
  departureTime: { type: String, required: true },
  totalSeats: { type: Number, required: true },
  availableSeats: { type: Number, required: true },
  active: { type: Boolean, default: true }
});

export default mongoose.models.Route || mongoose.model('Route', RouteSchema);

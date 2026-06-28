import mongoose from 'mongoose';

const QuerySchema = new mongoose.Schema({
  studentId: { type: String, required: true },
  studentName: { type: String, required: true },
  subject: { type: String, required: true },
  message: { type: String, required: true },
  status: { type: String, enum: ['open', 'resolved'], default: 'open' },
  response: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.models.Query || mongoose.model('Query', QuerySchema);

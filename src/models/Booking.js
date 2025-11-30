import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  route: {
    from: { type: String, required: true },
    to: { type: String, required: true },
    date: { type: Date, required: true }
  },
  seats: [{
    seatNumber: { type: String, required: true },
    class: { type: String, enum: ['standard', 'comfort', 'luxury'], required: true }
  }],
  passengerName: { type: String, required: true },
  paymentMethod: { type: String, enum: ['mpesa', 'airtel', 'card'], required: true },
  totalAmount: { type: Number, required: true },
  status: { type: String, enum: ['pending', 'confirmed', 'cancelled'], default: 'pending' },
  bookingReference: { type: String, unique: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Generate booking reference before saving
bookingSchema.pre('save', function(next) {
  if (!this.bookingReference) {
    this.bookingReference = 'SB' + Date.now() + Math.random().toString(36).substr(2, 5).toUpperCase();
  }
  next();
});

export default mongoose.model('Booking', bookingSchema);

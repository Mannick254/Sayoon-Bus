import express from 'express';
import authMiddleware from '../middleware/authMiddleware.js';
import Booking from '../models/Booking.js';

const router = express.Router();

// Mock seat data - in production, this would come from a database
const mockSeats = {
  'nairobi-mombasa': {
    standard: ['1A', '1B', '2A', '2B', '3A', '3B', '4A', '4B'],
    comfort: ['5A', '5B', '6A', '6B'],
    luxury: ['7A', '7B']
  },
  'nairobi-kisumu': {
    standard: ['1A', '1B', '2A', '2B', '3A', '3B'],
    comfort: ['4A', '4B', '5A', '5B'],
    luxury: ['6A', '6B']
  }
};

// GET /api/seats/availability - Get seat availability for a route
router.get('/availability', async (req, res) => {
  try {
    const { from, to, date, class: seatClass } = req.query;

    if (!from || !to || !date) {
      return res.status(400).json({ error: 'From, to, and date are required' });
    }

    const routeKey = `${from.toLowerCase()}-${to.toLowerCase()}`;
    const allSeats = mockSeats[routeKey]?.[seatClass] || [];

    // Get booked seats for this route and date
    const bookedSeats = await Booking.find({
      'route.from': from,
      'route.to': to,
      'route.date': new Date(date),
      'seats.class': seatClass,
      status: { $ne: 'cancelled' }
    }).select('seats.seatNumber');

    const bookedSeatNumbers = bookedSeats.flatMap(booking =>
      booking.seats.map(seat => seat.seatNumber)
    );

    const seatAvailability = allSeats.map(seatNumber => ({
      seatNumber,
      available: !bookedSeatNumbers.includes(seatNumber)
    }));

    res.json({
      route: routeKey,
      date,
      class: seatClass,
      seats: seatAvailability
    });
  } catch (error) {
    console.error('Seat availability error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/seats/hold - Temporarily hold seats for booking
router.post('/hold', authMiddleware, async (req, res) => {
  try {
    const { route, seats, holdDuration = 10 } = req.body; // hold for 10 minutes by default

    if (!route || !seats || seats.length === 0) {
      return res.status(400).json({ error: 'Route and seats are required' });
    }

    // Check if seats are available
    const bookedSeats = await Booking.find({
      'route.from': route.from,
      'route.to': route.to,
      'route.date': new Date(route.date),
      'seats.seatNumber': { $in: seats.map(s => s.seatNumber) },
      status: { $in: ['pending', 'confirmed'] }
    });

    if (bookedSeats.length > 0) {
      return res.status(409).json({ error: 'Some seats are not available' });
    }

    // Create temporary booking with pending status
    const tempBooking = new Booking({
      user: req.user.id,
      route,
      seats,
      passengerName: 'TEMP_HOLD',
      paymentMethod: 'pending',
      totalAmount: 0,
      status: 'pending'
    });

    await tempBooking.save();

    // Set expiry for hold (in production, use a job queue)
    setTimeout(async () => {
      await Booking.findByIdAndUpdate(tempBooking._id, { status: 'cancelled' });
    }, holdDuration * 60 * 1000);

    res.json({
      message: 'Seats held successfully',
      holdId: tempBooking._id,
      expiresAt: new Date(Date.now() + holdDuration * 60 * 1000)
    });
  } catch (error) {
    console.error('Seat hold error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;

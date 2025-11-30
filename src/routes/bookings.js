import express from 'express';
import authMiddleware from '../middleware/authMiddleware.js';
import Booking from '../models/Booking.js';

const router = express.Router();

// =======================
// GET /api/bookings - Get user's bookings
// =======================
router.get('/', authMiddleware, async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .select('-__v');

    res.json(bookings);
  } catch (error) {
    console.error('Get bookings error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// =======================
// POST /api/bookings - Create a new booking
// =======================
router.post('/', authMiddleware, async (req, res) => {
  try {
    const {
      route,
      seats,
      passengerName,
      paymentMethod,
      promoCode
    } = req.body;

    if (!route || !seats || !passengerName || !paymentMethod) {
      return res.status(400).json({ error: 'All booking details are required' });
    }

    // Calculate total amount (mock pricing)
    const basePrice = {
      standard: 1500,
      comfort: 2500,
      luxury: 4000
    };

    let totalAmount = seats.reduce((total, seat) => {
      return total + (basePrice[seat.class] || 1500);
    }, 0);

    // Apply promo discount if valid
    if (promoCode) {
      // In a real app, validate promo code here
      // For now, assume 10% discount for any promo
      totalAmount = Math.round(totalAmount * 0.9);
    }

    // Check seat availability
    const existingBookings = await Booking.find({
      'route.from': route.from,
      'route.to': route.to,
      'route.date': new Date(route.date),
      'seats.seatNumber': { $in: seats.map(s => s.seatNumber) },
      status: { $in: ['pending', 'confirmed'] }
    });

    if (existingBookings.length > 0) {
      return res.status(409).json({ error: 'Some seats are no longer available' });
    }

    // Create booking
    const booking = new Booking({
      user: req.user.id,
      route,
      seats,
      passengerName,
      paymentMethod,
      totalAmount,
      status: 'pending'
    });

    await booking.save();

    res.status(201).json({
      message: 'Booking created successfully',
      booking: {
        id: booking._id,
        bookingReference: booking.bookingReference,
        totalAmount,
        status: booking.status
      }
    });
  } catch (error) {
    console.error('Create booking error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// =======================
// GET /api/bookings/:id - Get specific booking
// =======================
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    res.json(booking);
  } catch (error) {
    console.error('Get booking error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// =======================
// POST /api/bookings/:id/cancel - Cancel booking
// =======================
router.post('/:id/cancel', authMiddleware, async (req, res) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({ error: 'Booking is already cancelled' });
    }

    // Only allow cancellation if more than 2 hours before departure
    const departureTime = new Date(booking.route.date);
    const now = new Date();
    const hoursUntilDeparture = (departureTime - now) / (1000 * 60 * 60);

    if (hoursUntilDeparture < 2) {
      return res.status(400).json({ error: 'Cannot cancel booking less than 2 hours before departure' });
    }

    booking.status = 'cancelled';
    await booking.save();

    res.json({ message: 'Booking cancelled successfully' });
  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// =======================
// GET /api/bookings/:id/ticket - Download ticket
// =======================
router.get('/:id/ticket', authMiddleware, async (req, res) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      user: req.user.id,
      status: 'confirmed'
    });

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found or not confirmed' });
    }

    // In a real app, generate PDF ticket
    // For now, return booking details
    res.json({
      bookingReference: booking.bookingReference,
      route: booking.route,
      seats: booking.seats,
      passengerName: booking.passengerName,
      totalAmount: booking.totalAmount,
      paymentMethod: booking.paymentMethod,
      downloadUrl: `/api/bookings/${booking._id}/ticket.pdf` // Mock URL
    });
  } catch (error) {
    console.error('Download ticket error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;

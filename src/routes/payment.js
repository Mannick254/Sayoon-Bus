import express from 'express';
import authMiddleware from '../middleware/authMiddleware.js';
import Booking from '../models/Booking.js';

const router = express.Router();

// Mock payment methods data
const mockPaymentMethods = {};

// =======================
// POST /api/payment-method
// =======================
router.post('/method', authMiddleware, async (req, res) => {
  try {
    const { method } = req.body;

    if (!method) {
      return res.status(400).json({ error: 'Payment method is required' });
    }

    // In a real app, save to database
    mockPaymentMethods[req.user.id] = method;

    res.json({ message: `Payment method set to ${method}` });
  } catch (error) {
    console.error('Payment method error:', error.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// =======================
// POST /api/payment/process
// =======================
router.post('/process', authMiddleware, async (req, res) => {
  try {
    const { bookingId, paymentMethod, paymentDetails } = req.body;

    if (!bookingId || !paymentMethod) {
      return res.status(400).json({ error: 'Booking ID and payment method are required' });
    }

    // Find the booking
    const booking = await Booking.findOne({
      _id: bookingId,
      user: req.user.id
    });

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (booking.status !== 'pending') {
      return res.status(400).json({ error: 'Booking is not in pending status' });
    }

    // Mock payment processing based on method
    let paymentSuccess = false;
    let transactionId = '';

    switch (paymentMethod) {
      case 'mpesa':
        // Mock M-Pesa processing
        if (paymentDetails?.phoneNumber) {
          paymentSuccess = true;
          transactionId = 'MP' + Date.now();
        }
        break;
      case 'airtel':
        // Mock Airtel Money processing
        if (paymentDetails?.phoneNumber) {
          paymentSuccess = true;
          transactionId = 'AM' + Date.now();
        }
        break;
      case 'card':
        // Mock card processing
        if (paymentDetails?.cardNumber && paymentDetails?.expiry && paymentDetails?.cvv) {
          paymentSuccess = true;
          transactionId = 'CC' + Date.now();
        }
        break;
      default:
        return res.status(400).json({ error: 'Invalid payment method' });
    }

    if (!paymentSuccess) {
      return res.status(400).json({ error: 'Payment processing failed' });
    }

    // Update booking status
    booking.status = 'confirmed';
    booking.paymentMethod = paymentMethod;
    await booking.save();

    res.json({
      message: 'Payment processed successfully',
      bookingReference: booking.bookingReference,
      transactionId,
      status: 'confirmed'
    });
  } catch (error) {
    console.error('Payment processing error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// =======================
// POST /api/promo/validate
// =======================
router.post('/promo/validate', authMiddleware, async (req, res) => {
  try {
    const { code } = req.body;

    if (!code) {
      return res.status(400).json({ error: 'Promo code is required' });
    }

    // Mock promo validation
    const validPromos = {
      'HOLIDAY20': { valid: true, discount: 20, message: '20% off holiday bookings' },
      'WELCOME10': { valid: true, discount: 10, message: '10% off first booking' }
    };

    const promo = validPromos[code.toUpperCase()];

    if (promo) {
      res.json(promo);
    } else {
      res.json({ valid: false, message: 'Invalid promo code' });
    }
  } catch (error) {
    console.error('Promo validation error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;

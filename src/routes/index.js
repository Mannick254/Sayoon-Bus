import { Router } from 'express';
import authRoutes from './auth.js';
import profileRoutes from './profile.js';
import paymentRoutes from './payment.js';
import promoRoutes from './promo.js';

const router = Router();

// Mount sub‑routes
router.use('/auth', authRoutes);
router.use('/profile', profileRoutes);
router.use('/payment', paymentRoutes);
router.use('/promo', promoRoutes);

// Example data (temporary)
const routesData = [
  { id: 1, origin: 'Nairobi', destination: 'Mombasa', active: true },
  { id: 2, origin: 'Nairobi', destination: 'Kisumu', active: true },
];

const tripsData = [
  { id: 1, routeId: 1, departTime: '2025-11-22T08:00:00', price: 1800, bus: { id: 11, seats: 41 } },
  { id: 2, routeId: 2, departTime: '2025-11-22T07:30:00', price: 1500, bus: { id: 12, seats: 41 } },
];

// Routes list
router.get('/routes', (req, res) => {
  res.json(routesData);
});

// Trips by route
router.get('/schedules', (req, res) => {
  const { routeId } = req.query;
  const filtered = routeId
    ? tripsData.filter(t => String(t.routeId) === String(routeId))
    : tripsData;
  res.json(filtered);
});

// Create booking (mock)
router.post('/bookings', (req, res) => {
  const { tripId, name, phone, seats } = req.body;

  if (!tripId || !name || !phone || !Array.isArray(seats) || seats.length === 0) {
    return res.status(400).json({ error: 'Missing fields: tripId, name, phone, seats[]' });
  }

  const trip = tripsData.find(t => t.id === Number(tripId));
  if (!trip) return res.status(404).json({ error: 'Trip not found' });

  const amount = seats.length * trip.price;
  const booking = {
    id: Math.floor(Math.random() * 1000000),
    tripId,
    customer_name: name,
    customer_phone: phone,
    seats,
    amount,
    status: 'pending',
  };

  res.json(booking);
});

export default router;

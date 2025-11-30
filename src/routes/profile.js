import express from 'express';
import authMiddleware from '../middleware/authMiddleware.js';
import User from '../models/User.js';

const router = express.Router();

/**
 * =======================
 * GET /api/profile
 * =======================
 * Fetch the authenticated user's profile
 */
router.get('/', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    res.json({
      success: true,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        avatarUrl: user.avatarUrl || null,
      },
    });
  } catch (error) {
    console.error('Profile fetch error:', error.message);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

/**
 * =======================
 * PUT /api/profile
 * =======================
 * Update profile details (name, mobile, email)
 */
router.put('/', authMiddleware, async (req, res) => {
  try {
    const { name, mobile, email } = req.body;

    if (!name && !mobile && !email) {
      return res.status(400).json({ success: false, error: 'No fields provided to update' });
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      { name, mobile, email },
      { new: true, runValidators: true }
    ).select('-password');

    if (!updatedUser) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    res.json({
      success: true,
      data: {
        id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        mobile: updatedUser.mobile,
        avatarUrl: updatedUser.avatarUrl || null,
      },
    });
  } catch (error) {
    console.error('Profile update error:', error.message);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

/**
 * =======================
 * POST /api/profile/avatar
 * =======================
 * Simulate avatar upload (replace with real file upload in production)
 */
router.post('/avatar', authMiddleware, async (req, res) => {
  try {
    // In production, handle file upload (e.g., Multer + Cloudinary/S3)
    const avatarUrl = `https://example.com/avatars/${req.user.id}.png`;

    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      { avatarUrl },
      { new: true }
    ).select('-password');

    if (!updatedUser) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    res.json({ success: true, data: { avatarUrl } });
  } catch (error) {
    console.error('Avatar upload error:', error.message);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

export default router;

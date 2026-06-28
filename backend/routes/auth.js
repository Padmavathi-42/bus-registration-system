import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../models/index.js';
import { protect, JWT_SECRET } from '../middleware/authMiddleware.js';

const router = express.Router();

const generateToken = (user) => {
  return jwt.sign(
    { 
      id: user._id || user.id, 
      name: user.name, 
      email: user.email, 
      rollNumber: user.rollNumber,
      role: user.role 
    },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
};

// @desc    Register a new student
// @route   POST /api/auth/register
// @access  Public
router.post('/register', async (req, res) => {
  const { name, rollNumber, email, password } = req.body;

  if (!name || !rollNumber || !email || !password) {
    return res.status(400).json({ message: 'Please enter all fields' });
  }

  try {
    // Check if user already exists (by email or rollNumber)
    const emailExists = await db.findOne('User', { email });
    const rollExists = await db.findOne('User', { rollNumber });

    if (emailExists || rollExists) {
      return res.status(400).json({ message: 'User with this Email or Roll Number already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const newUser = await db.create('User', {
      name,
      rollNumber: rollNumber.toUpperCase(),
      email,
      password: hashedPassword,
      role: 'student'
    });

    res.status(201).json({
      token: generateToken(newUser),
      user: {
        id: newUser._id || newUser.id,
        name: newUser.name,
        email: newUser.email,
        rollNumber: newUser.rollNumber,
        role: newUser.role
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error during registration', error: error.message });
  }
});

// @desc    Authenticate student/admin & get token
// @route   POST /api/auth/login
// @access  Public
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Please enter all fields' });
  }

  try {
    // Find user
    const user = await db.findOne('User', { email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Match password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    res.json({
      token: generateToken(user),
      user: {
        id: user._id || user.id,
        name: user.name,
        email: user.email,
        rollNumber: user.rollNumber,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error during login', error: error.message });
  }
});

// @desc    Get user profile
// @route   GET /api/auth/me
// @access  Private
router.get('/me', protect, async (req, res) => {
  try {
    const user = await db.findById('User', req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      id: user._id || user.id,
      name: user.name,
      email: user.email,
      rollNumber: user.rollNumber,
      role: user.role
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching user details', error: error.message });
  }
});

export default router;

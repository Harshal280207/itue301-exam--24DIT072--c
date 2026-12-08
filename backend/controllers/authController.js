const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// POST /api/v1/auth/register (Public)
// Always registers the user with role: 'patient' regardless of body input
const register = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;

    if (!password || typeof password !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Password is required',
      });
    }

    // Hash password with 10 salt rounds before storing
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      phone: phone ? phone.trim() : undefined,
      role: 'patient', // Strictly enforce patient role
    });

    // Strip password before returning user data
    const userData = user.toObject();
    delete userData.password;

    return res.status(201).json({
      success: true,
      data: userData,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/auth/login (Public)
// Verifies credentials and returns a 1-hour JWT plus user profile (no password)
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    // Explicitly select password since schema sets select: false
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // Sign JWT containing only id and role
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    const userData = user.toObject();
    delete userData.password;

    return res.status(200).json({
      success: true,
      data: {
        token,
        user: userData,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login };

const Doctor = require('../models/Doctor');

// Loads the Doctor profile linked to the authenticated user (req.user.id)
const loadDoctor = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user.id });
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor profile not found for this user',
      });
    }

    req.doctor = doctor;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = loadDoctor;

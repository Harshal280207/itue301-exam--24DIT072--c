const Doctor = require('../models/Doctor');
const cache = require('../cache/cache');

const DOCTORS_CACHE_KEY = 'doctors';

// GET /api/v1/doctors (Public)
// Uses node-cache (TTL 60s) and sets X-Cache: HIT or MISS header
const getDoctors = async (req, res, next) => {
  try {
    const cachedDoctors = cache.get(DOCTORS_CACHE_KEY);
    if (cachedDoctors) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        data: cachedDoctors,
      });
    }

    const doctors = await Doctor.find().lean();
    cache.set(DOCTORS_CACHE_KEY, doctors);

    res.set('X-Cache', 'MISS');
    return res.status(200).json({
      success: true,
      data: doctors,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/doctors/me (Doctor only, after loadDoctor)
// Returns only the logged-in doctor's own profile
const getMyDoctorProfile = (req, res) => {
  return res.status(200).json({
    success: true,
    data: req.doctor,
  });
};

// PATCH /api/v1/doctors/:id (Doctor only, after loadDoctor)
// Toggles availability ONLY if :id belongs to req.doctor; otherwise returns 403
const toggleDoctorAvailability = async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }

    // Ensure a doctor cannot toggle another doctor's profile
    if (doctor._id.toString() !== req.doctor._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only toggle your own availability',
      });
    }

    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();

    // Invalidate cache so next GET /doctors fetches fresh data from DB
    cache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      data: doctor,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getDoctors, getMyDoctorProfile, toggleDoctorAvailability };

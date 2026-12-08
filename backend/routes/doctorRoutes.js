const express = require('express');
const {
  getDoctors,
  getMyDoctorProfile,
  toggleDoctorAvailability,
} = require('../controllers/doctorController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const loadDoctor = require('../middleware/loadDoctor');

const router = express.Router();

router.get('/', getDoctors);
router.get('/me', authGuard, authorize('doctor'), loadDoctor, getMyDoctorProfile);
router.patch('/:id', authGuard, authorize('doctor'), loadDoctor, toggleDoctorAvailability);

module.exports = router;

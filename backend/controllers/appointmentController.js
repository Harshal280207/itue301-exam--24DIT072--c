const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const appointmentEvents = require('../events/appointmentEvents');

// Valid forward-only consultation status progression
const STATUS_FLOW = ['booked', 'checked-in', 'in-consultation', 'completed'];

// Helper: normalize date to UTC midnight so same-day clash comparisons match consistently
const normalizeDateUTC = (dateInput) => {
  const parsed = new Date(dateInput);
  return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
};

// POST /api/v1/appointments (Patient only, after validateAppointment)
const bookAppointment = async (req, res, next) => {
  try {
    const { doctorId, date, timeSlot, visitType } = req.body;

    // 1. Check doctor exists and is available -> 400
    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Selected doctor not found or currently unavailable',
      });
    }

    const normalizedDate = normalizeDateUTC(date);

    // 2. Clash check (excludes cancelled appointments so cancelled slots can be rebooked) -> 409
    const existingClash = await Appointment.findOne({
      doctorId,
      date: normalizedDate,
      timeSlot,
      status: { $ne: 'cancelled' },
    });

    if (existingClash) {
      return res.status(409).json({
        success: false,
        message: 'This time slot is already booked for the selected doctor',
      });
    }

    // 3. Server-side fee calculation (20% discount for video visits; ignore any client fee)
    const computedFee =
      visitType === 'video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    // 4. Generate unique appointment number
    const random3 = Math.floor(100 + Math.random() * 900);
    const appointmentNo = `APT-${Date.now()}-${random3}`;

    const appointment = await Appointment.create({
      appointmentNo,
      patientId: req.user.id,
      doctorId,
      date: normalizedDate,
      timeSlot,
      visitType,
      fee: computedFee,
      status: 'booked',
    });

    // 5. Emit async reminder event and respond 201 immediately without waiting
    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
    });

    return res.status(201).json({
      success: true,
      data: appointment,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/appointments/my (Patient only)
const getMyAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1 })
      .populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      data: appointments,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/appointments/doctor (Doctor only, after loadDoctor)
// Returns ONLY the logged-in doctor's appointments with safe patient contact fields
const getDoctorAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ doctorId: req.doctor._id })
      .sort({ date: -1 })
      .populate('patientId', 'name email phone');

    return res.status(200).json({
      success: true,
      data: appointments,
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/v1/appointments/:id/cancel (Authenticated owner only)
const cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    // Only the patient who owns the appointment can cancel it -> 403
    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointment',
      });
    }

    // Only appointments in 'booked' status can be cancelled -> 400
    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel an appointment with status "${appointment.status}"`,
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      data: appointment,
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/v1/appointments/:id/status (Doctor only, after loadDoctor)
// Advances appointment status forward by exactly one step for this doctor's own appointment
const updateAppointmentStatus = async (req, res, next) => {
  try {
    const { status: nextStatus } = req.body;
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    // Reject if the appointment belongs to a different doctor -> 403
    if (appointment.doctorId.toString() !== req.doctor._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: this appointment belongs to another doctor',
      });
    }

    const currentIndex = STATUS_FLOW.indexOf(appointment.status);
    const nextIndex = STATUS_FLOW.indexOf(nextStatus);

    // Reject backward, skipped, same-status, or cancelled transitions
    if (currentIndex === -1 || nextIndex === -1 || nextIndex !== currentIndex + 1) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from "${appointment.status}" to "${nextStatus}"`,
      });
    }

    appointment.status = nextStatus;
    await appointment.save();
    await appointment.populate('patientId', 'name email phone');

    return res.status(200).json({
      success: true,
      data: appointment,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  bookAppointment,
  getMyAppointments,
  getDoctorAppointments,
  cancelAppointment,
  updateAppointmentStatus,
};

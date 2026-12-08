const express = require('express');
const Doctor = require('../models/Doctor');
const { Appointment } = require('../models/Appointment');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEvents = require('../events/appointmentEvents');

const router = express.Router();

const STATUS_PROGRESSION = ['booked', 'checked-in', 'in-consultation', 'completed'];

const generateAppointmentNo = () => {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `MS${Date.now()}${randomDigits}`;
};

// POST /api/v1/appointments (Patient)
router.post(
  '/',
  authGuard,
  authorize('patient'),
  validateAppointment,
  async (req, res, next) => {
    try {
      const { doctorId, timeSlot, visitType } = req.body;
      const normalizedDate = req.normalizedDate;

      const doctor = await Doctor.findById(doctorId);
      if (!doctor || !doctor.isAvailable) {
        return res.status(400).json({
          success: false,
          message: 'Doctor does not exist or is currently not available'
        });
      }

      const existing = await Appointment.findOne({
        doctorId,
        date: normalizedDate,
        timeSlot,
        status: { $ne: 'cancelled' }
      });

      if (existing) {
        return res.status(409).json({
          success: false,
          message: 'This doctor already has a booking for the selected date and time slot'
        });
      }

      const effectiveVisitType = visitType || 'in-person';
      const computedFee =
        effectiveVisitType === 'video'
          ? Math.round(doctor.consultationFee * 0.8)
          : doctor.consultationFee;

      const appointment = await Appointment.create({
        appointmentNo: generateAppointmentNo(),
        patientId: req.user.id,
        doctorId,
        date: normalizedDate,
        timeSlot,
        visitType: effectiveVisitType,
        fee: computedFee,
        status: 'booked'
      });

      await appointment.populate('doctorId', 'name specialization');

      appointmentEvents.emit('appointment-booked', {
        appointmentNo: appointment.appointmentNo,
        doctorName: doctor.name,
        date: appointment.date,
        timeSlot: appointment.timeSlot
      });

      return res.status(201).json({
        success: true,
        appointment
      });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/v1/appointments/my (Patient)
router.get('/my', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointments
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/v1/appointments/:id/cancel (Owner only)
router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointments'
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel appointment with status '${appointment.status}'. Only 'booked' appointments can be cancelled`
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointment
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/v1/appointments/:id/status (Doctor only)
router.patch('/:id/status', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    const currentIndex = STATUS_PROGRESSION.indexOf(appointment.status);
    if (currentIndex === -1 || currentIndex === STATUS_PROGRESSION.length - 1) {
      return res.status(400).json({
        success: false,
        message: `Appointment with status '${appointment.status}' cannot be moved forward`
      });
    }

    const expectedNextStatus = STATUS_PROGRESSION[currentIndex + 1];
    if (req.body && req.body.status !== undefined && req.body.status !== expectedNextStatus) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition: '${appointment.status}' must move forward to '${expectedNextStatus}'`
      });
    }

    appointment.status = expectedNextStatus;
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointment
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

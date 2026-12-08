const mongoose = require('mongoose');
const { ALLOWED_SLOTS, ALLOWED_VISIT_TYPES } = require('../models/Appointment');

const parseUtcMidnight = (dateInput) => {
  if (typeof dateInput !== 'string' || !dateInput.trim()) {
    return null;
  }

  const trimmed = dateInput.trim();
  const ymdMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (ymdMatch) {
    const year = Number(ymdMatch[1]);
    const month = Number(ymdMatch[2]);
    const day = Number(ymdMatch[3]);
    const d = new Date(Date.UTC(year, month - 1, day));
    if (
      d.getUTCFullYear() === year &&
      d.getUTCMonth() === month - 1 &&
      d.getUTCDate() === day
    ) {
      return d;
    }
    return null;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
};

const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body || {};

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({
      success: false,
      message: 'Valid doctorId is required'
    });
  }

  const normalizedDate = parseUtcMidnight(date);
  if (!normalizedDate) {
    return res.status(400).json({
      success: false,
      message: 'Valid appointment date is required (YYYY-MM-DD)'
    });
  }

  const now = new Date();
  const todayMidnightUtc = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  if (normalizedDate < todayMidnightUtc) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date cannot be in the past'
    });
  }

  if (!timeSlot || !ALLOWED_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `timeSlot must be one of: ${ALLOWED_SLOTS.join(', ')}`
    });
  }

  if (visitType !== undefined && !ALLOWED_VISIT_TYPES.includes(visitType)) {
    return res.status(400).json({
      success: false,
      message: `visitType must be one of: ${ALLOWED_VISIT_TYPES.join(', ')}`
    });
  }

  req.normalizedDate = normalizedDate;
  return next();
};

module.exports = validateAppointment;

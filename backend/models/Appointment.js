const mongoose = require('mongoose');

const ALLOWED_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];
const ALLOWED_VISIT_TYPES = ['in-person', 'video'];
const ALLOWED_STATUSES = ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'];

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: {
      type: String,
      required: [true, 'Appointment number is required'],
      unique: true
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Patient ID is required']
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: [true, 'Doctor ID is required']
    },
    date: {
      type: Date,
      required: [true, 'Appointment date is required']
    },
    timeSlot: {
      type: String,
      enum: {
        values: ALLOWED_SLOTS,
        message: 'Invalid time slot'
      },
      required: [true, 'Time slot is required']
    },
    visitType: {
      type: String,
      enum: {
        values: ALLOWED_VISIT_TYPES,
        message: 'Visit type must be in-person or video'
      },
      default: 'in-person'
    },
    fee: {
      type: Number,
      min: [0, 'Fee cannot be negative']
    },
    status: {
      type: String,
      enum: {
        values: ALLOWED_STATUSES,
        message: 'Invalid appointment status'
      },
      default: 'booked'
    }
  },
  { timestamps: true }
);

appointmentSchema.index({ doctorId: 1, date: 1, timeSlot: 1 });
appointmentSchema.index({ patientId: 1, date: -1 });

const Appointment = mongoose.model('Appointment', appointmentSchema);

module.exports = {
  Appointment,
  ALLOWED_SLOTS,
  ALLOWED_VISIT_TYPES,
  ALLOWED_STATUSES
};

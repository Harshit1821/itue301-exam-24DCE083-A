import React from 'react';

const STATUS_COLOR_MAP = {
  booked: { bg: '#dbeafe', text: '#1d4ed8', border: '#93c5fd', label: 'booked' },
  'checked-in': { bg: '#ccfbf1', text: '#0f766e', border: '#5eead4', label: 'checked-in' },
  'in-consultation': { bg: '#ffedd5', text: '#c2410c', border: '#fdba74', label: 'in-consultation' },
  completed: { bg: '#dcfce7', text: '#15803d', border: '#86efac', label: 'completed' },
  cancelled: { bg: '#f1f5f9', text: '#475569', border: '#cbd5e1', label: 'cancelled' }
};

function formatDateDDMMYYYY(dateValue) {
  if (!dateValue) return '—';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return String(dateValue);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel
}) {
  const badgeStyle = STATUS_COLOR_MAP[status] || STATUS_COLOR_MAP.cancelled;

  return (
    <article className="appointment-card">
      <div className="card-header">
        <div>
          <span className="appt-number">#{appointmentNo}</span>
          {visitType === 'video' && <span className="video-tag">VIDEO</span>}
        </div>
        <span
          className="status-pill"
          style={{
            backgroundColor: badgeStyle.bg,
            color: badgeStyle.text,
            borderColor: badgeStyle.border
          }}
        >
          {badgeStyle.label}
        </span>
      </div>

      <h3 className="doctor-name">{doctorName}</h3>

      <dl className="card-details">
        <div className="detail-row">
          <dt>Date</dt>
          <dd>{formatDateDDMMYYYY(date)}</dd>
        </div>
        <div className="detail-row">
          <dt>Time Slot</dt>
          <dd>{timeSlot}</dd>
        </div>
        <div className="detail-row">
          <dt>Visit Type</dt>
          <dd className="capitalize">{visitType}</dd>
        </div>
        <div className="detail-row">
          <dt>Fee</dt>
          <dd className="fee-value">₹{fee}</dd>
        </div>
      </dl>

      {status === 'booked' && (
        <div className="card-actions">
          <button
            type="button"
            className="btn-cancel"
            onClick={() => onCancel && onCancel(appointmentNo)}
          >
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}

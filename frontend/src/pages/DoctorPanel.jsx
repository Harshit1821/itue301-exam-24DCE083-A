import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function DoctorPanel() {
  const { token, role, logout } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [appointmentId, setAppointmentId] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [loadingDoctors, setLoadingDoctors] = useState(true);

  useEffect(() => {
    if (role !== 'doctor') return;
    const loadDoctors = async () => {
      setLoadingDoctors(true);
      try {
        const res = await fetch(`${API_URL}/api/v1/doctors`);
        const data = await res.json();
        if (res.ok) {
          setDoctors(data.doctors || []);
        }
      } catch {
        // Non-blocking error for availability list
      } finally {
        setLoadingDoctors(false);
      }
    };
    loadDoctors();
  }, [role]);

  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  const handleToggleAvailability = async (id) => {
    setErrorMessage('');
    setStatusMessage('');
    try {
      const res = await fetch(`${API_URL}/api/v1/doctors/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      });
      if (res.status === 401) {
        logout();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to update availability');
      }
      setDoctors((prev) => prev.map((d) => (d._id === id ? data.doctor : d)));
      setStatusMessage(
        `${data.doctor.name} is now ${data.doctor.isAvailable ? 'Available' : 'Unavailable'} (cache invalidated).`
      );
    } catch (err) {
      setErrorMessage(err.message);
    }
  };

  const handleAdvanceStatus = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setStatusMessage('');
    if (!appointmentId.trim()) return;

    try {
      const res = await fetch(`${API_URL}/api/v1/appointments/${appointmentId.trim()}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      });
      if (res.status === 401) {
        logout();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Status update failed');
      }
      setStatusMessage(
        `Appointment ${data.appointment.appointmentNo} moved to "${data.appointment.status}".`
      );
      setAppointmentId('');
    } catch (err) {
      setErrorMessage(err.message);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Doctor Panel</h1>
        <p>Manage consultation status progression and doctor availability.</p>
      </div>

      {statusMessage && <div className="alert alert-success">{statusMessage}</div>}
      {errorMessage && <div className="alert alert-error">{errorMessage}</div>}

      <div className="doctor-grid">
        <section className="form-card">
          <h2>Appointment Status Updates</h2>
          <p className="muted-text">
            Move an appointment forward through the clinic workflow:{' '}
            <code>booked → checked-in → in-consultation → completed</code>.
          </p>
          <form onSubmit={handleAdvanceStatus} className="form-stack">
            <div className="form-field">
              <label htmlFor="apptId">Appointment ID</label>
              <input
                id="apptId"
                type="text"
                value={appointmentId}
                onChange={(e) => setAppointmentId(e.target.value)}
                placeholder="Paste MongoDB Appointment _id"
                required
              />
            </div>
            <button type="submit" className="btn-primary">
              Advance to Next Status
            </button>
          </form>
        </section>

        <section className="form-card">
          <h2>Doctor Availability</h2>
          {loadingDoctors ? (
            <div className="loading-state">Loading doctors...</div>
          ) : (
            <ul className="doctor-list">
              {doctors.map((doc) => (
                <li key={doc._id} className="doctor-item">
                  <div>
                    <strong>{doc.name}</strong>
                    <div className="muted-text">{doc.specialization}</div>
                  </div>
                  <button
                    type="button"
                    className={doc.isAvailable ? 'btn-toggle on' : 'btn-toggle off'}
                    onClick={() => handleToggleAvailability(doc._id)}
                  >
                    {doc.isAvailable ? 'Available' : 'Unavailable'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

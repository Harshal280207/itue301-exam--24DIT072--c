import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  advanceAppointmentStatus,
  fetchDoctorAppointments,
  fetchMyDoctorProfile,
  toggleDoctorAvailability,
} from '../api/api';
import { useAuth } from '../context/AuthContext';

const STATUS_FLOW = ['booked', 'checked-in', 'in-consultation', 'completed'];

const statusColors = {
  booked: '#2563eb',
  'checked-in': '#ea580c',
  'in-consultation': '#7c3aed',
  completed: '#16a34a',
  cancelled: '#dc2626',
};

// Format ISO date string as DD/MM/YYYY using UTC date parts
const formatDate = (dateValue) => {
  const d = new Date(dateValue);
  if (isNaN(d.getTime())) return 'N/A';
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
};

// Returns the next valid status or null if no further transition exists
const getNextStatus = (currentStatus) => {
  const idx = STATUS_FLOW.indexOf(currentStatus);
  if (idx === -1 || idx === STATUS_FLOW.length - 1) return null;
  return STATUS_FLOW[idx + 1];
};

// Lazy-loaded doctor management panel (shows only this doctor's profile & patients)
const DoctorPanel = () => {
  const [doctor, setDoctor] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const { token, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const loadPanelData = async () => {
      setLoading(true);
      setError('');
      try {
        const [profileRes, apptsRes] = await Promise.all([
          fetchMyDoctorProfile(token),
          fetchDoctorAppointments(token),
        ]);
        setDoctor(profileRes.data.data);
        setAppointments(apptsRes.data.data);
      } catch (err) {
        if (err.response?.status === 401) {
          logout();
          navigate('/');
          return;
        }
        setError(err.response?.data?.message || 'Failed to load doctor panel');
      } finally {
        setLoading(false);
      }
    };

    loadPanelData();
  }, [token, logout, navigate]);

  const handleToggleAvailability = async () => {
    if (!doctor) return;
    setError('');
    try {
      const res = await toggleDoctorAvailability(doctor._id, token);
      setDoctor(res.data.data);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.response?.data?.message || 'Failed to toggle availability');
    }
  };

  const handleAdvanceStatus = async (appt) => {
    const nextStatus = getNextStatus(appt.status);
    if (!nextStatus) return;

    setError('');
    try {
      const res = await advanceAppointmentStatus(appt._id, nextStatus, token);
      const updated = res.data.data;
      setAppointments((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.response?.data?.message || 'Failed to advance status');
    }
  };

  if (loading) {
    return <p>Loading Doctor Panel...</p>;
  }

  return (
    <div>
      <h2>Doctor Panel</h2>

      {error && <p className="error">{error}</p>}

      {doctor && (
        <div className="card" style={{ marginTop: '14px' }}>
          <div className="card-header">
            <div>
              <h3>{doctor.name}</h3>
              <p className="muted">
                {doctor.specialization} | Consultation Fee: ₹{doctor.consultationFee}
              </p>
            </div>
            <button
              type="button"
              className="btn-secondary"
              onClick={handleToggleAvailability}
            >
              {doctor.isAvailable ? 'Available (Click to Set Unavailable)' : 'Unavailable (Click to Set Available)'}
            </button>
          </div>
          <p>
            <strong>Status:</strong>{' '}
            <span
              className="badge"
              style={{ backgroundColor: doctor.isAvailable ? '#16a34a' : '#dc2626' }}
            >
              {doctor.isAvailable ? 'Available' : 'Unavailable'}
            </span>
          </p>
        </div>
      )}

      <h3 style={{ marginTop: '24px' }}>My Patient Appointments</h3>

      {appointments.length === 0 ? (
        <p className="muted" style={{ marginTop: '8px' }}>
          No appointments booked with you yet.
        </p>
      ) : (
        <div className="table-wrapper">
          <table className="appt-table">
            <thead>
              <tr>
                <th>Appt No</th>
                <th>Patient</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Date</th>
                <th>Slot</th>
                <th>Visit</th>
                <th>Fee</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((appt) => {
                const nextStatus = getNextStatus(appt.status);
                return (
                  <tr key={appt._id}>
                    <td>{appt.appointmentNo}</td>
                    <td>{appt.patientId?.name || 'N/A'}</td>
                    <td>{appt.patientId?.phone || 'N/A'}</td>
                    <td>{appt.patientId?.email || 'N/A'}</td>
                    <td>{formatDate(appt.date)}</td>
                    <td>{appt.timeSlot}</td>
                    <td>{appt.visitType}</td>
                    <td>₹{appt.fee}</td>
                    <td>
                      <span
                        className="badge"
                        style={{ backgroundColor: statusColors[appt.status] || '#6b7280' }}
                      >
                        {appt.status}
                      </span>
                    </td>
                    <td>
                      {nextStatus ? (
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => handleAdvanceStatus(appt)}
                        >
                          Advance status
                        </button>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default DoctorPanel;

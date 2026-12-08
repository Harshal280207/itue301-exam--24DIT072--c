import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { cancelAppointmentById, fetchMyAppointments } from '../api/api';
import { useAuth } from '../context/AuthContext';
import AppointmentCard from '../components/AppointmentCard';

const MyAppointmentsPage = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [visitTypeFilter, setVisitTypeFilter] = useState('all');

  const { token, logout } = useAuth();
  const navigate = useNavigate();

  // Fetch patient's appointments on mount
  useEffect(() => {
    const loadAppointments = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetchMyAppointments(token);
        setAppointments(res.data.data);
      } catch (err) {
        if (err.response?.status === 401) {
          logout();
          navigate('/');
          return;
        }
        setError('Unable to load your appointments. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    loadAppointments();
  }, [token, logout, navigate]);

  // Cancel appointment and update only that one item in local state
  const handleCancel = async (appointmentNo) => {
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (!target) return;

    setError('');
    try {
      const res = await cancelAppointmentById(target._id, token);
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
      setError(err.response?.data?.message || 'Failed to cancel appointment');
    }
  };

  // Combine both client-side filters on the already-fetched array (no new API requests)
  const filteredAppointments = appointments.filter((appt) => {
    const matchesStatus = statusFilter === 'all' || appt.status === statusFilter;
    const matchesVisit =
      visitTypeFilter === 'all' || appt.visitType === visitTypeFilter;
    return matchesStatus && matchesVisit;
  });

  if (loading) {
    return <p>Loading...</p>;
  }

  return (
    <div>
      <h2>My Appointments</h2>

      {error && <p className="error">{error}</p>}

      <div className="filters">
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Statuses</option>
          <option value="booked">Booked</option>
          <option value="checked-in">Checked-In</option>
          <option value="in-consultation">In-Consultation</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <select
          aria-label="Filter by visit type"
          value={visitTypeFilter}
          onChange={(e) => setVisitTypeFilter(e.target.value)}
        >
          <option value="all">All Visit Types</option>
          <option value="in-person">In-Person</option>
          <option value="video">Video</option>
        </select>
      </div>

      {filteredAppointments.length === 0 ? (
        <p className="muted">No appointments match the selected filters.</p>
      ) : (
        <div className="card-grid">
          {filteredAppointments.map((appt) => (
            <AppointmentCard
              key={appt._id}
              appointmentNo={appt.appointmentNo}
              doctorName={appt.doctorId?.name || 'Unknown Doctor'}
              date={appt.date}
              timeSlot={appt.timeSlot}
              visitType={appt.visitType}
              status={appt.status}
              fee={appt.fee}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default MyAppointmentsPage;

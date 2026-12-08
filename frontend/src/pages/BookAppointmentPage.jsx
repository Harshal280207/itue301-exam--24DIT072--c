import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createAppointment, fetchDoctors } from '../api/api';
import { useAuth } from '../context/AuthContext';

const TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

const BookAppointmentPage = () => {
  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const { token, logout } = useAuth();
  const navigate = useNavigate();

  // Fetch doctors list on mount and keep only available doctors in dropdown
  useEffect(() => {
    const loadDoctors = async () => {
      try {
        const res = await fetchDoctors();
        const availableDoctors = res.data.data.filter((doc) => doc.isAvailable);
        setDoctors(availableDoctors);
        if (availableDoctors.length > 0) {
          setDoctorId(availableDoctors[0]._id);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load doctors');
      }
    };
    loadDoctors();
  }, []);

  // Derive payable fee DURING RENDER from selected doctor and visitType.
  // Do NOT store fee in state because it is derived data and the server always computes the authoritative fee.
  const selectedDoctor = doctors.find((doc) => doc._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    try {
      const res = await createAppointment(
        { doctorId, date, timeSlot, visitType },
        token
      );
      const created = res.data.data;
      setSuccessMsg(`Appointment booked! Reference: ${created.appointmentNo}`);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.response?.data?.message || 'Failed to book appointment');
    }
  };

  return (
    <div className="form-card">
      <h2 style={{ marginBottom: '16px' }}>Book Appointment</h2>

      {error && <p className="error">{error}</p>}
      {successMsg && <p className="success">{successMsg}</p>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="doctor">Doctor (Available Only)</label>
          <select
            id="doctor"
            value={doctorId}
            onChange={(e) => setDoctorId(e.target.value)}
            required
          >
            {doctors.length === 0 && <option value="">No doctors available</option>}
            {doctors.map((doc) => (
              <option key={doc._id} value={doc._id}>
                {doc.name} - {doc.specialization} (₹{doc.consultationFee})
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="date">Date</label>
          <input
            id="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="timeSlot">Time Slot</label>
          <select
            id="timeSlot"
            value={timeSlot}
            onChange={(e) => setTimeSlot(e.target.value)}
          >
            {TIME_SLOTS.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="visitType">Visit Type</label>
          <select
            id="visitType"
            value={visitType}
            onChange={(e) => setVisitType(e.target.value)}
          >
            <option value="in-person">In-Person</option>
            <option value="video">Video (20% off)</option>
          </select>
        </div>

        <div className="fee-preview">Payable fee: ₹{payableFee}</div>

        <button type="submit" className="btn-primary" disabled={!doctorId}>
          Confirm Booking
        </button>
      </form>
    </div>
  );
};

export default BookAppointmentPage;

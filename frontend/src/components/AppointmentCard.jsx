// Status color map for appointment pill badges
const statusColors = {
  booked: '#2563eb',
  'checked-in': '#ea580c',
  'in-consultation': '#7c3aed',
  completed: '#16a34a',
  cancelled: '#dc2626',
};

// Format ISO date string as DD/MM/YYYY using UTC components to avoid timezone shifts
const formatDate = (dateValue) => {
  const d = new Date(dateValue);
  if (isNaN(d.getTime())) return 'N/A';
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
};

// Purely presentational card component
const AppointmentCard = ({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) => {
  return (
    <div className="card">
      <div className="card-header">
        <strong>{appointmentNo}</strong>
        <span
          className="badge"
          style={{ backgroundColor: statusColors[status] || '#6b7280' }}
        >
          {status}
        </span>
      </div>

      <p>
        <strong>Doctor:</strong> {doctorName}
      </p>
      <p>
        <strong>Date:</strong> {formatDate(date)}
      </p>
      <p>
        <strong>Slot:</strong> {timeSlot}
        {visitType === 'video' && <span className="video-tag">VIDEO</span>}
      </p>
      <p>
        <strong>Visit Type:</strong> {visitType}
      </p>
      <p>
        <strong>Fee:</strong> ₹{fee}
      </p>

      {status === 'booked' && (
        <button
          type="button"
          className="btn-danger"
          onClick={() => onCancel(appointmentNo)}
        >
          Cancel
        </button>
      )}
    </div>
  );
};

export default AppointmentCard;

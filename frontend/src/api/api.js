import axios from 'axios';

// Base URL comes from Vite environment variable VITE_API_BASE_URL
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
});

// Helper to build Authorization header for protected calls
const authHeaders = (token) => ({
  headers: {
    Authorization: `Bearer ${token}`,
  },
});

export const registerUser = (payload) => api.post('/auth/register', payload);
export const loginUser = (payload) => api.post('/auth/login', payload);

export const fetchDoctors = () => api.get('/doctors');
export const fetchMyDoctorProfile = (token) =>
  api.get('/doctors/me', authHeaders(token));
export const toggleDoctorAvailability = (id, token) =>
  api.patch(`/doctors/${id}`, {}, authHeaders(token));

export const createAppointment = (payload, token) =>
  api.post('/appointments', payload, authHeaders(token));
export const fetchMyAppointments = (token) =>
  api.get('/appointments/my', authHeaders(token));
export const fetchDoctorAppointments = (token) =>
  api.get('/appointments/doctor', authHeaders(token));
export const cancelAppointmentById = (id, token) =>
  api.patch(`/appointments/${id}/cancel`, {}, authHeaders(token));
export const advanceAppointmentStatus = (id, status, token) =>
  api.patch(`/appointments/${id}/status`, { status }, authHeaders(token));

export default api;

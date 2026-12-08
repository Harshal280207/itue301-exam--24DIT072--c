import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { loginUser, registerUser } from '../api/api';
import { useAuth } from '../context/AuthContext';

const LoginPage = () => {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    try {
      if (isRegister) {
        await registerUser({ name, email, password, phone });
        setMessage('Registration successful! Please log in.');
        setIsRegister(false);
        setPassword('');
        return;
      }

      const res = await loginUser({ email, password });
      const { token, user } = res.data.data;
      login(user, token);

      // Redirect based on user role
      navigate(user.role === 'doctor' ? '/doctor' : '/my-appointments');
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed');
    }
  };

  return (
    <div className="form-card">
      <h2 style={{ marginBottom: '16px' }}>
        {isRegister ? 'Patient Registration' : 'MediSlot Login'}
      </h2>

      {error && <p className="error">{error}</p>}
      {message && <p className="success">{message}</p>}

      <form onSubmit={handleSubmit}>
        {isRegister && (
          <div className="form-group">
            <label htmlFor="name">Full Name</label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
        )}

        <div className="form-group">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        {isRegister && (
          <div className="form-group">
            <label htmlFor="phone">Phone (10 digits)</label>
            <input
              id="phone"
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9876543210"
            />
          </div>
        )}

        <button type="submit" className="btn-primary">
          {isRegister ? 'Register' : 'Login'}
        </button>
      </form>

      <p style={{ marginTop: '14px', textAlign: 'center' }}>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            setIsRegister((prev) => !prev);
            setError('');
            setMessage('');
          }}
        >
          {isRegister ? 'Already have an account? Login' : 'New patient? Register'}
        </button>
      </p>
    </div>
  );
};

export default LoginPage;

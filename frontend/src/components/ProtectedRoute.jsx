import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Guards routes requiring authentication and an optional specific role
const ProtectedRoute = ({ children, role }) => {
  const { token, role: userRole } = useAuth();

  // Redirect unauthenticated users to LoginPage
  if (!token) {
    return <Navigate to="/" replace />;
  }

  // Redirect users without the required role (e.g. non-doctors visiting /doctor)
  if (role && userRole !== role) {
    return <Navigate to="/my-appointments" replace />;
  }

  return children;
};

export default ProtectedRoute;

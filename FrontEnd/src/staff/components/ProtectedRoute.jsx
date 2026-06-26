import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useStaffAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children }) => {
  const { staff, loading } = useStaffAuth();
  const location = useLocation();

  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh' }}>
      Loading…
    </div>
  );

  if (!staff) return <Navigate to="/staff/login" state={{ from: location }} replace />;
  return children;
};

export default ProtectedRoute;

import React from 'react';
import { Navigate } from 'react-router-dom';
import { useStaffAuth } from '../context/AuthContext';

const PermissionRoute = ({ perm, children }) => {
  const { staff } = useStaffAuth();
  if (!staff) return <Navigate to="/staff/login" replace />;
  if (perm && !staff.permissions?.includes(perm)) {
    return <Navigate to="/staff/dashboard" replace />;
  }
  return children;
};

export default PermissionRoute;

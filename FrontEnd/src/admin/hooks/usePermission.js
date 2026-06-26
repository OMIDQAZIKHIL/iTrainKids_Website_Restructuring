import { useAuth } from '../context/AuthContext';

export function usePermission(perm) {
  const { admin } = useAuth();
  if (!admin) return false;
  if (admin.role === 'super_admin') return true;
  return Array.isArray(admin.permissions) && admin.permissions.includes(perm);
}

export function useIsSuperAdmin() {
  const { admin } = useAuth();
  return admin?.role === 'super_admin';
}

export function hasPermission(admin, perm) {
  if (!admin) return false;
  if (admin.role === 'super_admin') return true;
  return Array.isArray(admin.permissions) && admin.permissions.includes(perm);
}

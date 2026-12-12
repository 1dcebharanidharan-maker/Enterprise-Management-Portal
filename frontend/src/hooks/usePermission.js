import { useAuth } from '../context/AuthContext';

export default function usePermission(allowedRoles = []) {
  const { user } = useAuth();
  if (!user) return false;
  if (!allowedRoles.length) return true;
  return allowedRoles.includes(user.role);
}

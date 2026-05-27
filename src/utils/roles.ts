import { LoginRedirect, UserRole } from '../app/api/auth';

export function isCustomerRole(role?: UserRole | string | null): boolean {
  return role === 'user';
}

export function isAdminRole(role?: UserRole | string | null): boolean {
  return role === 'admin';
}

export function getInitialMainRoute(redirect?: LoginRedirect, role?: UserRole): string {
  if (redirect === 'dashboard' || role === 'admin') {
    return 'AdminHome';
  }
  if (redirect === 'staff' || role === 'staff') {
    return 'StaffHome';
  }
  return 'Ordering';
}

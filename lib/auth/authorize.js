import { redirect } from 'next/navigation';

export const PERMISSIONS = {
  ACCOUNT_ACCESS: 'account.access',
  SAVED_MANAGE: 'saved.manage',
  OPERATIONS_VIEW: 'operations.view',
  ADMIN_USERS_READ: 'admin.users.read',
  ADMIN_USERS_MANAGE: 'admin.users.manage',
  ADMIN_AUDIT_READ: 'admin.audit.read',
};

export function hasPermission(user, permission) {
  return Boolean(user?.permissions?.includes(permission));
}

export async function requirePermission(user, permission, nextPath = '/account') {
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  if (!hasPermission(user, permission)) {
    redirect('/access-denied');
  }
  return user;
}

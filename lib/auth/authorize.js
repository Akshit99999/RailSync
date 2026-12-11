import { redirect } from 'next/navigation';

export const PERMISSIONS = {
  ACCOUNT_ACCESS: 'account.access',
  SAVED_MANAGE: 'saved.manage',
  OPERATIONS_VIEW: 'operations.view',
  ADMIN_USERS_READ: 'admin.users.read',
  ADMIN_USERS_MANAGE: 'admin.users.manage',
  ADMIN_AUDIT_READ: 'admin.audit.read',
  RAILCARE_PREFS_MANAGE: 'railcare.preferences.manage',
  RAILCARE_REPORT_SUBMIT: 'railcare.reports.submit',
  RAILCARE_REPORTS_REVIEW: 'railcare.reports.review',
  RAILCARE_FACILITIES_UPDATE: 'railcare.facilities.update',
  RAILCARE_FACILITIES_MANAGE: 'railcare.facilities.manage',
  RAILCARE_SOURCES_MANAGE: 'railcare.sources.manage',
  RAILCARE_COVERAGE_MANAGE: 'railcare.coverage.manage',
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

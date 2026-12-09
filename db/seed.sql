-- RailSync RBAC seed data (MySQL)
INSERT INTO roles (role_id, slug, name, description, role_rank) VALUES
  (1, 'passenger', 'Passenger', 'Default account role with journey tools and saved items.', 1),
  (2, 'operator', 'Operations operator', 'Passenger access plus the network operations desk.', 2),
  (3, 'admin', 'Administrator', 'Full access including user roles and the audit log.', 3)
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  description = VALUES(description),
  role_rank = VALUES(role_rank);

INSERT INTO permissions (permission_id, slug, description) VALUES
  (1, 'account.access', 'Access a signed-in account.'),
  (2, 'saved.manage', 'Manage saved trains and PNRs.'),
  (3, 'operations.view', 'View the network operations desk.'),
  (4, 'admin.users.read', 'View the user directory.'),
  (5, 'admin.users.manage', 'Change user roles.'),
  (6, 'admin.audit.read', 'View the audit log.')
ON DUPLICATE KEY UPDATE description = VALUES(description);

INSERT IGNORE INTO role_permissions (role_id, permission_id) VALUES
  (1, 1), (1, 2),
  (2, 1), (2, 2), (2, 3),
  (3, 1), (3, 2), (3, 3), (3, 4), (3, 5), (3, 6);

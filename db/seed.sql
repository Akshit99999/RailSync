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
  (6, 'admin.audit.read', 'View the audit log.'),
  (7, 'railcare.preferences.manage', 'Save personal RailCare accessibility preferences.'),
  (8, 'railcare.reports.submit', 'Submit RailCare facility reports.'),
  (9, 'railcare.reports.review', 'Review RailCare facility reports.'),
  (10, 'railcare.facilities.update', 'Update RailCare facility availability and verification.'),
  (11, 'railcare.facilities.manage', 'Create, edit, and archive RailCare facility records.'),
  (12, 'railcare.sources.manage', 'Manage RailCare data sources.'),
  (13, 'railcare.coverage.manage', 'Manage RailCare station coverage.')
ON DUPLICATE KEY UPDATE description = VALUES(description);

INSERT IGNORE INTO role_permissions (role_id, permission_id) VALUES
  (1, 1), (1, 2), (1, 7), (1, 8),
  (2, 1), (2, 2), (2, 3), (2, 7), (2, 8), (2, 9), (2, 10),
  (3, 1), (3, 2), (3, 3), (3, 4), (3, 5), (3, 6),
  (3, 7), (3, 8), (3, 9), (3, 10), (3, 11), (3, 12), (3, 13);

-- RailCare sample route identities. Station master data is upserted by scripts/db-setup.mjs
-- before this file runs, so these foreign keys are satisfied on a fresh database.
INSERT INTO trains
  (train_number, train_name, train_type, origin_station_code, destination_station_code,
   total_distance_km, has_pantry, days_of_run)
VALUES
  ('12952', 'NEW DELHI - MUMBAI CENTRAL TEJAS RAJDHANI', 'Rajdhani', 'NDLS', 'MMCT', 1386, TRUE, '1,2,3,4,5,6,7'),
  ('22436', 'VANDE BHARAT EXPRESS', 'Vande Bharat', 'NDLS', 'BSB', 759, TRUE, '1,2,3,4,5,6'),
  ('12002', 'BHOPAL SHATABDI EXPRESS', 'Shatabdi', 'NDLS', 'RKMP', 708, TRUE, '1,2,3,4,5,6,7')
ON DUPLICATE KEY UPDATE
  train_name = VALUES(train_name),
  train_type = VALUES(train_type),
  origin_station_code = VALUES(origin_station_code),
  destination_station_code = VALUES(destination_station_code),
  total_distance_km = VALUES(total_distance_km),
  has_pantry = VALUES(has_pantry),
  days_of_run = VALUES(days_of_run);

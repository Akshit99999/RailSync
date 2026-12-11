-- ============================================================================
-- RAILSYNC - MYSQL 8+ SCHEMA
-- Auth, role-based access control, saved journey data, and railway tables.
-- MySQL is the only SQL dialect used by this project.
-- ============================================================================

SET NAMES utf8mb4;

-- 1. ROLES
CREATE TABLE IF NOT EXISTS roles (
  role_id TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(32) NOT NULL UNIQUE,
  name VARCHAR(50) NOT NULL,
  description VARCHAR(255) NULL,
  role_rank TINYINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 2. PERMISSIONS
CREATE TABLE IF NOT EXISTS permissions (
  permission_id SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(64) NOT NULL UNIQUE,
  description VARCHAR(255) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id TINYINT UNSIGNED NOT NULL,
  permission_id SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (role_id, permission_id),
  CONSTRAINT fk_role_permissions_role
    FOREIGN KEY (role_id) REFERENCES roles(role_id) ON DELETE CASCADE,
  CONSTRAINT fk_role_permissions_permission
    FOREIGN KEY (permission_id) REFERENCES permissions(permission_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 3. USERS
CREATE TABLE IF NOT EXISTS users (
  user_id CHAR(36) PRIMARY KEY,
  role_id TINYINT UNSIGNED NOT NULL DEFAULT 1,
  email VARCHAR(254) NOT NULL UNIQUE,
  full_name VARCHAR(100) NOT NULL,
  phone_number VARCHAR(20) NULL,
  irctc_username VARCHAR(50) NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_role
    FOREIGN KEY (role_id) REFERENCES roles(role_id) ON DELETE RESTRICT,
  INDEX idx_users_email (email),
  INDEX idx_users_role (role_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 4. SERVER-SIDE SESSIONS
CREATE TABLE IF NOT EXISTS auth_sessions (
  session_id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_seen_at DATETIME NULL,
  ip_hash CHAR(64) NULL,
  user_agent VARCHAR(255) NULL,
  CONSTRAINT fk_auth_sessions_user
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  INDEX idx_auth_sessions_user (user_id),
  INDEX idx_auth_sessions_expiry (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 5. AUTH THROTTLING (MySQL-backed, no Redis)
CREATE TABLE IF NOT EXISTS auth_throttle (
  bucket_key VARCHAR(191) PRIMARY KEY,
  attempt_count INT UNSIGNED NOT NULL DEFAULT 0,
  window_started_at DATETIME NOT NULL,
  expires_at DATETIME NOT NULL,
  INDEX idx_auth_throttle_expiry (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 6. AUDIT LOG
CREATE TABLE IF NOT EXISTS audit_log (
  audit_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  actor_user_id CHAR(36) NULL,
  action VARCHAR(64) NOT NULL,
  target_type VARCHAR(32) NULL,
  target_id VARCHAR(64) NULL,
  metadata JSON NULL,
  ip_hash CHAR(64) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_actor
    FOREIGN KEY (actor_user_id) REFERENCES users(user_id) ON DELETE SET NULL,
  INDEX idx_audit_actor (actor_user_id),
  INDEX idx_audit_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 7. SAVED TRAINS
CREATE TABLE IF NOT EXISTS user_saved_trains (
  user_id CHAR(36) NOT NULL,
  train_number VARCHAR(5) NOT NULL,
  train_name VARCHAR(120) NOT NULL,
  origin VARCHAR(10) NULL,
  destination VARCHAR(10) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, train_number),
  CONSTRAINT fk_saved_trains_user
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 8. SAVED PNRS
CREATE TABLE IF NOT EXISTS user_saved_pnrs (
  user_id CHAR(36) NOT NULL,
  pnr_number VARCHAR(10) NOT NULL,
  payload JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, pnr_number),
  CONSTRAINT fk_saved_pnrs_user
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 9. STATIONS
CREATE TABLE IF NOT EXISTS stations (
  station_code VARCHAR(10) PRIMARY KEY,
  station_name VARCHAR(100) NOT NULL,
  state VARCHAR(50) NOT NULL,
  railway_zone VARCHAR(10) NOT NULL,
  division VARCHAR(50) NULL,
  latitude DECIMAL(9, 6) NOT NULL,
  longitude DECIMAL(9, 6) NOT NULL,
  elevation_meters INT DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_stations_zone (railway_zone),
  INDEX idx_stations_state (state)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 10. TRAINS
CREATE TABLE IF NOT EXISTS trains (
  train_number VARCHAR(5) PRIMARY KEY,
  train_name VARCHAR(120) NOT NULL,
  train_type VARCHAR(30) NOT NULL,
  origin_station_code VARCHAR(10) NOT NULL,
  destination_station_code VARCHAR(10) NOT NULL,
  total_distance_km INT NOT NULL,
  has_pantry BOOLEAN NOT NULL DEFAULT TRUE,
  days_of_run VARCHAR(20) NOT NULL DEFAULT '1,2,3,4,5,6,7',
  CONSTRAINT fk_trains_origin
    FOREIGN KEY (origin_station_code) REFERENCES stations(station_code) ON DELETE RESTRICT,
  CONSTRAINT fk_trains_destination
    FOREIGN KEY (destination_station_code) REFERENCES stations(station_code) ON DELETE RESTRICT,
  INDEX idx_trains_type (train_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 11. TRAIN SCHEDULES
CREATE TABLE IF NOT EXISTS train_schedules (
  schedule_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  train_number VARCHAR(5) NOT NULL,
  station_code VARCHAR(10) NOT NULL,
  stop_number INT NOT NULL,
  scheduled_arrival TIME NULL,
  scheduled_departure TIME NULL,
  distance_from_origin_km INT NOT NULL,
  day_count INT NOT NULL DEFAULT 1,
  platform_number VARCHAR(5) NULL DEFAULT '1',
  CONSTRAINT fk_schedules_train
    FOREIGN KEY (train_number) REFERENCES trains(train_number) ON DELETE CASCADE,
  CONSTRAINT fk_schedules_station
    FOREIGN KEY (station_code) REFERENCES stations(station_code) ON DELETE RESTRICT,
  UNIQUE KEY uq_schedule_train_stop (train_number, stop_number),
  INDEX idx_schedules_train (train_number),
  INDEX idx_schedules_station (station_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 12. BOOKINGS
CREATE TABLE IF NOT EXISTS bookings (
  pnr_number VARCHAR(10) PRIMARY KEY,
  user_id CHAR(36) NULL,
  train_number VARCHAR(5) NOT NULL,
  from_station_code VARCHAR(10) NOT NULL,
  to_station_code VARCHAR(10) NOT NULL,
  journey_date DATE NOT NULL,
  travel_class VARCHAR(5) NOT NULL,
  quota VARCHAR(5) NOT NULL DEFAULT 'GN',
  total_base_fare DECIMAL(10, 2) NOT NULL,
  superfast_charges DECIMAL(8, 2) NOT NULL DEFAULT 45.00,
  reservation_fee DECIMAL(8, 2) NOT NULL DEFAULT 40.00,
  gst_amount DECIMAL(8, 2) NOT NULL DEFAULT 0.00,
  total_fare DECIMAL(10, 2) NOT NULL,
  booking_status VARCHAR(20) NOT NULL DEFAULT 'CONFIRMED',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_bookings_user
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL,
  CONSTRAINT fk_bookings_train
    FOREIGN KEY (train_number) REFERENCES trains(train_number) ON DELETE RESTRICT,
  CONSTRAINT fk_bookings_from
    FOREIGN KEY (from_station_code) REFERENCES stations(station_code) ON DELETE RESTRICT,
  CONSTRAINT fk_bookings_to
    FOREIGN KEY (to_station_code) REFERENCES stations(station_code) ON DELETE RESTRICT,
  INDEX idx_bookings_train_date (train_number, journey_date),
  INDEX idx_bookings_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 13. PASSENGERS
CREATE TABLE IF NOT EXISTS passengers (
  passenger_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  pnr_number VARCHAR(10) NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  age INT NOT NULL,
  gender VARCHAR(10) NOT NULL,
  coach_number VARCHAR(5) NOT NULL,
  berth_number INT NOT NULL,
  berth_type VARCHAR(15) NOT NULL,
  booking_status VARCHAR(20) NOT NULL DEFAULT 'CNF',
  CONSTRAINT fk_passengers_booking
    FOREIGN KEY (pnr_number) REFERENCES bookings(pnr_number) ON DELETE CASCADE,
  INDEX idx_passengers_pnr (pnr_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 14. TRAIN REVIEWS
CREATE TABLE IF NOT EXISTS train_reviews (
  review_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  train_number VARCHAR(5) NOT NULL,
  station_code VARCHAR(10) NULL,
  delay_minutes INT NOT NULL DEFAULT 0,
  cleanliness_rating INT NULL,
  punctuality_rating INT NULL,
  food_rating INT NULL,
  comments TEXT NULL,
  reported_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_reviews_train
    FOREIGN KEY (train_number) REFERENCES trains(train_number) ON DELETE CASCADE,
  CONSTRAINT fk_reviews_station
    FOREIGN KEY (station_code) REFERENCES stations(station_code) ON DELETE SET NULL,
  CONSTRAINT chk_cleanliness CHECK (cleanliness_rating IS NULL OR cleanliness_rating BETWEEN 1 AND 5),
  CONSTRAINT chk_punctuality CHECK (punctuality_rating IS NULL OR punctuality_rating BETWEEN 1 AND 5),
  CONSTRAINT chk_food CHECK (food_rating IS NULL OR food_rating BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 15. MIGRATION LEDGER
CREATE TABLE IF NOT EXISTS schema_migrations (
  migration VARCHAR(191) PRIMARY KEY,
  applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 16. RAILCARE SOURCES
CREATE TABLE IF NOT EXISTS railcare_sources (
  source_id VARCHAR(32) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  kind VARCHAR(24) NOT NULL,
  reference_url VARCHAR(255) NULL,
  note VARCHAR(255) NULL,
  is_sample BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_railcare_source_kind
    CHECK (kind IN ('operator', 'station_notice', 'field_check', 'demo_seed', 'provider'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 17. RAILCARE FACILITIES
CREATE TABLE IF NOT EXISTS railcare_facilities (
  facility_id VARCHAR(40) PRIMARY KEY,
  station_code VARCHAR(10) NOT NULL,
  facility_type VARCHAR(32) NOT NULL,
  name VARCHAR(120) NOT NULL,
  description VARCHAR(500) NULL,
  platform_number VARCHAR(5) NULL,
  zone VARCHAR(60) NULL,
  directions VARCHAR(500) NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'unknown',
  availability_note VARCHAR(255) NULL,
  opening_hours VARCHAR(120) NULL,
  location_confidence VARCHAR(12) NOT NULL DEFAULT 'text',
  map_x DECIMAL(5, 2) NULL,
  map_y DECIMAL(5, 2) NULL,
  map_level VARCHAR(20) NULL,
  source_id VARCHAR(32) NOT NULL,
  verification_status VARCHAR(16) NOT NULL DEFAULT 'unverified',
  last_verified_at DATETIME NULL,
  verified_by CHAR(36) NULL,
  is_sample BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_railcare_facility_station
    FOREIGN KEY (station_code) REFERENCES stations(station_code) ON DELETE RESTRICT,
  CONSTRAINT fk_railcare_facility_source
    FOREIGN KEY (source_id) REFERENCES railcare_sources(source_id) ON DELETE RESTRICT,
  CONSTRAINT fk_railcare_facility_verifier
    FOREIGN KEY (verified_by) REFERENCES users(user_id) ON DELETE SET NULL,
  CONSTRAINT chk_railcare_facility_type
    CHECK (facility_type IN ('medical_room', 'first_aid', 'help_desk', 'lift', 'ramp',
      'accessible_toilet', 'wheelchair_assistance', 'accessible_entrance',
      'waiting_room', 'drinking_water', 'other')),
  CONSTRAINT chk_railcare_facility_status
    CHECK (status IN ('available', 'limited', 'unavailable', 'unknown')),
  CONSTRAINT chk_railcare_facility_verification
    CHECK (verification_status IN ('unverified', 'verified')),
  CONSTRAINT chk_railcare_facility_location
    CHECK (location_confidence IN ('mapped', 'text')),
  CONSTRAINT chk_railcare_facility_map_x
    CHECK (map_x IS NULL OR (map_x >= 0 AND map_x <= 100)),
  CONSTRAINT chk_railcare_facility_map_y
    CHECK (map_y IS NULL OR (map_y >= 0 AND map_y <= 100)),
  CONSTRAINT chk_railcare_facility_map_pair
    CHECK (location_confidence = 'text' OR (map_x IS NOT NULL AND map_y IS NOT NULL)),
  INDEX idx_railcare_facility_station (station_code, facility_type),
  INDEX idx_railcare_facility_status (status),
  INDEX idx_railcare_facility_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 18. RAILCARE FACILITY TAGS
CREATE TABLE IF NOT EXISTS railcare_facility_tags (
  facility_id VARCHAR(40) NOT NULL,
  tag VARCHAR(32) NOT NULL,
  PRIMARY KEY (facility_id, tag),
  CONSTRAINT fk_railcare_tag_facility
    FOREIGN KEY (facility_id) REFERENCES railcare_facilities(facility_id) ON DELETE CASCADE,
  CONSTRAINT chk_railcare_tag
    CHECK (tag IN ('step_free', 'lift', 'ramp', 'accessible_toilet', 'wheelchair_assistance',
      'hearing_support', 'visual_support', 'staffed', 'medical', 'seating', 'water', 'baby_care')),
  INDEX idx_railcare_tag (tag)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 19. RAILCARE ACCESSIBILITY PREFERENCES
CREATE TABLE IF NOT EXISTS railcare_preferences (
  user_id CHAR(36) PRIMARY KEY,
  step_free BOOLEAN NOT NULL DEFAULT FALSE,
  lift_required BOOLEAN NOT NULL DEFAULT FALSE,
  wheelchair_assistance BOOLEAN NOT NULL DEFAULT FALSE,
  extra_boarding_minutes TINYINT UNSIGNED NOT NULL DEFAULT 0,
  hearing_support BOOLEAN NOT NULL DEFAULT FALSE,
  visual_support BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_railcare_preferences_user
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  CONSTRAINT chk_railcare_extra_boarding
    CHECK (extra_boarding_minutes IN (0, 15, 30, 45))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 20. RAILCARE FACILITY REPORTS
CREATE TABLE IF NOT EXISTS railcare_reports (
  report_id CHAR(36) PRIMARY KEY,
  reference_code VARCHAR(12) NOT NULL UNIQUE,
  facility_id VARCHAR(40) NULL,
  station_code VARCHAR(10) NOT NULL,
  facility_type VARCHAR(32) NULL,
  report_type VARCHAR(16) NOT NULL,
  details VARCHAR(1000) NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'unverified',
  submitted_by CHAR(36) NOT NULL,
  share_preferences BOOLEAN NOT NULL DEFAULT FALSE,
  shared_preferences JSON NULL,
  reviewed_by CHAR(36) NULL,
  reviewed_at DATETIME NULL,
  review_note VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_railcare_report_facility
    FOREIGN KEY (facility_id) REFERENCES railcare_facilities(facility_id) ON DELETE SET NULL,
  CONSTRAINT fk_railcare_report_station
    FOREIGN KEY (station_code) REFERENCES stations(station_code) ON DELETE RESTRICT,
  CONSTRAINT fk_railcare_report_submitter
    FOREIGN KEY (submitted_by) REFERENCES users(user_id) ON DELETE RESTRICT,
  CONSTRAINT fk_railcare_report_reviewer
    FOREIGN KEY (reviewed_by) REFERENCES users(user_id) ON DELETE SET NULL,
  CONSTRAINT chk_railcare_report_type
    CHECK (report_type IN ('missing', 'unavailable', 'incorrect', 'other')),
  CONSTRAINT chk_railcare_report_status
    CHECK (status IN ('unverified', 'reviewing', 'resolved', 'rejected')),
  INDEX idx_railcare_report_status (status, created_at),
  INDEX idx_railcare_report_station (station_code),
  INDEX idx_railcare_report_submitter (submitted_by)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 21. RAILCARE STATION COVERAGE
CREATE TABLE IF NOT EXISTS railcare_station_coverage (
  station_code VARCHAR(10) PRIMARY KEY,
  coverage_status VARCHAR(16) NOT NULL DEFAULT 'partial',
  note VARCHAR(255) NULL,
  updated_by CHAR(36) NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_railcare_coverage_station
    FOREIGN KEY (station_code) REFERENCES stations(station_code) ON DELETE CASCADE,
  CONSTRAINT fk_railcare_coverage_user
    FOREIGN KEY (updated_by) REFERENCES users(user_id) ON DELETE SET NULL,
  CONSTRAINT chk_railcare_coverage_status
    CHECK (coverage_status IN ('covered', 'partial', 'not_covered'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 22. RAILCARE COACH BOARDING GUIDES
CREATE TABLE IF NOT EXISTS railcare_boarding_guides (
  guide_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  train_number VARCHAR(5) NOT NULL,
  station_code VARCHAR(10) NOT NULL,
  coach_code VARCHAR(5) NOT NULL,
  platform_number VARCHAR(5) NULL,
  board_from VARCHAR(12) NOT NULL DEFAULT 'unknown',
  walk_note VARCHAR(300) NULL,
  accessible_entrance VARCHAR(200) NULL,
  assistance_point VARCHAR(200) NULL,
  source_id VARCHAR(32) NOT NULL,
  is_sample BOOLEAN NOT NULL DEFAULT FALSE,
  verification_status VARCHAR(16) NOT NULL DEFAULT 'unverified',
  last_verified_at DATETIME NULL,
  verified_by CHAR(36) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_railcare_guide_train
    FOREIGN KEY (train_number) REFERENCES trains(train_number) ON DELETE CASCADE,
  CONSTRAINT fk_railcare_guide_station
    FOREIGN KEY (station_code) REFERENCES stations(station_code) ON DELETE CASCADE,
  CONSTRAINT fk_railcare_guide_source
    FOREIGN KEY (source_id) REFERENCES railcare_sources(source_id) ON DELETE RESTRICT,
  CONSTRAINT fk_railcare_guide_verifier
    FOREIGN KEY (verified_by) REFERENCES users(user_id) ON DELETE SET NULL,
  CONSTRAINT chk_railcare_guide_position
    CHECK (board_from IN ('front', 'middle', 'rear', 'unknown')),
  CONSTRAINT chk_railcare_guide_verification
    CHECK (verification_status IN ('unverified', 'verified')),
  UNIQUE KEY uq_railcare_guide_coach (train_number, station_code, coach_code),
  INDEX idx_railcare_guide_station (station_code, train_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

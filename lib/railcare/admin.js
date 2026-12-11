import { randomBytes } from 'node:crypto';
import { query, withTransaction } from '@/lib/mysql';
import { writeAuditEvent } from '@/lib/auth/audit';
import {
  ACCESS_TAGS,
  COVERAGE_STATUSES,
  FACILITY_STATUSES,
  FACILITY_TYPES,
  RAILCARE_PAGE_SIZE,
} from './constants';
import { normalizeText, parsePage } from './validation';

const SOURCE_KINDS = ['operator', 'station_notice', 'field_check', 'demo_seed', 'provider'];
const SOURCE_ID_PATTERN = /^[a-z0-9][a-z0-9-]{1,31}$/;

function lesson(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function toBool(value) {
  return value === true || value === 1 || value === '1';
}

function parseJson(value) {
  if (!value) return null;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function mapAdminFacility(row) {
  return {
    id: row.facility_id,
    stationCode: row.station_code,
    stationName: row.station_name,
    type: row.facility_type,
    name: row.name,
    description: row.description,
    platform: row.platform_number,
    zone: row.zone,
    directions: row.directions,
    status: row.status,
    availabilityNote: row.availability_note,
    openingHours: row.opening_hours,
    locationConfidence: row.location_confidence,
    mapX: row.map_x === null ? null : Number(row.map_x),
    mapY: row.map_y === null ? null : Number(row.map_y),
    mapLevel: row.map_level,
    sourceId: row.source_id,
    sourceName: row.source_name,
    sourceIsSample: toBool(row.source_is_sample),
    verificationStatus: row.verification_status,
    lastVerifiedAt: row.last_verified_at,
    isSample: toBool(row.is_sample),
    isActive: toBool(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    tags: row.tags ? String(row.tags).split(',') : [],
  };
}

const ADMIN_FACILITY_SELECT = `
  SELECT f.facility_id, f.station_code, s.station_name, f.facility_type, f.name,
         f.description, f.platform_number, f.zone, f.directions, f.status,
         f.availability_note, f.opening_hours, f.location_confidence, f.map_x, f.map_y,
         f.map_level, f.source_id, src.name AS source_name, src.is_sample AS source_is_sample,
         f.verification_status, f.last_verified_at, f.is_sample, f.is_active,
         f.created_at, f.updated_at,
         (SELECT GROUP_CONCAT(t.tag ORDER BY t.tag SEPARATOR ',')
            FROM railcare_facility_tags t
           WHERE t.facility_id = f.facility_id) AS tags
    FROM railcare_facilities f
    JOIN stations s ON s.station_code = f.station_code
    JOIN railcare_sources src ON src.source_id = f.source_id
`;

export async function getOverview() {
  const [facilityRows, coverageRows, reportRows, staleRows, recentAudit] = await Promise.all([
    query(
      `SELECT COUNT(*) AS total,
              SUM(is_active = 1) AS active,
              SUM(is_active = 1 AND verification_status = 'verified') AS verified,
              SUM(is_active = 1 AND is_sample = 1) AS sample,
              SUM(is_active = 1 AND verification_status = 'unverified') AS unverified
         FROM railcare_facilities`
    ),
    query(
      `SELECT COUNT(*) AS total,
              SUM(coverage_status = 'covered') AS covered,
              SUM(coverage_status = 'partial') AS partial,
              SUM(coverage_status = 'not_covered') AS not_covered
         FROM railcare_station_coverage`
    ),
    query(
      `SELECT COUNT(*) AS total,
              SUM(status = 'unverified') AS unverified,
              SUM(status = 'reviewing') AS reviewing
         FROM railcare_reports`
    ),
    query(
      `SELECT COUNT(*) AS total
         FROM railcare_facilities
        WHERE is_active = 1
          AND (last_verified_at IS NULL OR last_verified_at < DATE_SUB(CURRENT_TIMESTAMP(), INTERVAL 180 DAY))`
    ),
    query(
      `SELECT a.audit_id, a.action, a.target_type, a.target_id, a.metadata, a.created_at,
              COALESCE(u.email, 'system') AS actor_email
         FROM audit_log a
         LEFT JOIN users u ON u.user_id = a.actor_user_id
        WHERE a.action LIKE 'railcare.%'
        ORDER BY a.created_at DESC
        LIMIT 8`
    ),
  ]);

  return {
    facilities: {
      total: Number(facilityRows[0]?.total || 0),
      active: Number(facilityRows[0]?.active || 0),
      verified: Number(facilityRows[0]?.verified || 0),
      sample: Number(facilityRows[0]?.sample || 0),
      unverified: Number(facilityRows[0]?.unverified || 0),
    },
    coverage: {
      total: Number(coverageRows[0]?.total || 0),
      covered: Number(coverageRows[0]?.covered || 0),
      partial: Number(coverageRows[0]?.partial || 0),
      notCovered: Number(coverageRows[0]?.not_covered || 0),
    },
    reports: {
      total: Number(reportRows[0]?.total || 0),
      unverified: Number(reportRows[0]?.unverified || 0),
      reviewing: Number(reportRows[0]?.reviewing || 0),
    },
    stale: Number(staleRows[0]?.total || 0),
    recentAudit: recentAudit.map((row) => ({
      id: row.audit_id,
      action: row.action,
      targetType: row.target_type,
      targetId: row.target_id,
      metadata: parseJson(row.metadata),
      createdAt: row.created_at,
      actorEmail: row.actor_email,
    })),
  };
}

export async function listAdminFacilities(rawFilters = {}) {
  const q = normalizeText(rawFilters.q, 100);
  const station = normalizeText(rawFilters.station, 10).toUpperCase();
  const type = FACILITY_TYPES.includes(rawFilters.type) ? rawFilters.type : '';
  const status = FACILITY_STATUSES.includes(rawFilters.status) ? rawFilters.status : '';
  const active = rawFilters.active === 'inactive' ? 0 : rawFilters.active === 'all' ? null : 1;
  const page = parsePage(rawFilters.page);
  const limit = RAILCARE_PAGE_SIZE;
  const clauses = [];
  const params = [];

  if (q) {
    clauses.push('(f.name LIKE ? OR f.facility_id LIKE ? OR s.station_name LIKE ?)');
    const like = `%${q}%`;
    params.push(like, like, like);
  }
  if (station) {
    clauses.push('f.station_code = ?');
    params.push(station);
  }
  if (type) {
    clauses.push('f.facility_type = ?');
    params.push(type);
  }
  if (status) {
    clauses.push('f.status = ?');
    params.push(status);
  }
  if (active !== null) {
    clauses.push('f.is_active = ?');
    params.push(active);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const [countRows, rows] = await Promise.all([
    query(
      `SELECT COUNT(*) AS total
         FROM railcare_facilities f
         JOIN stations s ON s.station_code = f.station_code
         ${where}`,
      params
    ),
    query(
      `${ADMIN_FACILITY_SELECT}
        ${where}
        ORDER BY f.is_active DESC, f.station_code ASC, f.name ASC
        LIMIT ? OFFSET ?`,
      [...params, limit, (page - 1) * limit]
    ),
  ]);

  return {
    facilities: rows.map(mapAdminFacility),
    total: Number(countRows[0]?.total || 0),
    page,
    limit,
  };
}

function validateFacilityInput(input = {}, { partial = false } = {}) {
  const values = {};
  const has = (key) => Object.hasOwn(input, key);

  if (!partial || has('stationCode')) {
    const stationCode = normalizeText(input.stationCode, 10).toUpperCase();
    if (!stationCode) throw lesson('Choose a station.');
    values.stationCode = stationCode;
  }
  if (!partial || has('type')) {
    if (!FACILITY_TYPES.includes(input.type)) throw lesson('Choose a valid facility type.');
    values.type = input.type;
  }
  if (!partial || has('name')) {
    const name = normalizeText(input.name, 120);
    if (name.length < 2) throw lesson('Add a facility name.');
    values.name = name;
  }
  if (has('description')) values.description = normalizeText(input.description, 500) || null;
  if (has('platform')) values.platform = normalizeText(input.platform, 5) || null;
  if (has('zone')) values.zone = normalizeText(input.zone, 60) || null;
  if (has('directions')) values.directions = normalizeText(input.directions, 500) || null;
  if (!partial || has('status')) {
    if (!FACILITY_STATUSES.includes(input.status)) {
      throw lesson('Choose a valid facility availability.');
    }
    values.status = input.status;
  }
  if (has('availabilityNote')) {
    values.availabilityNote = normalizeText(input.availabilityNote, 255) || null;
  }
  if (has('openingHours')) values.openingHours = normalizeText(input.openingHours, 120) || null;
  if (!partial || has('sourceId')) {
    const sourceId = normalizeText(input.sourceId, 32);
    if (!sourceId) throw lesson('Choose a source.');
    values.sourceId = sourceId;
  }

  const confidence = has('locationConfidence')
    ? String(input.locationConfidence)
    : partial
      ? null
      : 'text';
  if (confidence && !['mapped', 'text'].includes(confidence)) {
    throw lesson('Choose a valid location confidence.');
  }
  if (confidence) values.locationConfidence = confidence;

  const wantsMap = values.locationConfidence === 'mapped';
  if (wantsMap) {
    const x = Number(input.mapX);
    const y = Number(input.mapY);
    if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 100 || y < 0 || y > 100) {
      throw lesson('Mapped facilities need X and Y positions between 0 and 100.');
    }
    values.mapX = x;
    values.mapY = y;
    values.mapLevel = normalizeText(input.mapLevel, 20) || null;
  } else if (values.locationConfidence === 'text') {
    values.mapX = null;
    values.mapY = null;
    values.mapLevel = null;
  }

  if (has('isSample')) values.isSample = Boolean(input.isSample);
  if (has('isActive')) values.isActive = Boolean(input.isActive);

  if (has('tags')) {
    const tags = Array.isArray(input.tags) ? input.tags : [];
    const invalid = tags.find((tag) => !ACCESS_TAGS.includes(tag));
    if (invalid) throw lesson('Choose valid accessibility tags.');
    values.tags = [...new Set(tags)];
  }

  return values;
}

async function assertStation(stationCode) {
  const rows = await query('SELECT station_code FROM stations WHERE station_code = ? LIMIT 1', [
    stationCode,
  ]);
  if (!rows.length) throw lesson('That station is not in the station master.');
}

async function assertSource(sourceId) {
  const rows = await query('SELECT source_id FROM railcare_sources WHERE source_id = ? LIMIT 1', [
    sourceId,
  ]);
  if (!rows.length) throw lesson('That source does not exist.');
}

async function replaceTags(connection, facilityId, tags) {
  await connection.execute('DELETE FROM railcare_facility_tags WHERE facility_id = ?', [facilityId]);
  for (const tag of tags) {
    await connection.execute(
      'INSERT INTO railcare_facility_tags (facility_id, tag) VALUES (?, ?)',
      [facilityId, tag]
    );
  }
}

export async function createFacility({ actorUserId, input }) {
  const values = validateFacilityInput(input);
  await assertStation(values.stationCode);
  await assertSource(values.sourceId);

  const suffix = randomBytes(3).toString('hex');
  const facilityId = `rc-${values.stationCode.toLowerCase()}-${suffix}`;

  await withTransaction(async (connection) => {
    await connection.execute(
      `INSERT INTO railcare_facilities
        (facility_id, station_code, facility_type, name, description, platform_number, zone,
         directions, status, availability_note, opening_hours, location_confidence,
         map_x, map_y, map_level, source_id, verification_status, is_sample, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'unverified', ?, ?)`,
      [
        facilityId,
        values.stationCode,
        values.type,
        values.name,
        values.description ?? null,
        values.platform ?? null,
        values.zone ?? null,
        values.directions ?? null,
        values.status,
        values.availabilityNote ?? null,
        values.openingHours ?? null,
        values.locationConfidence || 'text',
        values.mapX ?? null,
        values.mapY ?? null,
        values.mapLevel ?? null,
        values.sourceId,
        values.isSample ? 1 : 0,
        values.isActive === false ? 0 : 1,
      ]
    );
    if (values.tags?.length) await replaceTags(connection, facilityId, values.tags);

    await writeAuditEvent({
      actorUserId,
      action: 'railcare.facility.create',
      targetType: 'railcare_facility',
      targetId: facilityId,
      metadata: { stationCode: values.stationCode, type: values.type },
      executor: connection,
    });
  });

  return getAdminFacility(facilityId);
}

export async function getAdminFacility(facilityId) {
  const rows = await query(`${ADMIN_FACILITY_SELECT} WHERE f.facility_id = ? LIMIT 1`, [facilityId]);
  return rows[0] ? mapAdminFacility(rows[0]) : null;
}

export async function updateFacility({ facilityId, actorUserId, input }) {
  const values = validateFacilityInput(input, { partial: true });
  const existingRows = await query(
    'SELECT facility_id, station_code, source_id FROM railcare_facilities WHERE facility_id = ? LIMIT 1',
    [facilityId]
  );
  if (!existingRows.length) throw lesson('Facility not found.', 404);

  if (values.stationCode) await assertStation(values.stationCode);
  if (values.sourceId) await assertSource(values.sourceId);

  const assignments = [];
  const params = [];
  const fieldMap = {
    stationCode: 'station_code',
    type: 'facility_type',
    name: 'name',
    description: 'description',
    platform: 'platform_number',
    zone: 'zone',
    directions: 'directions',
    status: 'status',
    availabilityNote: 'availability_note',
    openingHours: 'opening_hours',
    locationConfidence: 'location_confidence',
    mapX: 'map_x',
    mapY: 'map_y',
    mapLevel: 'map_level',
    sourceId: 'source_id',
    isSample: 'is_sample',
    isActive: 'is_active',
  };

  for (const [key, column] of Object.entries(fieldMap)) {
    if (!Object.hasOwn(values, key)) continue;
    assignments.push(`${column} = ?`);
    const value = values[key];
    params.push(typeof value === 'boolean' ? (value ? 1 : 0) : value);
  }

  if (!assignments.length && values.tags === undefined) {
    throw lesson('No changes were provided.');
  }
  params.push(facilityId);

  await withTransaction(async (connection) => {
    if (assignments.length) {
      await connection.execute(
        `UPDATE railcare_facilities SET ${assignments.join(', ')} WHERE facility_id = ?`,
        params
      );
    }
    if (values.tags !== undefined) {
      await replaceTags(connection, facilityId, values.tags);
    }

    await writeAuditEvent({
      actorUserId,
      action: 'railcare.facility.update',
      targetType: 'railcare_facility',
      targetId: facilityId,
      metadata: {
        fields: [...Object.keys(values).filter((key) => key !== 'tags'), ...(values.tags !== undefined ? ['tags'] : [])],
      },
      executor: connection,
    });
  });

  return getAdminFacility(facilityId);
}

export async function archiveFacility({ facilityId, actorUserId }) {
  const existingRows = await query(
    'SELECT facility_id FROM railcare_facilities WHERE facility_id = ? LIMIT 1',
    [facilityId]
  );
  if (!existingRows.length) throw lesson('Facility not found.', 404);

  await withTransaction(async (connection) => {
    await connection.execute(
      'UPDATE railcare_facilities SET is_active = 0 WHERE facility_id = ?',
      [facilityId]
    );
    await writeAuditEvent({
      actorUserId,
      action: 'railcare.facility.archive',
      targetType: 'railcare_facility',
      targetId: facilityId,
      metadata: { softDelete: true },
      executor: connection,
    });
  });

  return getAdminFacility(facilityId);
}

export async function listSources() {
  const rows = await query(
    `SELECT src.source_id, src.name, src.kind, src.reference_url, src.note, src.is_sample,
            src.created_at, src.updated_at,
            (SELECT COUNT(*) FROM railcare_facilities f
              WHERE f.source_id = src.source_id AND f.is_active = 1) AS facility_count
       FROM railcare_sources src
      ORDER BY src.is_sample DESC, src.name ASC`
  );
  return rows.map((row) => ({
    id: row.source_id,
    name: row.name,
    kind: row.kind,
    referenceUrl: row.reference_url,
    note: row.note,
    isSample: toBool(row.is_sample),
    facilityCount: Number(row.facility_count || 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

function validateSourceInput(input = {}, { partial = false } = {}) {
  const values = {};
  const has = (key) => Object.hasOwn(input, key);

  if (!partial || has('id')) {
    const id = normalizeText(input.id, 32).toLowerCase();
    if (!SOURCE_ID_PATTERN.test(id)) {
      throw lesson('Source ID must be 2–32 lowercase letters, numbers, or dashes.');
    }
    values.id = id;
  }
  if (!partial || has('name')) {
    const name = normalizeText(input.name, 120);
    if (name.length < 2) throw lesson('Add a source name.');
    values.name = name;
  }
  if (!partial || has('kind')) {
    if (!SOURCE_KINDS.includes(input.kind)) throw lesson('Choose a valid source kind.');
    values.kind = input.kind;
  }
  if (has('referenceUrl')) {
    const url = normalizeText(input.referenceUrl, 255);
    if (url && !/^https?:\/\//i.test(url)) throw lesson('Reference URL must start with http.');
    values.referenceUrl = url || null;
  }
  if (has('note')) values.note = normalizeText(input.note, 255) || null;
  if (has('isSample')) values.isSample = Boolean(input.isSample);

  return values;
}

export async function createSource({ actorUserId, input }) {
  const values = validateSourceInput(input);
  const existing = await query('SELECT source_id FROM railcare_sources WHERE source_id = ? LIMIT 1', [
    values.id,
  ]);
  if (existing.length) throw lesson('That source ID already exists.', 409);

  await withTransaction(async (connection) => {
    await connection.execute(
      `INSERT INTO railcare_sources (source_id, name, kind, reference_url, note, is_sample)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        values.id,
        values.name,
        values.kind,
        values.referenceUrl ?? null,
        values.note ?? null,
        values.isSample ? 1 : 0,
      ]
    );
    await writeAuditEvent({
      actorUserId,
      action: 'railcare.source.create',
      targetType: 'railcare_source',
      targetId: values.id,
      metadata: { kind: values.kind },
      executor: connection,
    });
  });

  return (await listSources()).find((source) => source.id === values.id) || null;
}

export async function updateSource({ sourceId, actorUserId, input }) {
  const values = validateSourceInput(input, { partial: true });
  const existing = await query('SELECT source_id FROM railcare_sources WHERE source_id = ? LIMIT 1', [
    sourceId,
  ]);
  if (!existing.length) throw lesson('Source not found.', 404);

  const assignments = [];
  const params = [];
  const fieldMap = {
    name: 'name',
    kind: 'kind',
    referenceUrl: 'reference_url',
    note: 'note',
    isSample: 'is_sample',
  };
  for (const [key, column] of Object.entries(fieldMap)) {
    if (!Object.hasOwn(values, key)) continue;
    assignments.push(`${column} = ?`);
    const value = values[key];
    params.push(typeof value === 'boolean' ? (value ? 1 : 0) : value);
  }
  if (!assignments.length) throw lesson('No changes were provided.');
  params.push(sourceId);

  await withTransaction(async (connection) => {
    await connection.execute(
      `UPDATE railcare_sources SET ${assignments.join(', ')} WHERE source_id = ?`,
      params
    );
    await writeAuditEvent({
      actorUserId,
      action: 'railcare.source.update',
      targetType: 'railcare_source',
      targetId: sourceId,
      metadata: { fields: Object.keys(values) },
      executor: connection,
    });
  });

  return (await listSources()).find((source) => source.id === sourceId) || null;
}

export async function archiveSource({ sourceId, actorUserId }) {
  const usage = await query(
    `SELECT COUNT(*) AS total FROM railcare_facilities WHERE source_id = ?`,
    [sourceId]
  );
  if (Number(usage[0]?.total || 0) > 0) {
    throw lesson(
      'This source is still referenced by facility records, including archived ones. Reassign them first.',
      409
    );
  }

  const existing = await query('SELECT source_id FROM railcare_sources WHERE source_id = ? LIMIT 1', [
    sourceId,
  ]);
  if (!existing.length) throw lesson('Source not found.', 404);

  await withTransaction(async (connection) => {
    await connection.execute('DELETE FROM railcare_sources WHERE source_id = ?', [sourceId]);
    await writeAuditEvent({
      actorUserId,
      action: 'railcare.source.archive',
      targetType: 'railcare_source',
      targetId: sourceId,
      metadata: {},
      executor: connection,
    });
  });

  return { id: sourceId, archived: true };
}

export async function listCoverage({ q = '', page = 1 } = {}) {
  const search = normalizeText(q, 100);
  const currentPage = parsePage(page);
  const limit = RAILCARE_PAGE_SIZE;
  const clauses = [];
  const params = [];
  if (search) {
    clauses.push('(s.station_code LIKE ? OR s.station_name LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

  const [countRows, rows] = await Promise.all([
    query(`SELECT COUNT(*) AS total FROM stations s ${where}`, params),
    query(
      `SELECT s.station_code, s.station_name, s.railway_zone,
              c.coverage_status, c.note, c.updated_at,
              (SELECT COUNT(*) FROM railcare_facilities f
                WHERE f.station_code = s.station_code AND f.is_active = 1) AS facility_count
         FROM stations s
         LEFT JOIN railcare_station_coverage c ON c.station_code = s.station_code
         ${where}
         ORDER BY (c.station_code IS NULL), s.station_name ASC
         LIMIT ? OFFSET ?`,
      [...params, limit, (currentPage - 1) * limit]
    ),
  ]);

  return {
    stations: rows.map((row) => ({
      stationCode: row.station_code,
      stationName: row.station_name,
      zoneCode: row.railway_zone,
      coverageStatus: row.coverage_status || null,
      note: row.note,
      updatedAt: row.updated_at,
      facilityCount: Number(row.facility_count || 0),
    })),
    total: Number(countRows[0]?.total || 0),
    page: currentPage,
    limit,
  };
}

export async function updateCoverage({ stationCode, actorUserId, status, note }) {
  const code = normalizeText(stationCode, 10).toUpperCase();
  if (!COVERAGE_STATUSES.includes(status)) throw lesson('Choose a valid coverage status.');
  await assertStation(code);

  await withTransaction(async (connection) => {
    await connection.execute(
      `INSERT INTO railcare_station_coverage
        (station_code, coverage_status, note, updated_by)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         coverage_status = VALUES(coverage_status),
         note = VALUES(note),
         updated_by = VALUES(updated_by)`,
      [code, status, normalizeText(note, 255) || null, actorUserId]
    );
    await writeAuditEvent({
      actorUserId,
      action: 'railcare.coverage.update',
      targetType: 'railcare_station_coverage',
      targetId: code,
      metadata: { status },
      executor: connection,
    });
  });

  const result = await listCoverage({ q: code, page: 1 });
  return result.stations.find((station) => station.stationCode === code) || null;
}

export async function listModeration({ status = 'all', page = 1 } = {}) {
  const allowed = ['unverified', 'reviewing', 'resolved', 'rejected', 'all'];
  const chosen = allowed.includes(status) ? status : 'all';
  const currentPage = parsePage(page);
  const limit = RAILCARE_PAGE_SIZE;
  const where = chosen === 'all' ? '' : 'WHERE r.status = ?';
  const params = chosen === 'all' ? [] : [chosen];

  const [countRows, rows] = await Promise.all([
    query(`SELECT COUNT(*) AS total FROM railcare_reports r ${where}`, params),
    query(
      `SELECT r.report_id, r.reference_code, r.station_code, s.station_name, r.report_type,
              r.status, r.details, r.review_note, r.reviewed_at, r.created_at,
              f.name AS facility_name, COALESCE(u.email, 'unknown') AS reviewer_email
         FROM railcare_reports r
         JOIN stations s ON s.station_code = r.station_code
         LEFT JOIN railcare_facilities f ON f.facility_id = r.facility_id
         LEFT JOIN users u ON u.user_id = r.reviewed_by
         ${where}
         ORDER BY r.created_at DESC
         LIMIT ? OFFSET ?`,
      [...params, limit, (currentPage - 1) * limit]
    ),
  ]);

  return {
    reports: rows.map((row) => ({
      id: row.report_id,
      reference: row.reference_code,
      stationCode: row.station_code,
      stationName: row.station_name,
      reportType: row.report_type,
      status: row.status,
      details: row.details,
      facilityName: row.facility_name,
      reviewNote: row.review_note,
      reviewedAt: row.reviewed_at,
      reviewerEmail: row.reviewer_email,
      createdAt: row.created_at,
    })),
    total: Number(countRows[0]?.total || 0),
    page: currentPage,
    limit,
  };
}

export async function listRailCareAudit({ limit = 100 } = {}) {
  const rows = await query(
    `SELECT a.audit_id, a.action, a.target_type, a.target_id, a.metadata, a.created_at,
            COALESCE(u.email, 'system') AS actor_email
       FROM audit_log a
       LEFT JOIN users u ON u.user_id = a.actor_user_id
      WHERE a.action LIKE 'railcare.%'
      ORDER BY a.created_at DESC
      LIMIT ?`,
    [Math.min(Math.max(Number(limit) || 100, 1), 200)]
  );

  return rows.map((row) => ({
    id: row.audit_id,
    action: row.action,
    targetType: row.target_type,
    targetId: row.target_id,
    metadata: parseJson(row.metadata),
    createdAt: row.created_at,
    actorEmail: row.actor_email,
  }));
}

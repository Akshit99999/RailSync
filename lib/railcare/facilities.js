import { query } from '@/lib/mysql';
import {
  COVERAGE_NEEDS,
  NEEDS,
  RAILCARE_PAGE_SIZE,
} from './constants';
import { coverageForFacilities } from './coverage';
import { normalizeFilters, parsePage } from './validation';

const FACILITY_SELECT = `
  SELECT f.facility_id, f.station_code, s.station_name, s.state, s.railway_zone,
         f.facility_type, f.name, f.description, f.platform_number, f.zone, f.directions,
         f.status, f.availability_note, f.opening_hours, f.location_confidence,
         f.map_x, f.map_y, f.map_level, f.source_id,
         src.name AS source_name, src.kind AS source_kind, src.is_sample AS source_is_sample,
         f.verification_status, f.last_verified_at, f.is_sample, f.is_active,
         (SELECT GROUP_CONCAT(t.tag ORDER BY t.tag SEPARATOR ',')
            FROM railcare_facility_tags t
           WHERE t.facility_id = f.facility_id) AS tags
    FROM railcare_facilities f
    JOIN stations s ON s.station_code = f.station_code
    JOIN railcare_sources src ON src.source_id = f.source_id
`;

function asBoolean(value) {
  return value === true || value === 1 || value === '1';
}

function mapFacility(row) {
  return {
    id: row.facility_id,
    stationCode: row.station_code,
    stationName: row.station_name,
    state: row.state,
    zoneCode: row.railway_zone,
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
    map:
      row.location_confidence === 'mapped' && row.map_x !== null && row.map_y !== null
        ? {
            x: Number(row.map_x),
            y: Number(row.map_y),
            level: row.map_level,
          }
        : null,
    source: {
      id: row.source_id,
      name: row.source_name,
      kind: row.source_kind,
      isSample: asBoolean(row.source_is_sample),
    },
    verification: {
      status: row.verification_status,
      isVerified: row.verification_status === 'verified',
      lastVerifiedAt: row.last_verified_at,
    },
    isSample: asBoolean(row.is_sample),
    active: asBoolean(row.is_active),
    tags: row.tags ? String(row.tags).split(',') : [],
  };
}

function needClause(need) {
  const rule = NEEDS[need];
  if (!rule) return null;

  const clauses = [];
  const params = [];

  if (rule.types?.length) {
    clauses.push(`f.facility_type IN (${rule.types.map(() => '?').join(', ')})`);
    params.push(...rule.types);
  }
  if (rule.tags?.length) {
    clauses.push(
      `EXISTS (SELECT 1 FROM railcare_facility_tags nt
                WHERE nt.facility_id = f.facility_id
                  AND nt.tag IN (${rule.tags.map(() => '?').join(', ')}))`
    );
    params.push(...rule.tags);
  }

  if (!clauses.length) return null;
  return { sql: `(${clauses.join(' OR ')})`, params };
}

function buildFacilityWhere(filters) {
  const clauses = ['f.is_active = 1'];
  const params = [];

  if (filters.q) {
    const term = `%${filters.q}%`;
    clauses.push(
      `(f.name LIKE ? OR f.directions LIKE ? OR s.station_name LIKE ? OR f.station_code LIKE ? OR f.facility_type LIKE ?)`
    );
    params.push(term, term, term, term, term);
  }
  if (filters.station) {
    clauses.push('f.station_code = ?');
    params.push(filters.station);
  }
  if (filters.type) {
    clauses.push('f.facility_type = ?');
    params.push(filters.type);
  }
  if (filters.platform) {
    clauses.push('f.platform_number = ?');
    params.push(filters.platform);
  }
  if (filters.status) {
    clauses.push('f.status = ?');
    params.push(filters.status);
  }

  const need = filters.need ? needClause(filters.need) : null;
  if (need) {
    clauses.push(need.sql);
    params.push(...need.params);
  }

  return { sql: clauses.join(' AND '), params };
}

export async function listFacilities(rawFilters = {}) {
  const filters = normalizeFilters(rawFilters);
  const { sql: whereSql, params } = buildFacilityWhere(filters);
  const limit = RAILCARE_PAGE_SIZE;
  const page = parsePage(filters.page);
  const offset = (page - 1) * limit;

  const [countRows, rows] = await Promise.all([
    query(`SELECT COUNT(*) AS total FROM railcare_facilities f
             JOIN stations s ON s.station_code = f.station_code
            WHERE ${whereSql}`, params),
    query(
      `${FACILITY_SELECT} WHERE ${whereSql}
        ORDER BY f.station_code ASC, f.facility_type ASC, f.name ASC
        LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    ),
  ]);

  return {
    facilities: rows.map(mapFacility),
    total: Number(countRows[0]?.total || 0),
    page,
    limit,
  };
}

export async function listFacilitiesForStations(stationCodes = []) {
  const codes = [...new Set(stationCodes.map((code) => String(code || '').toUpperCase()).filter(Boolean))];
  if (!codes.length) return [];

  const rows = await query(
    `${FACILITY_SELECT}
      WHERE f.is_active = 1
        AND f.station_code IN (${codes.map(() => '?').join(', ')})
      ORDER BY f.station_code ASC, f.facility_type ASC, f.name ASC`,
    codes
  );
  return rows.map(mapFacility);
}

export async function getFacility(facilityId) {
  const rows = await query(
    `${FACILITY_SELECT} WHERE f.facility_id = ? LIMIT 1`,
    [String(facilityId || '').trim()]
  );
  return rows[0] ? mapFacility(rows[0]) : null;
}

export async function listStationOptions() {
  const rows = await query(
    `SELECT station_code, station_name, railway_zone
       FROM stations
      ORDER BY station_name ASC`
  );
  return rows.map((row) => ({
    code: row.station_code,
    name: row.station_name,
    zoneCode: row.railway_zone,
  }));
}

export async function listFacilityOptions() {
  const rows = await query(
    `SELECT f.facility_id, f.station_code, f.facility_type, f.name, f.is_active
       FROM railcare_facilities f
      WHERE f.is_active = 1
      ORDER BY f.station_code ASC, f.name ASC`
  );
  return rows.map((row) => ({
    id: row.facility_id,
    stationCode: row.station_code,
    type: row.facility_type,
    name: row.name,
  }));
}

export async function getStation(stationCode) {
  const code = String(stationCode || '').trim().toUpperCase();
  const rows = await query(
    `SELECT station_code, station_name, state, railway_zone, division
       FROM stations WHERE station_code = ? LIMIT 1`,
    [code]
  );
  if (!rows.length) return null;
  return {
    code: rows[0].station_code,
    name: rows[0].station_name,
    state: rows[0].state,
    zoneCode: rows[0].railway_zone,
    division: rows[0].division,
  };
}

export async function getBoardingGuide({ trainNumber, stationCode, coachCode }) {
  const rows = await query(
    `SELECT g.guide_id, g.train_number, g.station_code, g.coach_code, g.platform_number,
            g.board_from, g.walk_note, g.accessible_entrance, g.assistance_point,
            g.source_id, src.name AS source_name, src.is_sample AS source_is_sample,
            g.is_sample, g.verification_status, g.last_verified_at
       FROM railcare_boarding_guides g
       JOIN railcare_sources src ON src.source_id = g.source_id
      WHERE g.train_number = ? AND g.station_code = ? AND g.coach_code = ?
      LIMIT 1`,
    [String(trainNumber || '').trim(), String(stationCode || '').toUpperCase(), String(coachCode || '').trim()]
  );
  if (!rows.length) return null;
  const row = rows[0];
  return {
    guideId: Number(row.guide_id),
    trainNumber: row.train_number,
    stationCode: row.station_code,
    coachCode: row.coach_code,
    platform: row.platform_number,
    boardFrom: row.board_from,
    walkNote: row.walk_note,
    accessibleEntrance: row.accessible_entrance,
    assistancePoint: row.assistance_point,
    source: {
      id: row.source_id,
      name: row.source_name,
      isSample: asBoolean(row.source_is_sample),
    },
    isSample: asBoolean(row.is_sample),
    verification: {
      status: row.verification_status,
      isVerified: row.verification_status === 'verified',
      lastVerifiedAt: row.last_verified_at,
    },
  };
}

export async function getStationSupport(stationCode, { trainNumber = null, coachCode = null } = {}) {
  const station = await getStation(stationCode);
  if (!station) return null;

  const [facilities, coverageRows, guides] = await Promise.all([
    listFacilitiesForStations([station.code]),
    query(
      `SELECT coverage_status, note, updated_at
         FROM railcare_station_coverage WHERE station_code = ? LIMIT 1`,
      [station.code]
    ),
    trainNumber && coachCode
      ? getBoardingGuide({ trainNumber, stationCode: station.code, coachCode })
      : Promise.resolve(null),
  ]);

  const coverage = coverageForFacilities(facilities);
  const sourceMap = new Map();
  for (const facility of facilities) {
    sourceMap.set(facility.source.id, facility.source);
  }

  return {
    station,
    facilities,
    coverage,
    coverageRecord: coverageRows[0]
      ? {
          status: coverageRows[0].coverage_status,
          note: coverageRows[0].note,
          updatedAt: coverageRows[0].updated_at,
        }
      : null,
    boardingGuide: guides,
    sources: [...sourceMap.values()],
  };
}

function coverageFromCounts(counts) {
  const met = COVERAGE_NEEDS.filter((need) => Number(counts[need] || 0) > 0).length;
  return {
    state: met === COVERAGE_NEEDS.length ? 'covered' : met > 0 ? 'partial' : 'none',
    met,
    total: COVERAGE_NEEDS.length,
  };
}

export async function listStationsWithSupport(rawFilters = {}) {
  const q = String(rawFilters.q || '').trim().slice(0, 100);
  const page = parsePage(rawFilters.page);
  const limit = RAILCARE_PAGE_SIZE;
  const offset = (page - 1) * limit;
  const term = `%${q}%`;

  const baseWhere = `
    (EXISTS (SELECT 1 FROM railcare_facilities rf
              WHERE rf.station_code = s.station_code AND rf.is_active = 1)
     OR EXISTS (SELECT 1 FROM railcare_station_coverage rc
                 WHERE rc.station_code = s.station_code))
    AND (? = '' OR s.station_code LIKE ? OR s.station_name LIKE ? OR s.state LIKE ?)
  `;
  const params = [q, term, term, term];

  const [countRows, rows] = await Promise.all([
    query(`SELECT COUNT(*) AS total FROM stations s WHERE ${baseWhere}`, params),
    query(
      `SELECT s.station_code, s.station_name, s.state, s.railway_zone,
              c.coverage_status, c.note AS coverage_note, c.updated_at AS coverage_updated_at,
              (SELECT COUNT(*) FROM railcare_facilities f
                WHERE f.station_code = s.station_code AND f.is_active = 1) AS facility_count,
              (SELECT COUNT(*) FROM railcare_facilities f
                WHERE f.station_code = s.station_code AND f.is_active = 1
                  AND f.facility_type IN ('medical_room', 'first_aid')) AS medical,
              (SELECT COUNT(*) FROM railcare_facilities f
                WHERE f.station_code = s.station_code AND f.is_active = 1
                  AND f.facility_type = 'help_desk') AS help,
              (SELECT COUNT(*) FROM railcare_facilities f
                WHERE f.station_code = s.station_code AND f.is_active = 1
                  AND (f.facility_type IN ('lift', 'ramp')
                       OR EXISTS (SELECT 1 FROM railcare_facility_tags t
                                   WHERE t.facility_id = f.facility_id AND t.tag = 'step_free'))) AS step_free,
              (SELECT COUNT(*) FROM railcare_facilities f
                WHERE f.station_code = s.station_code AND f.is_active = 1
                  AND f.facility_type = 'accessible_toilet') AS accessible_toilet,
              (SELECT COUNT(*) FROM railcare_facilities f
                WHERE f.station_code = s.station_code AND f.is_active = 1
                  AND f.facility_type = 'wheelchair_assistance') AS wheelchair
         FROM stations s
         LEFT JOIN railcare_station_coverage c ON c.station_code = s.station_code
        WHERE ${baseWhere}
        ORDER BY facility_count DESC, s.station_name ASC
        LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    ),
  ]);

  const stations = rows.map((row) => {
    const coverage = coverageFromCounts(row);
    return {
      code: row.station_code,
      name: row.station_name,
      state: row.state,
      zoneCode: row.railway_zone,
      facilityCount: Number(row.facility_count || 0),
      coverage,
      coverageStatus: row.coverage_status || coverage.state,
      coverageNote: row.coverage_note,
      coverageUpdatedAt: row.coverage_updated_at,
    };
  });

  return {
    stations,
    total: Number(countRows[0]?.total || 0),
    page,
    limit,
  };
}

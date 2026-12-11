import { randomBytes, randomUUID } from 'node:crypto';
import { query, withTransaction } from '@/lib/mysql';
import { writeAuditEvent } from '@/lib/auth/audit';
import { RAILCARE_PAGE_SIZE } from './constants';
import { getPreferences, preferenceSnapshot } from './preferences';
import { isFacilityStatus, normalizeText, parsePage } from './validation';

const REFERENCE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function createReferenceCode() {
  const bytes = randomBytes(6);
  let code = '';
  for (let index = 0; index < bytes.length; index += 1) {
    code += REFERENCE_ALPHABET[bytes[index] % REFERENCE_ALPHABET.length];
  }
  return `RC-${code}`;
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

function asBoolean(value) {
  return value === true || value === 1 || value === '1';
}

function mapReport(row) {
  return {
    id: row.report_id,
    reference: row.reference_code,
    stationCode: row.station_code,
    stationName: row.station_name,
    facilityId: row.facility_id,
    facilityName: row.facility_name || null,
    facilityType: row.actual_facility_type || row.requested_facility_type || null,
    reportType: row.report_type,
    details: row.details,
    status: row.status,
    sharePreferences: asBoolean(row.share_preferences),
    sharedPreferences: asBoolean(row.share_preferences)
      ? parseJson(row.shared_preferences)
      : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    reviewedAt: row.reviewed_at,
    reviewNote: row.review_note,
    facility: row.facility_id
      ? {
          id: row.facility_id,
          name: row.facility_name,
          type: row.actual_facility_type,
          status: row.facility_status,
          availabilityNote: row.facility_availability_note,
          openingHours: row.facility_opening_hours,
          verificationStatus: row.facility_verification_status,
          lastVerifiedAt: row.facility_last_verified_at,
          sourceName: row.source_name,
          sourceIsSample: asBoolean(row.source_is_sample),
        }
      : null,
  };
}

const REPORT_SELECT = `
  SELECT r.report_id, r.reference_code, r.station_code, s.station_name,
         r.facility_id, f.name AS facility_name, f.facility_type AS actual_facility_type,
         r.facility_type AS requested_facility_type,
         r.report_type, r.details, r.status, r.share_preferences, r.shared_preferences,
         r.created_at, r.updated_at, r.reviewed_at, r.review_note
    FROM railcare_reports r
    JOIN stations s ON s.station_code = r.station_code
    LEFT JOIN railcare_facilities f ON f.facility_id = r.facility_id
`;

export async function createReport({ userId, values }) {
  const stationRows = await query(
    'SELECT station_code FROM stations WHERE station_code = ? LIMIT 1',
    [values.stationCode]
  );
  if (!stationRows.length) {
    return { error: 'That station is not in the RailCare directory.', status: 400 };
  }

  let facility = null;
  if (values.facilityId) {
    const rows = await query(
      `SELECT facility_id, station_code, is_active
         FROM railcare_facilities
        WHERE facility_id = ?
        LIMIT 1`,
      [values.facilityId]
    );
    facility = rows[0] || null;
    if (!facility || facility.station_code !== values.stationCode) {
      return { error: 'That facility does not belong to the selected station.', status: 400 };
    }
    if (!asBoolean(facility.is_active)) {
      return { error: 'That facility is no longer an active listing.', status: 400 };
    }
  }

  const preferences = values.sharePreferences
    ? preferenceSnapshot(await getPreferences(userId))
    : null;
  const reportId = randomUUID();

  const created = await withTransaction(async (connection) => {
    let reference = '';
    for (let attempt = 0; attempt < 5; attempt += 1) {
      reference = createReferenceCode();
      try {
        await connection.execute(
          `INSERT INTO railcare_reports
            (report_id, reference_code, facility_id, station_code, facility_type,
             report_type, details, status, submitted_by, share_preferences,
             shared_preferences)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'unverified', ?, ?, ?)`,
          [
            reportId,
            reference,
            values.facilityId,
            values.stationCode,
            values.facilityType,
            values.reportType,
            values.details,
            userId,
            values.sharePreferences ? 1 : 0,
            preferences ? JSON.stringify(preferences) : null,
          ]
        );
        break;
      } catch (error) {
        if (error?.code !== 'ER_DUP_ENTRY' || attempt === 4) throw error;
      }
    }

    await writeAuditEvent({
      actorUserId: userId,
      action: 'railcare.report.submit',
      targetType: 'railcare_report',
      targetId: reportId,
      metadata: {
        reference,
        stationCode: values.stationCode,
        reportType: values.reportType,
        facilityId: values.facilityId,
      },
      executor: connection,
    });

    return { id: reportId, reference };
  });

  return { report: await getReport(created.id) };
}

export async function getReport(reportId) {
  const rows = await query(
    `SELECT r.report_id, r.reference_code, r.station_code, s.station_name,
            r.facility_id, f.name AS facility_name, f.facility_type AS actual_facility_type,
            f.status AS facility_status, f.availability_note AS facility_availability_note,
            f.opening_hours AS facility_opening_hours,
            f.verification_status AS facility_verification_status,
            f.last_verified_at AS facility_last_verified_at,
            src.name AS source_name, src.is_sample AS source_is_sample,
            r.facility_type AS requested_facility_type,
            r.report_type, r.details, r.status, r.share_preferences, r.shared_preferences,
            r.created_at, r.updated_at, r.reviewed_at, r.review_note
       FROM railcare_reports r
       JOIN stations s ON s.station_code = r.station_code
       LEFT JOIN railcare_facilities f ON f.facility_id = r.facility_id
       LEFT JOIN railcare_sources src ON src.source_id = f.source_id
      WHERE r.report_id = ?
      LIMIT 1`,
    [reportId]
  );
  return rows[0] ? mapReport(rows[0]) : null;
}

export async function listMyReports(userId, { limit = 20 } = {}) {
  const rows = await query(
    `${REPORT_SELECT}
      WHERE r.submitted_by = ?
      ORDER BY r.created_at DESC
      LIMIT ?`,
    [userId, Math.min(Math.max(Number(limit) || 20, 1), 50)]
  );
  return rows.map(mapReport);
}

function queueWhere(filters) {
  const clauses = [];
  const params = [];

  if (filters.status && filters.status !== 'all') {
    clauses.push('r.status = ?');
    params.push(filters.status);
  }
  if (filters.station) {
    clauses.push('r.station_code = ?');
    params.push(filters.station);
  }
  if (filters.type) {
    clauses.push('r.report_type = ?');
    params.push(filters.type);
  }

  return {
    sql: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '',
    params,
  };
}

export async function listReviewQueue(rawFilters = {}) {
  const filters = {
    status: ['unverified', 'reviewing', 'resolved', 'rejected', 'all'].includes(
      String(rawFilters.status || '')
    )
      ? String(rawFilters.status)
      : 'unverified',
    station: String(rawFilters.station || '').trim().toUpperCase().slice(0, 10),
    type: ['missing', 'unavailable', 'incorrect', 'other'].includes(
      String(rawFilters.type || '')
    )
      ? String(rawFilters.type)
      : '',
  };
  const page = parsePage(rawFilters.page);
  const limit = RAILCARE_PAGE_SIZE;
  const offset = (page - 1) * limit;
  const where = queueWhere(filters);

  const [countRows, rows] = await Promise.all([
    query(
      `SELECT COUNT(*) AS total
         FROM railcare_reports r
         ${where.sql}`,
      where.params
    ),
    query(
      `${REPORT_SELECT}
        ${where.sql}
        ORDER BY FIELD(r.status, 'unverified', 'reviewing', 'resolved', 'rejected'),
                 r.created_at ASC
        LIMIT ? OFFSET ?`,
      [...where.params, limit, offset]
    ),
  ]);

  return {
    reports: rows.map(mapReport),
    total: Number(countRows[0]?.total || 0),
    page,
    limit,
    filters,
  };
}

function reviewError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function normalizeFacilityUpdate(update = {}) {
  const values = {};
  if (Object.hasOwn(update, 'status')) {
    if (!isFacilityStatus(update.status)) {
      throw reviewError('Choose a valid facility availability.');
    }
    values.status = String(update.status);
  }
  if (Object.hasOwn(update, 'openingHours')) {
    values.openingHours = normalizeText(update.openingHours, 120) || null;
  }
  if (Object.hasOwn(update, 'availabilityNote')) {
    values.availabilityNote = normalizeText(update.availabilityNote, 255) || null;
  }
  return values;
}

export async function reviewReport({
  reportId,
  actorUserId,
  action,
  note = '',
  facilityUpdate = null,
}) {
  if (!['start', 'resolve', 'reject'].includes(action)) {
    throw reviewError('Choose a valid review action.');
  }
  const reviewNote = normalizeText(note, 500);
  if (action !== 'start' && reviewNote.length < 3) {
    throw reviewError('Add a short review note before resolving or rejecting.');
  }

  const update = facilityUpdate ? normalizeFacilityUpdate(facilityUpdate) : null;
  const hasFacilityUpdate = Boolean(update && Object.keys(update).length);
  if (hasFacilityUpdate && action !== 'resolve') {
    throw reviewError('Facility changes can only be applied when resolving a report.');
  }

  const result = await withTransaction(async (connection) => {
    const [reports] = await connection.execute(
      `SELECT report_id, reference_code, station_code, facility_id, status
         FROM railcare_reports
        WHERE report_id = ?
        FOR UPDATE`,
      [reportId]
    );
    const report = reports[0];
    if (!report) throw reviewError('Report not found.', 404);

    if (['resolved', 'rejected'].includes(report.status)) {
      return { conflict: true };
    }
    if (action === 'start' && report.status !== 'unverified') {
      return { conflict: true };
    }

    const nextStatus =
      action === 'start' ? 'reviewing' : action === 'resolve' ? 'resolved' : 'rejected';
    const reviewedAtSql = action === 'start' ? null : 'CURRENT_TIMESTAMP()';

    const [statusResult] = await connection.execute(
      `UPDATE railcare_reports
          SET status = ?,
              review_note = ?,
              reviewed_by = ?,
              reviewed_at = ${reviewedAtSql || 'NULL'}
        WHERE report_id = ?
          AND status IN ('unverified', 'reviewing')`,
      [
        nextStatus,
        action === 'start' ? null : reviewNote,
        action === 'start' ? null : actorUserId,
        reportId,
      ]
    );

    if (!statusResult.affectedRows) return { conflict: true };

    if (hasFacilityUpdate) {
      if (!report.facility_id) {
        throw reviewError('This report is not linked to a facility, so it cannot update one.');
      }

      const assignments = [];
      const params = [];
      if (Object.hasOwn(update, 'status')) {
        assignments.push('status = ?');
        params.push(update.status);
      }
      if (Object.hasOwn(update, 'openingHours')) {
        assignments.push('opening_hours = ?');
        params.push(update.openingHours);
      }
      if (Object.hasOwn(update, 'availabilityNote')) {
        assignments.push('availability_note = ?');
        params.push(update.availabilityNote);
      }
      assignments.push(
        "verification_status = 'verified'",
        'last_verified_at = CURRENT_TIMESTAMP()',
        'verified_by = ?'
      );
      params.push(actorUserId, report.facility_id, report.station_code);

      const [facilityResult] = await connection.execute(
        `UPDATE railcare_facilities
            SET ${assignments.join(', ')}
          WHERE facility_id = ? AND station_code = ?`,
        params
      );
      if (!facilityResult.affectedRows) {
        throw reviewError('The linked facility could not be updated.', 409);
      }

      await writeAuditEvent({
        actorUserId,
        action: 'railcare.facility.verify',
        targetType: 'railcare_facility',
        targetId: report.facility_id,
        metadata: {
          reportId,
          stationCode: report.station_code,
          fields: Object.keys(update),
        },
        executor: connection,
      });
    }

    await writeAuditEvent({
      actorUserId,
      action: 'railcare.report.review',
      targetType: 'railcare_report',
      targetId: reportId,
      metadata: {
        reference: report.reference_code,
        stationCode: report.station_code,
        from: report.status,
        to: nextStatus,
        facilityUpdated: hasFacilityUpdate,
      },
      executor: connection,
    });

    return { conflict: false, status: nextStatus };
  });

  if (result.conflict) return { conflict: true };
  return { report: await getReport(reportId) };
}

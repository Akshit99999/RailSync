import { query } from '@/lib/mysql';

export async function listSavedTrains(userId) {
  return query(
    `SELECT train_number, train_name, origin, destination, created_at
       FROM user_saved_trains
      WHERE user_id = ?
      ORDER BY created_at DESC`,
    [userId]
  );
}

export async function saveTrain(userId, { trainNumber, trainName, origin, destination }) {
  await query(
    `INSERT INTO user_saved_trains
      (user_id, train_number, train_name, origin, destination)
     VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       train_name = VALUES(train_name),
       origin = VALUES(origin),
       destination = VALUES(destination)`,
    [userId, trainNumber, trainName, origin || null, destination || null]
  );
}

export async function deleteSavedTrain(userId, trainNumber) {
  await query('DELETE FROM user_saved_trains WHERE user_id = ? AND train_number = ?', [
    userId,
    trainNumber,
  ]);
}

export async function listSavedPnrs(userId) {
  return query(
    `SELECT pnr_number, payload, created_at
       FROM user_saved_pnrs
      WHERE user_id = ?
      ORDER BY created_at DESC`,
    [userId]
  );
}

export async function savePnr(userId, { pnrNumber, payload }) {
  await query(
    `INSERT INTO user_saved_pnrs (user_id, pnr_number, payload)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE payload = VALUES(payload)`,
    [userId, pnrNumber, JSON.stringify(payload || {})]
  );
}

export async function deleteSavedPnr(userId, pnrNumber) {
  await query('DELETE FROM user_saved_pnrs WHERE user_id = ? AND pnr_number = ?', [
    userId,
    pnrNumber,
  ]);
}

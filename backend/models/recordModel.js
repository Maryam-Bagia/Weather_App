// All database queries for saved records live here (the "model" layer).
// Routes call these functions, so SQL stays in one place.
const { db, inTransaction } = require("../db");
const { describeWeather } = require("../utils/weatherCodes");

// Get the daily rows for one record and add a text description + icon to each
function getDays(recordId) {
  const rows = db
    .prepare(
      `SELECT date, temp_max, temp_min, precipitation, weather_code
       FROM daily_weather WHERE record_id = ? ORDER BY date`,
    )
    .all(recordId);
  return rows.map((row) => ({ ...row, ...describeWeather(row.weather_code) }));
}

// READ one record (with its days). Returns undefined if not found.
function getRecordById(id) {
  const record = db.prepare("SELECT * FROM records WHERE id = ?").get(id);
  if (!record) return undefined;
  record.days = getDays(id);
  return record;
}

// READ all records, newest first. "search" is optional text to filter by location.
function getAllRecords(search) {
  let rows;
  if (search) {
    rows = db
      .prepare(
        "SELECT * FROM records WHERE location_name LIKE ? ORDER BY id DESC",
      )
      .all(`%${search}%`);
  } else {
    rows = db.prepare("SELECT * FROM records ORDER BY id DESC").all();
  }
  return rows.map((record) => ({ ...record, days: getDays(record.id) }));
}

// Helper: insert all daily rows for a record
function insertDays(recordId, days) {
  const insert = db.prepare(
    `INSERT INTO daily_weather (record_id, date, temp_max, temp_min, precipitation, weather_code)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );
  for (const d of days) {
    insert.run(
      recordId,
      d.date,
      d.tempMax,
      d.tempMin,
      d.precipitation,
      d.weatherCode,
    );
  }
}

// CREATE a record + its daily rows (saved together as one transaction).
function createRecord(place, startDate, endDate, note, days) {
  return inTransaction(() => {
    const result = db
      .prepare(
        `INSERT INTO records (location_name, country, latitude, longitude, start_date, end_date, note)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        place.name,
        place.country,
        place.latitude,
        place.longitude,
        startDate,
        endDate,
        note || null,
      );
    const id = Number(result.lastInsertRowid);
    insertDays(id, days);
    return id;
  });
}

// UPDATE a record. If "days" is given, the old daily rows are replaced by the new ones.
function updateRecord(id, place, startDate, endDate, note, days) {
  inTransaction(() => {
    db.prepare(
      `UPDATE records
       SET location_name = ?, country = ?, latitude = ?, longitude = ?,
           start_date = ?, end_date = ?, note = ?, updated_at = datetime('now')
       WHERE id = ?`,
    ).run(
      place.name,
      place.country,
      place.latitude,
      place.longitude,
      startDate,
      endDate,
      note || null,
      id,
    );

    if (days) {
      db.prepare("DELETE FROM daily_weather WHERE record_id = ?").run(id);
      insertDays(id, days);
    }
  });
}

// DELETE a record. Returns true if something was deleted.
function deleteRecord(id) {
  const result = db.prepare("DELETE FROM records WHERE id = ?").run(id);
  return result.changes > 0;
}

module.exports = {
  getRecordById,
  getAllRecords,
  createRecord,
  updateRecord,
  deleteRecord,
};

// Opens the SQLite database and creates the tables if they don't exist yet.
// SQLite stores everything in one file (weather.db), so no database server is needed.
//
// We use "node:sqlite", which is BUILT INTO Node.js (version 22.13 or newer).
// That means there is nothing extra to install or compile.
const { DatabaseSync } = require("node:sqlite");
const path = require("path");

// DB_FILE can be changed with an environment variable (the tests use ":memory:")
const dbFile = process.env.DB_FILE || path.join(__dirname, "weather.db");
const db = new DatabaseSync(dbFile);

// Make SQLite enforce foreign keys, so deleting a record also deletes its daily rows
db.exec("PRAGMA foreign_keys = ON");

db.exec(`
  -- One row per saved search (location + date range)
  CREATE TABLE IF NOT EXISTS records (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    location_name TEXT    NOT NULL,
    country       TEXT,
    latitude      REAL    NOT NULL,
    longitude     REAL    NOT NULL,
    start_date    TEXT    NOT NULL,
    end_date      TEXT    NOT NULL,
    note          TEXT,
    created_at    TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at    TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  -- One row per day of weather that belongs to a record
  CREATE TABLE IF NOT EXISTS daily_weather (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    record_id     INTEGER NOT NULL REFERENCES records(id) ON DELETE CASCADE,
    date          TEXT    NOT NULL,
    temp_max      REAL,
    temp_min      REAL,
    precipitation REAL,
    weather_code  INTEGER
  );
`);

// A transaction means "all or nothing": if anything inside fails, nothing is saved.
// Usage: inTransaction(() => { ...several queries... })
function inTransaction(work) {
  db.exec("BEGIN");
  try {
    const result = work();
    db.exec("COMMIT");
    return result;
  } catch (err) {
    db.exec("ROLLBACK"); // undo everything done since BEGIN
    throw err;
  }
}

module.exports = { db, inTransaction };

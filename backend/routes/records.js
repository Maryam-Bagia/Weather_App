// CRUD routes for saved weather records (location + date range).
//   POST   /api/records        CREATE
//   GET    /api/records        READ all   (optional ?search=text)
//   GET    /api/records/:id    READ one
//   PUT    /api/records/:id    UPDATE
//   DELETE /api/records/:id    DELETE
const express = require('express');
const model = require('../models/recordModel');
const { findLocation, getDailyRange } = require('../services/weatherService');
const { validateDateRange, validateNote } = require('../utils/validators');
const { AppError } = require('../utils/errors');

const router = express.Router();

// Make sure :id in the URL is a positive whole number
function parseId(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw new AppError('Invalid record id.', 400);
  return id;
}

// ---------- CREATE ----------
router.post('/', async (req, res, next) => {
  try {
    const { location, startDate, endDate, note } = req.body;

    // 1. validate the dates and the note
    const problem = validateDateRange(startDate, endDate) || validateNote(note);
    if (problem) throw new AppError(problem, 400);

    // 2. validate the location (this throws 404 if the place does not exist)
    const place = await findLocation(location);

    // 3. get the temperatures for every day in the range
    const days = await getDailyRange(place.latitude, place.longitude, startDate, endDate);

    // 4. save everything and send back the new record
    const id = model.createRecord(place, startDate, endDate, note, days);
    res.status(201).json(model.getRecordById(id));
  } catch (err) {
    next(err);
  }
});

// ---------- READ ALL ----------
router.get('/', (req, res, next) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    res.json(model.getAllRecords(search));
  } catch (err) {
    next(err);
  }
});

// ---------- READ ONE ----------
router.get('/:id', (req, res, next) => {
  try {
    const record = model.getRecordById(parseId(req));
    if (!record) throw new AppError('Record not found.', 404);
    res.json(record);
  } catch (err) {
    next(err);
  }
});

// ---------- UPDATE ----------
// You can change the location, the dates and the note. Anything you leave out stays the same.
router.put('/:id', async (req, res, next) => {
  try {
    const id = parseId(req);
    const existing = model.getRecordById(id);
    if (!existing) throw new AppError('Record not found.', 404);

    const body = req.body;
    const startDate = body.startDate !== undefined ? body.startDate : existing.start_date;
    const endDate = body.endDate !== undefined ? body.endDate : existing.end_date;
    const note = body.note !== undefined ? body.note : existing.note;

    const problem = validateDateRange(startDate, endDate) || validateNote(note);
    if (problem) throw new AppError(problem, 400);

    // Did the user type a different location than the one saved?
    let place = {
      name: existing.location_name,
      country: existing.country,
      latitude: existing.latitude,
      longitude: existing.longitude,
    };
    const typedLocation = typeof body.location === 'string' ? body.location.trim() : '';
    const locationChanged = typedLocation !== '' && typedLocation.toLowerCase() !== existing.location_name.toLowerCase();
    if (locationChanged) place = await findLocation(typedLocation); // validates the new place

    // Weather only needs to be fetched again if the place or the dates changed
    const datesChanged = startDate !== existing.start_date || endDate !== existing.end_date;
    const days = locationChanged || datesChanged
      ? await getDailyRange(place.latitude, place.longitude, startDate, endDate)
      : null;

    model.updateRecord(id, place, startDate, endDate, note, days);
    res.json(model.getRecordById(id));
  } catch (err) {
    next(err);
  }
});

// ---------- DELETE ----------
router.delete('/:id', (req, res, next) => {
  try {
    const deleted = model.deleteRecord(parseId(req));
    if (!deleted) throw new AppError('Record not found.', 404);
    res.json({ message: 'Record deleted.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

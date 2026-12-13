// GET /api/weather?q=Surat&units=metric
// q can be a city, zip code, landmark or "lat,lon".
const express = require('express');
const { findLocation, getWeather } = require('../services/weatherService');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const units = req.query.units === 'imperial' ? 'imperial' : 'metric';
    const place = await findLocation(req.query.q); // throws 400/404 if the input is bad
    const weather = await getWeather(place, units);
    res.json(weather);
  } catch (err) {
    next(err); // pass the error to the error handler in app.js
  }
});

module.exports = router;

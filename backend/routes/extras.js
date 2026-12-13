// Extra features: GET /api/extras/videos?q=Surat   and   GET /api/extras/map?lat=..&lon=..&name=..
const express = require('express');
const { getVideos, getMap } = require('../services/extrasService');
const { AppError } = require('../utils/errors');

const router = express.Router();

router.get('/videos', async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!q) throw new AppError('Query "q" is required.', 400);
    res.json(await getVideos(q));
  } catch (err) {
    next(err);
  }
});

router.get('/map', (req, res, next) => {
  try {
    res.json(getMap(parseFloat(req.query.lat), parseFloat(req.query.lon), req.query.name));
  } catch (err) {
    next(err);
  }
});

module.exports = router;

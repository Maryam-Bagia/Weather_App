// GET /api/export/:format          -> export ALL records
// GET /api/export/:format?id=3     -> export just record 3
// format = json | csv | xml | md | pdf
const express = require('express');
const model = require('../models/recordModel');
const exporter = require('../services/exportService');
const { AppError } = require('../utils/errors');

const router = express.Router();

router.get('/:format', (req, res, next) => {
  try {
    const format = req.params.format.toLowerCase();

    // Pick the records to export
    let records;
    if (req.query.id) {
      const record = model.getRecordById(Number(req.query.id));
      if (!record) throw new AppError('Record not found.', 404);
      records = [record];
    } else {
      records = model.getAllRecords();
    }
    if (records.length === 0) throw new AppError('There are no records to export yet.', 404);

    // The "attachment" header makes the browser download the file
    const send = (contentType, extension, body) => {
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="weather-records.${extension}"`);
      res.send(body);
    };

    if (format === 'json') return send('application/json', 'json', exporter.toJSON(records));
    if (format === 'csv') return send('text/csv; charset=utf-8', 'csv', exporter.toCSV(records));
    if (format === 'xml') return send('application/xml', 'xml', exporter.toXML(records));
    if (format === 'md') return send('text/markdown; charset=utf-8', 'md', exporter.toMarkdown(records));
    if (format === 'pdf') {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="weather-records.pdf"');
      return exporter.writePDF(records, res);
    }

    throw new AppError('Unknown format. Use json, csv, xml, md or pdf.', 400);
  } catch (err) {
    next(err);
  }
});

module.exports = router;

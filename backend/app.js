// Builds the Express app (routes + error handling). server.js starts it.
// It is kept separate from server.js so the tests can use it without opening a port.
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const weatherRoutes = require('./routes/weather');
const recordRoutes = require('./routes/records');
const exportRoutes = require('./routes/export');
const extrasRoutes = require('./routes/extras');

const app = express();

app.use(cors());          // lets the React dev server call this API
app.use(express.json());  // lets us read JSON request bodies

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/weather', weatherRoutes);
app.use('/api/records', recordRoutes);
app.use('/api/export', exportRoutes);
app.use('/api/extras', extrasRoutes);

// Unknown API address
app.use('/api', (req, res) => res.status(404).json({ error: 'API route not found.' }));

// After "npm run build" the React app is in frontend/dist. If it exists, serve it,
// so the whole app can run from a single server.
const distFolder = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(distFolder)) {
  app.use(express.static(distFolder));
  app.get('*', (req, res) => res.sendFile(path.join(distFolder, 'index.html')));
}

// Error handler: every "next(err)" and every thrown AppError ends up here
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON.' });
  }
  const status = err.status || 500;
  if (status === 500) console.error(err); // only unexpected errors are logged
  res.status(status).json({ error: status === 500 ? 'Something went wrong on the server.' : err.message });
});

module.exports = app;

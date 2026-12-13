// Starts the web server. Run with: npm start   (or npm run dev for auto-restart)
const app = require('./app');

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Weather API running on http://localhost:${PORT}`);
});

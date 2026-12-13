const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const express = require("express");
const cors = require("cors");
const fs = require("fs");

const weatherRoutes = require("./routes/weather");
const recordRoutes = require("./routes/records");
const exportRoutes = require("./routes/export");
const extrasRoutes = require("./routes/extras");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) =>
  res.json({
    status: "ok",
    youtubeKeyLoaded: Boolean(process.env.YOUTUBE_API_KEY),
    googleMapsKeyLoaded: Boolean(process.env.GOOGLE_MAPS_API_KEY),
  }),
);
app.use("/api/weather", weatherRoutes);
app.use("/api/records", recordRoutes);
app.use("/api/export", exportRoutes);
app.use("/api/extras", extrasRoutes);

// Unknown API address
app.use("/api", (req, res) =>
  res.status(404).json({ error: "API route not found." }),
);

const distFolder = path.join(__dirname, "..", "frontend", "dist");
if (fs.existsSync(distFolder)) {
  app.use(express.static(distFolder));
  app.get("*", (req, res) => res.sendFile(path.join(distFolder, "index.html")));
}

// Error handler: every "next(err)" and every thrown AppError ends up here
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Request body is not valid JSON." });
  }
  const status = err.status || 500;
  if (status === 500) console.error(err); // only unexpected errors are logged
  res.status(status).json({
    error: status === 500 ? "Something went wrong on the server." : err.message,
  });
});

module.exports = app;

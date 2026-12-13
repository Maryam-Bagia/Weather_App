# Weather App: Full Stack Technical Assessment

**Submission for: AI Engineer Intern, PM Accelerator**
**Assessment completed: Full Stack (Tech Assessment #1 Frontend + Tech Assessment #2 Backend)**

**Author:** Maryam Bagia

**Demo video:** https://weatherappforpma.netlify.app

**Repository:** https://github.com/Maryam-Bagia/Weather_App

A web app that returns live weather and a 5-day forecast for any location, and lets users save
location + date-range queries to a database (full CRUD) and export them in five formats.

## Tech stack

| Layer           | Technology                                                                                       |
| --------------- | ------------------------------------------------------------------------------------------------ |
| Frontend        | React 18 (Vite), JavaScript, CSS (no Python/Java frameworks)                                     |
| Backend         | Node.js, Express (REST API)                                                                      |
| Database        | SQLite via Node's built-in `node:sqlite` (no native compilation)                                 |
| Weather data    | Open-Meteo (forecast, archive, geocoding, air quality). No API key required                      |
| Additional APIs | Nominatim / OpenStreetMap (landmark search, reverse geocoding), YouTube Data API v3, Google Maps |
| Export          | JSON, CSV, XML, Markdown, PDF (PDFKit)                                                           |
| Tests           | Node built-in test runner, external APIs mocked                                                  |

## Getting started

**Prerequisite:** Node.js 22.13 or newer.

```bash
npm run setup      # installs root, backend and frontend dependencies
npm run dev        # backend on :5000, frontend on :5173
```

Open http://localhost:5173.

Other scripts: `npm test`, `npm run build` (production build), `npm start` (serves API and built frontend on :5000).

Dependencies are declared in `backend/package.json` and `frontend/package.json`.

### Optional configuration

The app runs fully without any keys. To enable optional features:

```bash
cp backend/.env.example backend/.env    # Windows: copy backend\.env.example backend\.env
```

| Variable              | Purpose                                     | If not set                          |
| --------------------- | ------------------------------------------- | ----------------------------------- |
| `YOUTUBE_API_KEY`     | Shows location videos (YouTube Data API v3) | A "Search YouTube" link is shown    |
| `GOOGLE_MAPS_API_KEY` | Official Google Maps Embed API              | Google's key-free embed URL is used |
| `PORT`                | Backend port (default 5000)                 | 5000                                |

## Features

### Assessment #1: Frontend

- **Location input:** city, town, postal/zip code, landmark, or GPS coordinates (`lat,lon`).
- **Current location:** one-click weather using the browser Geolocation API.
- **Current weather:** temperature, feels-like, condition, humidity, wind speed and direction, pressure, cloud cover, chance of rain, UV index, sunrise/sunset, air quality (AQI), and local time at the searched place.
- **5-day forecast:** card grid with high/low, condition icon, and rain probability.
- **Icons:** weather condition icons for current and forecast views.
- **Error handling:** location not found, invalid input, out-of-range coordinates, upstream API failure, backend unreachable, and geolocation denied or unavailable. Each shows a specific message.
- **Responsive:** CSS grid/flexbox with breakpoints for desktop, tablet and phone; tables scroll inside their container.
- **Units:** Celsius/Fahrenheit toggle.
- **Real data only:** all weather comes from live APIs.

### Assessment #2: Backend

- **Create:** save a location and date range. The server validates dates, resolves the location, fetches daily temperatures for the range, and stores them.
- **Read:** list all saved records (with optional search by location) or fetch one with its daily data.
- **Update:** edit location, dates or note. Changes are re-validated and weather is re-fetched when the place or dates change.
- **Delete:** removes a record and its daily rows (`ON DELETE CASCADE`).
- **Validation:** see the table below.
- **API integrations:** Google Maps (embedded map + link), YouTube videos, Nominatim, Open-Meteo Air Quality.
- **Export:** all records or a single record as JSON, CSV, XML, Markdown or PDF.
- **Info section:** the app displays the author's name and a PM Accelerator description.

### Validation rules

| Input       | Rule                                                                                               |
| ----------- | -------------------------------------------------------------------------------------------------- |
| Dates       | Must be real calendar dates in `YYYY-MM-DD` format                                                 |
| Date range  | Start <= end; max 31 days; not before 1940-01-01; not more than 14 days in the future              |
| Location    | Must resolve to a real place: Open-Meteo fuzzy geocoding, then Nominatim fallback, otherwise `404` |
| Coordinates | Latitude -90 to 90, longitude -180 to 180                                                          |
| Note        | Optional, max 200 characters                                                                       |

## Architecture

```
React component -> api.js -> Express route -> service / model -> SQLite or external API
```

```
weather-app/
├── package.json                 Root scripts
├── backend/
│   ├── server.js                Entry point
│   ├── app.js                   Express app, middleware, error handler
│   ├── db.js                    SQLite connection, schema, transaction helper
│   ├── routes/                  weather.js, records.js, export.js, extras.js
│   ├── models/recordModel.js    All SQL queries
│   ├── services/                weatherService.js, extrasService.js, exportService.js
│   ├── utils/                   validators.js, weatherCodes.js, errors.js
│   └── test/api.test.js         Automated tests
└── frontend/
    └── src/
        ├── App.jsx, App.css, main.jsx
        ├── api.js               Backend client
        ├── config.js            Author name + PM Accelerator text
        └── components/          Search, CurrentWeather, Forecast, Map, Videos,
                                 Record form/list/card, About, ErrorMessage
```

Design notes:

- Routes stay thin. Business logic lives in `services/`, SQL in `models/`.
- Errors are raised as `AppError(message, status)` and converted to `{ "error": "..." }` JSON by a single error handler.
- Multi-statement writes (record + daily rows) run in a transaction, so a failure never leaves partial data.
- Past dates use Open-Meteo's archive API and recent/future dates use the forecast API. Ranges that span both are fetched in two calls and merged.

## Database schema

```sql
records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  location_name TEXT NOT NULL, country TEXT,
  latitude REAL NOT NULL, longitude REAL NOT NULL,
  start_date TEXT NOT NULL, end_date TEXT NOT NULL,
  note TEXT, created_at TEXT, updated_at TEXT
)

daily_weather (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  record_id INTEGER NOT NULL REFERENCES records(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  temp_max REAL, temp_min REAL, precipitation REAL, weather_code INTEGER
)
```

## REST API

| Method | Endpoint                                           | Description                                                         |
| ------ | -------------------------------------------------- | ------------------------------------------------------------------- |
| GET    | `/api/weather?q=<location>&units=metric\|imperial` | Current weather + 5-day forecast                                    |
| POST   | `/api/records`                                     | Create. Body: `{ location, startDate, endDate, note? }`             |
| GET    | `/api/records?search=<text>`                       | List records (search optional)                                      |
| GET    | `/api/records/:id`                                 | Get one record with daily data                                      |
| PUT    | `/api/records/:id`                                 | Update `location`, `startDate`, `endDate`, `note` (partial allowed) |
| DELETE | `/api/records/:id`                                 | Delete a record                                                     |
| GET    | `/api/export/:format[?id=<id>]`                    | `json`, `csv`, `xml`, `md`, `pdf` (all records, or one with `id`)   |
| GET    | `/api/extras/videos?q=<place>`                     | YouTube videos for a place                                          |
| GET    | `/api/extras/map?lat=&lon=&name=`                  | Google Maps embed URL and link                                      |
| GET    | `/api/health`                                      | Health check                                                        |

Example:

```bash
curl -X POST http://localhost:5000/api/records \
  -H "Content-Type: application/json" \
  -d '{"location":"Paris","startDate":"2026-11-01","endDate":"2026-11-05","note":"Trip"}'
```

Error format: `{ "error": "message" }` with status `400` (invalid input), `404` (not found), `502` (weather service unavailable) or `500` (unexpected).

## Testing

`npm test` runs 9 automated tests with the external APIs mocked, so they are deterministic and run offline. They cover:

- location search and error cases
- full CRUD
- all five export formats
- date-range validation
- merging of past and forecast date ranges
- transaction rollback on a failed save
- the extras endpoints

## Limitations

- Saved records are stored in °C and mm. The live weather view supports both units.
- Open-Meteo's free tier limits history/forecast ranges. Date ranges are capped at 31 days and 14 days ahead.
- The YouTube Data API free quota allows roughly 100 searches per day.
- Without `GOOGLE_MAPS_API_KEY`, the map uses Google's key-free embed URL, which is not an officially documented API. Set the key for production use.
- No authentication or per-user data separation, as the assessment states it is not required.

## About PM Accelerator

The Product Manager Accelerator Program is designed to support PM professionals through every stage of their careers.

From students looking for entry-level jobs to Directors looking to take on a leadership role, our program has helped over hundreds of students fulfill their career aspirations.

---

Built by Maryam Bagia.

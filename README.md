# Weather App (Full Stack)

**Assessment completed: Tech Assessment #1 (Frontend) + Tech Assessment #2 (Backend), i.e. Full Stack.**

A weather app where you can search any place, see live weather and a 5-day forecast, and save
trips (location + date range) in a database with full CRUD and data export.

- **Frontend:** React (Vite), plain JavaScript, plain CSS
- **Backend:** Node.js + Express REST API
- **Database:** SQLite (one file, no server to install), using the SQLite that is built into Node.js (`node:sqlite`), so nothing needs to be compiled
- **Weather data:** [Open-Meteo](https://open-meteo.com) (free, no API key)
- **Extra APIs:** Nominatim/OpenStreetMap (landmarks), Open-Meteo Air Quality, YouTube Data API, Google Maps

---

## 1. How to run

You need **Node.js 22.13 or newer** ([download](https://nodejs.org)). Check with `node -v`.
No Visual Studio or C++ build tools are needed.

```bash
# 1. Install everything (root + backend + frontend)
npm run setup

# 2. (Optional) add API keys for YouTube / Google Maps
cp backend/.env.example backend/.env      # Windows: copy backend\.env.example backend\.env
#    then open backend/.env and paste your keys

# 3. Start backend (port 5000) and frontend (port 5173) together
npm run dev
```

Open **http://localhost:5173**.

The app works without any API keys. Without a YouTube key the video section shows a
"Search YouTube" link instead of videos. Without a Maps key a key-free Google Maps embed is used.

**Run as a single server (optional):** `npm run build` then `npm start`, and open http://localhost:5000.

**Run the tests:** `npm test` (uses fake API answers, so it works offline).

**Requirements file:** the packages are listed in `backend/package.json` and `frontend/package.json`
(`npm run setup` installs them).

### Before you submit
1. Open `frontend/src/config.js` and set `MY_NAME` to your name.
2. In the same file, replace `PMA_DESCRIPTION` with the "About" text from the PM Accelerator LinkedIn page.
3. Make sure `backend/.env` is **not** uploaded (it is already in `.gitignore`).

---

## 2. Project structure

```
weather-app/
├── package.json              Root scripts (setup, dev, build, start, test)
├── README.md
├── backend/
│   ├── server.js             Starts the server
│   ├── app.js                Express app: middleware, routes, error handler
│   ├── db.js                 SQLite connection, table creation, transaction helper
│   ├── .env.example          Optional API keys
│   ├── routes/               URL handling (thin files)
│   │   ├── weather.js        GET  /api/weather
│   │   ├── records.js        CRUD /api/records
│   │   ├── export.js         GET  /api/export/:format
│   │   └── extras.js         GET  /api/extras/videos, /api/extras/map
│   ├── models/
│   │   └── recordModel.js    All SQL queries
│   ├── services/             Talks to outside APIs / builds files
│   │   ├── weatherService.js Geocoding, current weather, forecast, history
│   │   ├── extrasService.js  YouTube + Google Maps
│   │   └── exportService.js  JSON, CSV, XML, Markdown, PDF
│   ├── utils/
│   │   ├── validators.js     Date range + note validation
│   │   ├── weatherCodes.js   Weather code -> text + icon
│   │   └── errors.js         AppError (error with HTTP status)
│   └── test/api.test.js      Automated tests
└── frontend/
    ├── index.html, vite.config.js, package.json
    └── src/
        ├── main.jsx, App.jsx, App.css
        ├── config.js         YOUR NAME + PM Accelerator text
        ├── api.js            All calls to the backend
        ├── utils.js          Small helpers
        └── components/       SearchBar, CurrentWeather, Forecast, MapView, Videos,
                              WeatherTab, RecordForm, RecordCard, RecordsTab, AboutPM, ErrorMessage
```

How a request flows: **React component -> api.js -> Express route -> service / model -> response**.

---

## 3. Requirements checklist

### Tech Assessment #1: Frontend
| Requirement | Where |
| --- | --- |
| Enter a location (zip, GPS, landmark, town, city) | `SearchBar.jsx`, `weatherService.findLocation()` |
| Clear weather display with useful details | `CurrentWeather.jsx` |
| Weather for current location | "Use my location" button in `WeatherTab.jsx` (browser geolocation) |
| Icons / images | Emoji weather icons from `utils/weatherCodes.js` |
| 5-day forecast | `Forecast.jsx` |
| Error handling | `ErrorMessage.jsx`: place not found, bad input, API down, server down, location permission denied |
| Real data, not static | Open-Meteo API |
| JavaScript framework, web first, responsive | React + CSS grid/flexbox + media queries in `App.css` |

### Tech Assessment #2: Backend
| Requirement | Where |
| --- | --- |
| CREATE: location + date range, store temperatures | `POST /api/records` |
| Validate date ranges | `utils/validators.js` (real date, start <= end, max 31 days, not too far ahead) |
| Validate location exists / fuzzy match | `findLocation()`: Open-Meteo fuzzy search, then Nominatim fallback, else 404 |
| READ | `GET /api/records`, `GET /api/records/:id` (+ search by location) |
| UPDATE with validation | `PUT /api/records/:id` (re-validates, re-fetches weather if place or dates change) |
| DELETE | `DELETE /api/records/:id` |
| API integration: YouTube | `Videos.jsx` + `extrasService.getVideos()` |
| API integration: Google Maps | `MapView.jsx` + `extrasService.getMap()` |
| Additional APIs | Nominatim (landmarks, reverse geocoding), Open-Meteo Air Quality |
| Export JSON, XML, CSV, PDF, Markdown | `exportService.js`, `GET /api/export/:format` (all 5 formats) |
| Name + PM Accelerator description in app | `AboutPM.jsx` + `config.js` |

### Extras I added (things a traveller might not think about)
- Local time at the searched place and its timezone
- Feels-like temperature, humidity, wind direction, pressure, cloud cover
- UV index, sunrise/sunset, chance of rain
- Air quality (AQI)
- Short tips (umbrella, sunscreen, heat, cold, wind, air quality)
- Celsius / Fahrenheit switch
- Export one record or all records
- Automated tests

---

## 4. API reference

| Method | URL | What it does |
| --- | --- | --- |
| GET | `/api/weather?q=Surat&units=metric` | Current weather + 5-day forecast. `q` can be a city, zip, landmark or `lat,lon`. `units` = `metric` or `imperial` |
| POST | `/api/records` | Body: `{ "location": "Paris", "startDate": "2026-11-01", "endDate": "2026-11-05", "note": "optional" }` |
| GET | `/api/records?search=par` | List saved records (search is optional) |
| GET | `/api/records/:id` | One record with its daily weather |
| PUT | `/api/records/:id` | Update `location`, `startDate`, `endDate`, `note` (send only what changes) |
| DELETE | `/api/records/:id` | Delete a record and its daily rows |
| GET | `/api/export/:format` | `json`, `csv`, `xml`, `md` or `pdf`. Add `?id=3` for one record |
| GET | `/api/extras/videos?q=Surat` | YouTube videos (needs `YOUTUBE_API_KEY`) |
| GET | `/api/extras/map?lat=21.19&lon=72.83&name=Surat` | Google Maps embed + link |

Errors always look like `{ "error": "message" }` with a proper status (400 bad input, 404 not found, 502 weather service down).

**Database tables:** `records` (one row per saved search) and `daily_weather` (one row per day, linked by `record_id` with `ON DELETE CASCADE`).

---

## 5. Notes
- You may see a one-line "SQLite is an experimental feature" warning on some Node versions. It is harmless.
- `npm warn deprecated` messages during install come from the PDF library's own dependencies. They are harmless.
- Saved temperatures are always in °C and rain in mm. The live weather view supports °C and °F.
- Old dates come from Open-Meteo's archive API. The last 7 days and future dates come from its forecast API. A range that covers both is joined automatically.
- Date ranges are limited to 31 days and up to 14 days in the future (free API limits).

---

## 6. Demo video checklist (1-2 minutes)
1. Show the app: search a city, a zip code, a landmark, then `21.17,72.83`, then "Use my location".
2. Show the 5-day forecast, map, videos, and the °C/°F switch.
3. Show an error: search `asdfghjkl` (not found), then stop the backend and search again (server unreachable).
4. Saved records tab: create a record, edit its dates, show the daily table, delete one.
5. Show a validation error (end date before start date).
6. Export a file (CSV or PDF) and open it.
7. Show the code briefly: `routes/records.js`, `models/recordModel.js`, `weatherService.js`, `db.js` tables.
8. Mention your name and the PM Accelerator section at the bottom of the page.

## 7. Submission checklist
- [ ] GitHub repo is **public** (or private with collaborators `community@pmaccelerator.io` and `hr@pmaccelerator.io`)
- [ ] README is included (this file) and clone/download works
- [ ] Demo video link is viewable (Drive / YouTube / Vimeo)
- [ ] You say in the form that you completed **Full Stack (Assessment #1 and #2)**
- [ ] Your name is set in `frontend/src/config.js`

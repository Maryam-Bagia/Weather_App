process.env.DB_FILE = ":memory:"; // use a throw-away database
const test = require("node:test");
const assert = require("node:assert");

const realFetch = global.fetch;
global.fetch = async (url) => {
  const u = String(url);
  const json = (data) => ({ ok: true, status: 200, json: async () => data });

  if (u.includes("geocoding-api.open-meteo.com")) {
    if (u.includes("name=Surat")) {
      return json({
        results: [
          {
            name: "Surat",
            country: "India",
            latitude: 21.19,
            longitude: 72.83,
          },
        ],
      });
    }
    return json({}); // nothing found
  }
  if (u.includes("nominatim.openstreetmap.org/search")) return json([]); // landmark search finds nothing
  if (u.includes("nominatim.openstreetmap.org/reverse")) {
    return json({ address: { city: "Surat", country: "India" } });
  }
  if (u.includes("air-quality-api"))
    return json({ current: { us_aqi: 80, pm2_5: 20 } });
  if (
    u.includes("archive-api") ||
    (u.includes("api.open-meteo.com") && u.includes("start_date"))
  ) {
    const start = new URL(u).searchParams.get("start_date");
    const end = new URL(u).searchParams.get("end_date");
    const time = [];
    for (
      let d = new Date(start + "T00:00:00Z");
      d <= new Date(end + "T00:00:00Z");
      d.setUTCDate(d.getUTCDate() + 1)
    ) {
      time.push(d.toISOString().slice(0, 10));
    }
    return json({
      daily: {
        time,
        temperature_2m_max: time.map(() => 32),
        temperature_2m_min: time.map(() => 24),
        precipitation_sum: time.map(() => 0),
        weather_code: time.map(() => 1),
      },
    });
  }
  if (u.includes("api.open-meteo.com/v1/forecast")) {
    const time = [
      "2026-12-12",
      "2026-12-13",
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
    ];
    return json({
      timezone: "Asia/Kolkata",
      current: {
        time: "2026-12-12T10:00",
        temperature_2m: 30,
        apparent_temperature: 32,
        relative_humidity_2m: 50,
        precipitation: 0,
        weather_code: 2,
        cloud_cover: 40,
        pressure_msl: 1012,
        wind_speed_10m: 10,
        wind_direction_10m: 90,
        is_day: 1,
      },
      daily: {
        time,
        weather_code: [2, 3, 61, 0, 1],
        temperature_2m_max: [31, 32, 29, 30, 31],
        temperature_2m_min: [20, 21, 22, 20, 19],
        precipitation_probability_max: [10, 20, 80, 0, 5],
        precipitation_sum: [0, 0, 5, 0, 0],
        sunrise: time.map((t) => t + "T07:05"),
        sunset: time.map((t) => t + "T17:55"),
        uv_index_max: [7, 6, 3, 7, 7],
      },
    });
  }
  return realFetch(url); // anything else (our own server) goes through normally
};

const app = require("../app");
let server;
let base;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, resolve); // port 0 = pick any free port
  });
  base = `http://localhost:${server.address().port}`;
});
test.after(() => server.close());

const post = (path, body) =>
  realFetch(base + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

test("weather: finds a city and returns 5 forecast days", async () => {
  const res = await realFetch(`${base}/api/weather?q=Surat`);
  const data = await res.json();
  assert.strictEqual(res.status, 200);
  assert.strictEqual(data.location.name, "Surat");
  assert.strictEqual(data.forecast.length, 5);
  assert.ok(data.tips.length > 0);
});

test("weather: works with GPS coordinates", async () => {
  const res = await realFetch(`${base}/api/weather?q=21.17,72.83`);
  assert.strictEqual(res.status, 200);
});

test("weather: unknown place gives a friendly 404", async () => {
  const res = await realFetch(`${base}/api/weather?q=Nowhereville123`);
  const data = await res.json();
  assert.strictEqual(res.status, 404);
  assert.match(data.error, /could not find/);
});

test("weather: empty input and bad coordinates give 400", async () => {
  assert.strictEqual((await realFetch(`${base}/api/weather?q=`)).status, 400);
  assert.strictEqual(
    (await realFetch(`${base}/api/weather?q=95,200`)).status,
    400,
  );
});

test("records: full CRUD flow", async () => {
  // CREATE
  let res = await post("/api/records", {
    location: "Surat",
    startDate: "2026-11-01",
    endDate: "2026-11-05",
    note: "Trip",
  });
  assert.strictEqual(res.status, 201);
  const created = await res.json();
  assert.strictEqual(created.days.length, 5);

  // READ
  res = await realFetch(`${base}/api/records`);
  assert.strictEqual((await res.json()).length, 1);
  res = await realFetch(`${base}/api/records/${created.id}`);
  assert.strictEqual((await res.json()).location_name, "Surat");

  // UPDATE (change the dates -> weather is fetched again)
  res = await realFetch(`${base}/api/records/${created.id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      startDate: "2026-11-01",
      endDate: "2026-11-03",
      note: "Shorter",
    }),
  });
  const updated = await res.json();
  assert.strictEqual(updated.days.length, 3);
  assert.strictEqual(updated.note, "Shorter");

  // EXPORT in every format
  for (const format of ["json", "csv", "xml", "md", "pdf"]) {
    res = await realFetch(`${base}/api/export/${format}`);
    assert.strictEqual(res.status, 200, format);
    assert.ok((await res.arrayBuffer()).byteLength > 50, format);
  }
  const csv = await (await realFetch(`${base}/api/export/csv`)).text();
  assert.ok(csv.startsWith("record_id,location"));
  const pdf = Buffer.from(
    await (await realFetch(`${base}/api/export/pdf`)).arrayBuffer(),
  );
  assert.strictEqual(pdf.slice(0, 4).toString(), "%PDF");

  // DELETE
  res = await realFetch(`${base}/api/records/${created.id}`, {
    method: "DELETE",
  });
  assert.strictEqual(res.status, 200);
  res = await realFetch(`${base}/api/records/${created.id}`);
  assert.strictEqual(res.status, 404);
});

test("records: validation rejects bad input", async () => {
  const bad = [
    { location: "Surat", startDate: "2026-11-05", endDate: "2026-11-01" }, // start after end
    { location: "Surat", startDate: "2026-02-30", endDate: "2026-03-02" }, // not a real date
    { location: "Surat", startDate: "2026-01-01", endDate: "2026-06-01" }, // longer than 31 days
    { location: "Surat", startDate: "2026-12-01", endDate: "2027-06-01" }, // too far in the future
    {
      location: "Nowhereville123",
      startDate: "2026-11-01",
      endDate: "2026-11-02",
    }, // place does not exist
    { location: "", startDate: "2026-11-01", endDate: "2026-11-02" }, // no location
  ];
  for (const body of bad) {
    const res = await post("/api/records", body);
    assert.ok(res.status === 400 || res.status === 404, JSON.stringify(body));
  }
});

test("extras: map works and videos fall back without a key", async () => {
  const map = await (
    await realFetch(`${base}/api/extras/map?lat=21.19&lon=72.83&name=Surat`)
  ).json();
  assert.ok(map.embedUrl.includes("21.19"));
  const videos = await (
    await realFetch(`${base}/api/extras/videos?q=Surat`)
  ).json();
  assert.deepStrictEqual(videos.videos, []);
  assert.ok(videos.searchUrl.includes("youtube.com"));
});

test("records: a range that mixes old and upcoming dates is joined without gaps", async () => {
  const { todayString, addDays } = require("../utils/validators");
  const start = addDays(todayString(), -10);
  const end = addDays(todayString(), 3);
  const res = await post("/api/records", {
    location: "Surat",
    startDate: start,
    endDate: end,
  });
  assert.strictEqual(res.status, 201);
  const record = await res.json();
  assert.strictEqual(record.days.length, 14);
  assert.strictEqual(new Set(record.days.map((d) => d.date)).size, 14); // no duplicates
});

test("database: a failed save is rolled back (nothing half-saved)", () => {
  const model = require("../models/recordModel");
  const before = model.getAllRecords().length;
  const place = { name: "Test", country: "X", latitude: 1, longitude: 2 };

  const badDays = [
    {
      date: "2026-01-01",
      tempMax: undefined,
      tempMin: 1,
      precipitation: 0,
      weatherCode: 1,
    },
  ];
  assert.throws(() =>
    model.createRecord(place, "2026-01-01", "2026-01-01", "", badDays),
  );
  assert.strictEqual(model.getAllRecords().length, before);
});

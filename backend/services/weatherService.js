// Talks to the outside weather APIs.
//  - Open-Meteo  (free, no API key): geocoding, current weather, forecast, history, air quality
//  - Nominatim   (OpenStreetMap, free): finds landmarks and turns coordinates into a place name
const { AppError } = require('../utils/errors');
const { describeWeather } = require('../utils/weatherCodes');
const { todayString, addDays } = require('../utils/validators');

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const ARCHIVE_URL = 'https://archive-api.open-meteo.com/v1/archive';
const AIR_QUALITY_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org';

// ---------- small helper: call an API and return JSON ----------
async function fetchJson(url) {
  let response;
  try {
    // Nominatim requires a User-Agent header. We give a timeout so the app never hangs.
    response = await fetch(url, {
      headers: { 'User-Agent': 'PMA-Weather-App/1.0 (learning project)' },
      signal: AbortSignal.timeout(10000),
    });
  } catch (err) {
    // network down, DNS error, timeout...
    throw new AppError('Could not reach the weather service. Please try again in a moment.', 502);
  }
  if (!response.ok) {
    throw new AppError(`Weather service returned an error (${response.status}).`, 502);
  }
  return response.json();
}

// ---------- 1. Turn what the user typed into a real place ----------

// Matches "21.17, 72.83" or "21.17 72.83" or "-33.9,151.2"
const COORDS_REGEX = /^\s*(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)\s*$/;

async function reverseGeocode(lat, lon) {
  try {
    const data = await fetchJson(`${NOMINATIM_URL}/reverse?lat=${lat}&lon=${lon}&format=json`);
    const a = data.address || {};
    const name = a.city || a.town || a.village || a.suburb || a.county || a.state;
    return { name: name || `${lat}, ${lon}`, country: a.country || '' };
  } catch {
    // The name is only "nice to have", so if this fails we just show the numbers
    return { name: `${lat}, ${lon}`, country: '' };
  }
}

// Accepts: city, town, zip/postal code, landmark, or "lat,lon".
// Returns { name, country, latitude, longitude } or throws an AppError.
async function findLocation(input) {
  if (typeof input !== 'string' || input.trim() === '') {
    throw new AppError('Please enter a location.', 400);
  }
  const text = input.trim();
  if (text.length > 100) throw new AppError('Location is too long.', 400);

  // Case A: GPS coordinates
  const match = text.match(COORDS_REGEX);
  if (match) {
    const lat = parseFloat(match[1]);
    const lon = parseFloat(match[2]);
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      throw new AppError('Coordinates are out of range (latitude -90 to 90, longitude -180 to 180).', 400);
    }
    const place = await reverseGeocode(lat, lon);
    return { ...place, latitude: lat, longitude: lon };
  }

  // Case B: Open-Meteo geocoding. It does fuzzy matching, so "Suart" still finds Surat,
  // and it also understands postal codes.
  const geo = await fetchJson(`${GEOCODING_URL}?name=${encodeURIComponent(text)}&count=1&language=en&format=json`);
  if (geo.results && geo.results.length > 0) {
    const r = geo.results[0];
    return { name: r.name, country: r.country || '', latitude: r.latitude, longitude: r.longitude };
  }

  // Case C: not found above, so try Nominatim (good at landmarks like "Eiffel Tower")
  const osm = await fetchJson(`${NOMINATIM_URL}/search?q=${encodeURIComponent(text)}&format=json&limit=1&addressdetails=1`);
  if (Array.isArray(osm) && osm.length > 0) {
    const r = osm[0];
    const parts = (r.display_name || text).split(',');
    return {
      name: parts[0].trim(),
      country: (r.address && r.address.country) || '',
      latitude: parseFloat(r.lat),
      longitude: parseFloat(r.lon),
    };
  }

  throw new AppError(`We could not find "${text}". Check the spelling or try a nearby city.`, 404);
}

// ---------- 2. Current weather + 5 day forecast ----------

function compass(degrees) {
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return names[Math.round(degrees / 45) % 8];
}

function aqiLabel(aqi) {
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Moderate';
  if (aqi <= 150) return 'Unhealthy for sensitive people';
  if (aqi <= 200) return 'Unhealthy';
  if (aqi <= 300) return 'Very unhealthy';
  return 'Hazardous';
}

// Extra feature: simple tips for things a traveller might not think about
function makeTips(current, today, airQuality, units) {
  const tips = [];
  const tempC = units === 'imperial' ? ((current.temp - 32) * 5) / 9 : current.temp;
  if (today.rainChance >= 50) tips.push('Rain is likely today. Carry an umbrella.');
  if (today.uvIndex >= 6) tips.push('UV is high. Use sunscreen and sunglasses.');
  if (tempC >= 35) tips.push('It is very hot. Drink water and avoid the afternoon sun.');
  if (tempC <= 5) tips.push('It is cold. Wear warm layers.');
  if (airQuality && airQuality.aqi > 100) tips.push('Air quality is poor. Limit long outdoor activity.');
  if (current.windSpeed >= (units === 'imperial' ? 25 : 40)) tips.push('It is very windy today.');
  if (tips.length === 0) tips.push('Conditions look comfortable. Enjoy your day!');
  return tips;
}

async function getAirQuality(lat, lon) {
  try {
    const data = await fetchJson(`${AIR_QUALITY_URL}?latitude=${lat}&longitude=${lon}&current=us_aqi,pm2_5`);
    const aqi = data.current && data.current.us_aqi;
    if (aqi === undefined || aqi === null) return null;
    return { aqi, label: aqiLabel(aqi), pm25: data.current.pm2_5 };
  } catch {
    return null; // air quality is a bonus, so never fail the whole request because of it
  }
}

// units: "metric" (°C, km/h) or "imperial" (°F, mph)
async function getWeather(place, units) {
  const imperial = units === 'imperial';
  const url =
    `${FORECAST_URL}?latitude=${place.latitude}&longitude=${place.longitude}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,` +
    `cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,is_day` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,` +
    `precipitation_sum,sunrise,sunset,uv_index_max` +
    `&forecast_days=5&timezone=auto` +
    `&temperature_unit=${imperial ? 'fahrenheit' : 'celsius'}` +
    `&wind_speed_unit=${imperial ? 'mph' : 'kmh'}` +
    `&precipitation_unit=${imperial ? 'inch' : 'mm'}`;

  const [data, airQuality] = await Promise.all([fetchJson(url), getAirQuality(place.latitude, place.longitude)]);

  const c = data.current;
  const d = data.daily;
  const look = describeWeather(c.weather_code, c.is_day);

  const current = {
    temp: c.temperature_2m,
    feelsLike: c.apparent_temperature,
    humidity: c.relative_humidity_2m,
    precipitation: c.precipitation,
    cloudCover: c.cloud_cover,
    pressure: c.pressure_msl,
    windSpeed: c.wind_speed_10m,
    windDirection: compass(c.wind_direction_10m),
    isDay: c.is_day === 1,
    description: look.description,
    icon: look.icon,
  };

  // Build the 5 forecast days from Open-Meteo's "parallel arrays"
  const forecast = d.time.map((date, i) => ({
    date,
    max: d.temperature_2m_max[i],
    min: d.temperature_2m_min[i],
    rainChance: d.precipitation_probability_max[i],
    precipitationSum: d.precipitation_sum[i],
    ...describeWeather(d.weather_code[i]),
  }));

  const today = {
    sunrise: d.sunrise[0].slice(11, 16), // "2026-12-11T06:55" -> "06:55"
    sunset: d.sunset[0].slice(11, 16),
    uvIndex: d.uv_index_max[0],
    rainChance: d.precipitation_probability_max[0] || 0,
  };

  return {
    location: place,
    units: {
      temp: imperial ? '°F' : '°C',
      wind: imperial ? 'mph' : 'km/h',
      rain: imperial ? 'in' : 'mm',
    },
    localTime: c.time.replace('T', ' '), // time AT the searched place, handy for travellers
    timezone: data.timezone,
    current,
    today,
    airQuality,
    forecast,
    tips: makeTips(current, today, airQuality, units),
  };
}

// ---------- 3. Daily temperatures for a date range (used when saving records) ----------

// Calls one Open-Meteo endpoint and converts the result into a list of day objects
async function fetchDaily(baseUrl, lat, lon, startDate, endDate) {
  const url =
    `${baseUrl}?latitude=${lat}&longitude=${lon}&start_date=${startDate}&end_date=${endDate}` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code&timezone=auto`;
  const data = await fetchJson(url);
  const d = data.daily;
  return d.time.map((date, i) => ({
    date,
    tempMax: d.temperature_2m_max[i],
    tempMin: d.temperature_2m_min[i],
    precipitation: d.precipitation_sum[i],
    weatherCode: d.weather_code[i],
  }));
}

// Old dates come from the "archive" API, recent/future dates from the "forecast" API.
// The archive lags a few days behind, so we switch to the forecast API for the last 7 days.
// A range can cover both, so we fetch each part and join them.
async function getDailyRange(lat, lon, startDate, endDate) {
  const archiveLimit = addDays(todayString(), -7);
  let days = [];

  if (startDate <= archiveLimit) {
    const archiveEnd = endDate < archiveLimit ? endDate : archiveLimit;
    days = days.concat(await fetchDaily(ARCHIVE_URL, lat, lon, startDate, archiveEnd));
  }
  if (endDate > archiveLimit) {
    const forecastStart = startDate > archiveLimit ? startDate : addDays(archiveLimit, 1);
    days = days.concat(await fetchDaily(FORECAST_URL, lat, lon, forecastStart, endDate));
  }
  return days;
}

module.exports = { findLocation, getWeather, getDailyRange };

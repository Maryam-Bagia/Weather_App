// Extra API integrations: YouTube videos and Google Maps for a location.
const { AppError } = require('../utils/errors');

// YouTube Data API v3. Needs YOUTUBE_API_KEY in .env.
// If there is no key (or the quota is used up) we return a normal YouTube search link instead.
async function getVideos(query) {
  const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query + ' travel')}`;
  const key = process.env.YOUTUBE_API_KEY;

  if (!key) {
    return { videos: [], searchUrl, message: 'Add a YOUTUBE_API_KEY in backend/.env to show videos here.' };
  }

  try {
    const url =
      'https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=4&safeSearch=strict' +
      `&q=${encodeURIComponent(query + ' travel')}&key=${key}`;
    const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error('YouTube error ' + response.status);
    const data = await response.json();

    const videos = (data.items || []).map((item) => ({
      id: item.id.videoId,
      title: item.snippet.title,
      channel: item.snippet.channelTitle,
      thumbnail: item.snippet.thumbnails.medium.url,
      url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
    }));
    return { videos, searchUrl };
  } catch (err) {
    return { videos: [], searchUrl, message: 'Videos are not available right now.' };
  }
}

// Google Maps. With GOOGLE_MAPS_API_KEY we use the official Embed API,
// without it we use the key-free embed address.
function getMap(lat, lon, name) {
  if (typeof lat !== 'number' || typeof lon !== 'number' || isNaN(lat) || isNaN(lon)) {
    throw new AppError('Valid lat and lon are needed for the map.', 400);
  }
  const key = process.env.GOOGLE_MAPS_API_KEY;
  const place = encodeURIComponent(name || `${lat},${lon}`);
  const embedUrl = key
    ? `https://www.google.com/maps/embed/v1/place?key=${key}&q=${lat},${lon}&zoom=11`
    : `https://www.google.com/maps?q=${lat},${lon}&z=11&output=embed`;
  const linkUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lon}&query_place=${place}`;
  return { embedUrl, linkUrl, latitude: lat, longitude: lon };
}

module.exports = { getVideos, getMap };

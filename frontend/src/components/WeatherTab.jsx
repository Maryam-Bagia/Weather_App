import { useState, useEffect } from 'react';
import { getWeather } from '../api';
import SearchBar from './SearchBar';
import ErrorMessage from './ErrorMessage';
import CurrentWeather from './CurrentWeather';
import Forecast from './Forecast';
import MapView from './MapView';
import Videos from './Videos';

// Screen 1: search for a place and see its current weather + 5-day forecast.
function WeatherTab({ units }) {
  const [weather, setWeather] = useState(null);   // the data from the server
  const [query, setQuery] = useState('');         // the last thing that was searched
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Ask the backend for the weather. Handles loading and error states.
  async function search(text) {
    setLoading(true);
    setError('');
    setQuery(text);
    try {
      const data = await getWeather(text, units);
      setWeather(data);
    } catch (err) {
      setError(err.message); // e.g. "We could not find ..."
    } finally {
      setLoading(false);
    }
  }

  // When the user switches °C/°F, search again with the same text
  useEffect(() => {
    if (query) search(query);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [units]);

  // "Use my location" button: ask the browser for GPS, then search with "lat,lon"
  function useMyLocation() {
    if (!navigator.geolocation) {
      setError('Your browser does not support location. Please type a place instead.');
      return;
    }
    setLoading(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      (position) => search(`${position.coords.latitude},${position.coords.longitude}`),
      (err) => {
        setLoading(false);
        setError(
          err.code === 1
            ? 'Location permission was denied. Allow it in your browser, or type a place instead.'
            : 'We could not detect your location. Please type a place instead.'
        );
      },
      { timeout: 10000 }
    );
  }

  return (
    <div>
      <SearchBar onSearch={search} onUseLocation={useMyLocation} loading={loading} />
      <ErrorMessage message={error} onClose={() => setError('')} />
      {loading && <p className="loading">Loading weather...</p>}

      {!weather && !loading && !error && (
        <p className="empty">
          Search a city, zip code, landmark or coordinates to see the weather, or use your current location.
        </p>
      )}

      {weather && (
        <div className={loading ? 'dimmed' : ''}>
          <CurrentWeather weather={weather} />
          <Forecast days={weather.forecast} units={weather.units} />
          <div className="extras">
            <MapView
              latitude={weather.location.latitude}
              longitude={weather.location.longitude}
              name={weather.location.name}
            />
            <Videos query={weather.location.name} />
          </div>
        </div>
      )}
    </div>
  );
}

export default WeatherTab;

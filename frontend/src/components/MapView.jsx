import { useEffect, useState } from 'react';
import { getMap } from '../api';

// Shows a Google Map of the location. The backend gives us the embed address.
function MapView({ latitude, longitude, name }) {
  const [map, setMap] = useState(null);

  // Runs again whenever the location changes
  useEffect(() => {
    setMap(null);
    getMap(latitude, longitude, name)
      .then(setMap)
      .catch(() => setMap(null)); // the map is a bonus, so we just hide it if it fails
  }, [latitude, longitude, name]);

  if (!map) return null;
  return (
    <section>
      <h3>Map</h3>
      <iframe
        className="map-frame"
        title={`Map of ${name}`}
        src={map.embedUrl}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
      <p>
        <a href={map.linkUrl} target="_blank" rel="noreferrer">
          Open in Google Maps
        </a>
      </p>
    </section>
  );
}

export default MapView;

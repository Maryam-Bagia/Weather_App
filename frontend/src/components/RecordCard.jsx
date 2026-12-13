import { useState } from 'react';
import { formatDay, round } from '../utils';
import { exportUrl } from '../api';
import MapView from './MapView';
import Videos from './Videos';

// Average of a list of numbers, ignoring missing values
function average(values) {
  const real = values.filter((v) => v !== null && v !== undefined);
  if (real.length === 0) return null;
  return real.reduce((sum, v) => sum + v, 0) / real.length;
}

// One saved record: summary, daily table, extras, and the Edit / Delete / Export buttons.
function RecordCard({ record, onEdit, onDelete }) {
  const [showDays, setShowDays] = useState(false);
  const [showExtras, setShowExtras] = useState(false);

  const avgMax = average(record.days.map((d) => d.temp_max));
  const avgMin = average(record.days.map((d) => d.temp_min));

  return (
    <article className="record-card">
      <header>
        <div>
          <h3>
            {record.location_name}
            {record.country ? `, ${record.country}` : ''}
          </h3>
          <p className="muted">
            {record.start_date} to {record.end_date} ({record.days.length} days)
          </p>
          {record.note && <p>{record.note}</p>}
          <p>
            Average high <strong>{round(avgMax)}°C</strong>, average low <strong>{round(avgMin)}°C</strong>
          </p>
        </div>
        <div className="card-actions">
          <button className="btn" onClick={() => onEdit(record)}>
            Edit
          </button>
          <button className="btn danger" onClick={() => onDelete(record)}>
            Delete
          </button>
        </div>
      </header>

      <div className="card-links">
        <button className="link-button" onClick={() => setShowDays(!showDays)}>
          {showDays ? 'Hide daily temperatures' : 'Show daily temperatures'}
        </button>
        <button className="link-button" onClick={() => setShowExtras(!showExtras)}>
          {showExtras ? 'Hide map and videos' : 'Show map and videos'}
        </button>
        <span className="muted">Export this record:</span>
        {['json', 'csv', 'xml', 'md', 'pdf'].map((format) => (
          <a key={format} href={exportUrl(format, record.id)}>
            {format.toUpperCase()}
          </a>
        ))}
      </div>

      {showDays && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Weather</th>
                <th>High</th>
                <th>Low</th>
                <th>Rain (mm)</th>
              </tr>
            </thead>
            <tbody>
              {record.days.map((day) => (
                <tr key={day.date}>
                  <td>{formatDay(day.date)}</td>
                  <td>
                    {day.icon} {day.description}
                  </td>
                  <td>{round(day.temp_max)}°C</td>
                  <td>{round(day.temp_min)}°C</td>
                  <td>{day.precipitation ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showExtras && (
        <div className="extras">
          <MapView latitude={record.latitude} longitude={record.longitude} name={record.location_name} />
          <Videos query={record.location_name} />
        </div>
      )}
    </article>
  );
}

export default RecordCard;

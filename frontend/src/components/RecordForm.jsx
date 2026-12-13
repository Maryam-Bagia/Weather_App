import { useState } from 'react';
import { dateString } from '../utils';

// Form used for both CREATE (initial = null) and UPDATE (initial = a saved record).
function RecordForm({ initial, onSubmit, onCancel }) {
  const [location, setLocation] = useState(initial ? initial.location_name : '');
  const [startDate, setStartDate] = useState(initial ? initial.start_date : '');
  const [endDate, setEndDate] = useState(initial ? initial.end_date : '');
  const [note, setNote] = useState(initial && initial.note ? initial.note : '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    // Quick checks here for fast feedback. The server checks everything again.
    if (location.trim() === '') return setError('Please enter a location.');
    if (!startDate || !endDate) return setError('Please choose a start and an end date.');
    if (startDate > endDate) return setError('Start date must be on or before the end date.');

    setSaving(true);
    try {
      await onSubmit({ location: location.trim(), startDate, endDate, note: note.trim() });
      if (!initial) {
        // after a successful CREATE, clear the form for the next one
        setLocation('');
        setStartDate('');
        setEndDate('');
        setNote('');
      }
    } catch (err) {
      setError(err.message); // e.g. "Date range is too long. Maximum is 31 days."
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="record-form" onSubmit={handleSubmit}>
      <h3>{initial ? `Edit record #${initial.id}` : 'Save weather for a trip'}</h3>

      <label>
        Location
        <input
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="City, zip code, landmark or lat,lon"
          maxLength={100}
        />
      </label>

      <div className="form-row">
        <label>
          Start date
          <input
            type="date"
            value={startDate}
            min="1940-01-01"
            max={dateString(14)}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </label>
        <label>
          End date
          <input
            type="date"
            value={endDate}
            min={startDate || '1940-01-01'}
            max={dateString(14)}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </label>
      </div>

      <label>
        Note (optional)
        <input type="text" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} />
      </label>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <div className="form-actions">
        <button type="submit" className="btn primary" disabled={saving}>
          {saving ? 'Saving...' : initial ? 'Save changes' : 'Save record'}
        </button>
        {initial && (
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
      <p className="muted small">Up to 31 days, and no more than 14 days into the future. Temperatures are saved in °C.</p>
    </form>
  );
}

export default RecordForm;

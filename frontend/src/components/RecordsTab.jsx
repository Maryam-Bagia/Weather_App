import { useState, useEffect } from 'react';
import { listRecords, createRecord, updateRecord, deleteRecord, exportUrl } from '../api';
import RecordForm from './RecordForm';
import RecordCard from './RecordCard';
import ErrorMessage from './ErrorMessage';

// Screen 2: Create, Read, Update and Delete saved weather records + export.
function RecordsTab() {
  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null); // the record being edited, or null
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // READ: load the list from the server
  async function loadRecords() {
    try {
      setRecords(await listRecords(search));
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Load when the screen opens and again whenever the search text changes
  useEffect(() => {
    loadRecords();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  // CREATE or UPDATE. If this throws, the form shows the error message.
  async function handleSave(data) {
    if (editing) {
      await updateRecord(editing.id, data);
      setMessage('Record updated.');
      setEditing(null);
    } else {
      await createRecord(data);
      setMessage('Record saved.');
    }
    await loadRecords();
  }

  // DELETE (asks first)
  async function handleDelete(record) {
    if (!window.confirm(`Delete the record for ${record.location_name}?`)) return;
    try {
      await deleteRecord(record.id);
      setMessage('Record deleted.');
      if (editing && editing.id === record.id) setEditing(null);
      await loadRecords();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="records-layout">
      <div>
        {/* The key makes React build a fresh form when we switch to a different record */}
        <RecordForm
          key={editing ? editing.id : 'new'}
          initial={editing}
          onSubmit={handleSave}
          onCancel={() => setEditing(null)}
        />
      </div>

      <div>
        <div className="list-toolbar">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search saved locations"
            aria-label="Search saved records"
          />
          <div className="export-links">
            <span className="muted">Export all:</span>
            {['json', 'csv', 'xml', 'md', 'pdf'].map((format) => (
              <a key={format} className="btn small-btn" href={exportUrl(format)}>
                {format.toUpperCase()}
              </a>
            ))}
          </div>
        </div>

        {message && (
          <p className="success-box" role="status">
            {message}{' '}
            <button className="link-button" onClick={() => setMessage('')}>
              Dismiss
            </button>
          </p>
        )}
        <ErrorMessage message={error} onClose={() => setError('')} />

        {loading && <p className="loading">Loading records...</p>}
        {!loading && records.length === 0 && (
          <p className="empty">
            {search ? 'No saved records match your search.' : 'No records yet. Save your first one using the form.'}
          </p>
        )}
        {records.map((record) => (
          <RecordCard key={record.id} record={record} onEdit={setEditing} onDelete={handleDelete} />
        ))}
      </div>
    </div>
  );
}

export default RecordsTab;

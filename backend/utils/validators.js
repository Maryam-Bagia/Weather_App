// Validation helpers for dates and notes.
// Dates are always strings in the format YYYY-MM-DD (same as <input type="date">).

const MAX_DAYS = 31;                // longest date range we accept
const MIN_DATE = '1940-01-01';      // oldest data the free archive API has
const MAX_DAYS_AHEAD = 14;          // forecast API only looks ~16 days ahead

// Today's date as YYYY-MM-DD (UTC)
function todayString() {
  return new Date().toISOString().slice(0, 10);
}

// Add (or subtract) days from a YYYY-MM-DD string
function addDays(dateString, days) {
  const d = new Date(dateString + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// Is this a real calendar date? ("2024-02-30" is NOT real)
function isRealDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + 'T00:00:00Z');
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

// Returns an error message (string) if the range is bad, or null if it is fine.
function validateDateRange(startDate, endDate) {
  if (!isRealDate(startDate)) return 'Start date is not a valid date (use YYYY-MM-DD).';
  if (!isRealDate(endDate)) return 'End date is not a valid date (use YYYY-MM-DD).';
  if (startDate > endDate) return 'Start date must be on or before the end date.';
  if (startDate < MIN_DATE) return `Start date cannot be before ${MIN_DATE}.`;

  const lastAllowed = addDays(todayString(), MAX_DAYS_AHEAD);
  if (endDate > lastAllowed) {
    return `End date cannot be more than ${MAX_DAYS_AHEAD} days in the future (latest: ${lastAllowed}).`;
  }

  // +1 because both the first and last day are counted
  const totalDays = (new Date(endDate) - new Date(startDate)) / 86400000 + 1;
  if (totalDays > MAX_DAYS) return `Date range is too long. Maximum is ${MAX_DAYS} days.`;

  return null; // no problem found
}

// Notes are optional free text, keep them short
function validateNote(note) {
  if (note === undefined || note === null) return null;
  if (typeof note !== 'string') return 'Note must be text.';
  if (note.length > 200) return 'Note must be 200 characters or fewer.';
  return null;
}

module.exports = { todayString, addDays, isRealDate, validateDateRange, validateNote };

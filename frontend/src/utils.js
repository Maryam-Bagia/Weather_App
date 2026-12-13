export function formatDay(dateString) {
  // The "T00:00:00" stops the browser from shifting the date because of time zones
  const date = new Date(dateString + "T00:00:00");
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

// Show "-" when a value is missing, otherwise round it to a whole number
export function round(value) {
  return value === null || value === undefined ? "-" : Math.round(value);
}

// Today's date as YYYY-MM-DD, plus an optional offset in days (used for date input limits)
export function dateString(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

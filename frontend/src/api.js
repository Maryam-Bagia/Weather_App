async function request(url, options) {
  let response;
  try {
    response = await fetch(url, options);
  } catch {
    // fetch only fails like this when the server cannot be reached at all
    throw new Error(
      "Cannot reach the server. Make sure the backend is running.",
    );
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      (data && data.error) || "Something went wrong. Please try again.",
    );
  }
  return data;
}

const jsonOptions = (method, body) => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

// ----- weather -----
export const getWeather = (query, units) =>
  request(`/api/weather?q=${encodeURIComponent(query)}&units=${units}`);

// ----- extras -----
export const getVideos = (query) =>
  request(`/api/extras/videos?q=${encodeURIComponent(query)}`);
export const getMap = (lat, lon, name) =>
  request(
    `/api/extras/map?lat=${lat}&lon=${lon}&name=${encodeURIComponent(name)}`,
  );

// ----- saved records (CRUD) -----
export const listRecords = (search = "") =>
  request(`/api/records?search=${encodeURIComponent(search)}`);
export const createRecord = (data) =>
  request("/api/records", jsonOptions("POST", data));
export const updateRecord = (id, data) =>
  request(`/api/records/${id}`, jsonOptions("PUT", data));
export const deleteRecord = (id) =>
  request(`/api/records/${id}`, { method: "DELETE" });

// ----- export: this is just a download link, the browser does the rest -----
export const exportUrl = (format, id) =>
  `/api/export/${format}${id ? `?id=${id}` : ""}`;

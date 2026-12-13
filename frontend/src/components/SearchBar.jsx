import { useState } from 'react';

// Text box + Search button + "Use my location" button.
// It does not fetch anything itself. It tells the parent what the user wants
// through the onSearch and onUseLocation props.
function SearchBar({ onSearch, onUseLocation, loading }) {
  const [text, setText] = useState('');

  function handleSubmit(event) {
    event.preventDefault(); // stop the browser from reloading the page
    if (text.trim() === '') return;
    onSearch(text.trim());
  }

  return (
    <form className="search-bar" onSubmit={handleSubmit}>
      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="City, zip code, landmark or lat,lon"
        aria-label="Location"
        maxLength={100}
      />
      <button type="submit" className="btn primary" disabled={loading}>
        Search
      </button>
      <button type="button" className="btn" onClick={onUseLocation} disabled={loading}>
        Use my location
      </button>
    </form>
  );
}

export default SearchBar;

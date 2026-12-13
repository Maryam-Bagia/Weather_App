import { useEffect, useState } from "react";
import { getVideos } from "../api";

// Shows YouTube videos about the location.
function Videos({ query }) {
  const [result, setResult] = useState(null);

  useEffect(() => {
    setResult(null);
    getVideos(query)
      .then(setResult)
      .catch(() => setResult(null));
  }, [query]);

  if (!result) return null;
  return (
    <section>
      <h3>Videos about {query}</h3>
      {result.videos.length > 0 ? (
        <div className="video-grid">
          {result.videos.map((video) => (
            <a
              key={video.id}
              className="video-card"
              href={video.url}
              target="_blank"
              rel="noreferrer"
            >
              <img src={video.thumbnail} alt="" loading="lazy" />
              <span>{video.title}</span>
              <small className="muted">{video.channel}</small>
            </a>
          ))}
        </div>
      ) : (
        <p className="muted">
          {result.message}{" "}
          <a href={result.searchUrl} target="_blank" rel="noreferrer">
            Search YouTube instead
          </a>
        </p>
      )}
    </section>
  );
}

export default Videos;

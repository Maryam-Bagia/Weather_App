// The big panel with today's weather and the useful extras.
function CurrentWeather({ weather }) {
  const { location, current, units, today, airQuality, localTime, tips } = weather;
  const t = units.temp;

  return (
    <section className="current">
      <div className="current-main">
        <div>
          <h2>
            {location.name}
            {location.country ? `, ${location.country}` : ''}
          </h2>
          <p className="muted-light">Local time {localTime.slice(11)} ({weather.timezone})</p>
          <p className="big-temp">
            {Math.round(current.temp)}
            {t}
          </p>
          <p className="condition">{current.description}</p>
          <p className="muted-light">
            Feels like {Math.round(current.feelsLike)}
            {t}
          </p>
        </div>
        <div className="big-icon" aria-hidden="true">
          {current.icon}
        </div>
      </div>

      <dl className="stats">
        <div>
          <dt>Humidity</dt>
          <dd>{current.humidity}%</dd>
        </div>
        <div>
          <dt>Wind</dt>
          <dd>
            {Math.round(current.windSpeed)} {units.wind} {current.windDirection}
          </dd>
        </div>
        <div>
          <dt>Pressure</dt>
          <dd>{Math.round(current.pressure)} hPa</dd>
        </div>
        <div>
          <dt>Cloud cover</dt>
          <dd>{current.cloudCover}%</dd>
        </div>
        <div>
          <dt>Chance of rain today</dt>
          <dd>{today.rainChance}%</dd>
        </div>
        <div>
          <dt>UV index (max)</dt>
          <dd>{today.uvIndex}</dd>
        </div>
        <div>
          <dt>Sunrise / Sunset</dt>
          <dd>
            {today.sunrise} / {today.sunset}
          </dd>
        </div>
        <div>
          <dt>Air quality</dt>
          <dd>{airQuality ? `${airQuality.aqi} (${airQuality.label})` : 'Not available'}</dd>
        </div>
      </dl>

      <ul className="tips">
        {tips.map((tip) => (
          <li key={tip}>{tip}</li>
        ))}
      </ul>
    </section>
  );
}

export default CurrentWeather;

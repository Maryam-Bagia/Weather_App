import { formatDay } from '../utils';

// The 5-day forecast, shown as a row of cards (they wrap on small screens).
function Forecast({ days, units }) {
  return (
    <section>
      <h3>5-day forecast</h3>
      <div className="forecast-grid">
        {days.map((day) => (
          <div className="forecast-card" key={day.date}>
            <p className="forecast-day">{formatDay(day.date)}</p>
            <p className="forecast-icon" aria-hidden="true">
              {day.icon}
            </p>
            <p>{day.description}</p>
            <p className="forecast-temps">
              <strong>
                {Math.round(day.max)}
                {units.temp}
              </strong>{' '}
              <span className="muted">
                {Math.round(day.min)}
                {units.temp}
              </span>
            </p>
            <p className="muted">Rain {day.rainChance ?? 0}%</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export default Forecast;

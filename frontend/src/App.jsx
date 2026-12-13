import { useState } from "react";
import WeatherTab from "./components/WeatherTab";
import RecordsTab from "./components/RecordsTab";
import AboutPM from "./components/AboutPM";
import { MY_NAME } from "./config";

function App() {
  const [tab, setTab] = useState("weather"); // 'weather' or 'records'
  const [units, setUnits] = useState("metric"); // 'metric' (°C) or 'imperial' (°F)

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1>Weather App</h1>
          <p className="muted">by {MY_NAME}</p>
        </div>

        {/* Switch between Celsius and Fahrenheit */}
        <div
          className="unit-toggle"
          role="group"
          aria-label="Temperature units"
        >
          <button
            className={units === "metric" ? "active" : ""}
            onClick={() => setUnits("metric")}
          >
            °C
          </button>
          <button
            className={units === "imperial" ? "active" : ""}
            onClick={() => setUnits("imperial")}
          >
            °F
          </button>
        </div>
      </header>

      <nav className="tabs" aria-label="Main">
        <button
          className={tab === "weather" ? "active" : ""}
          onClick={() => setTab("weather")}
        >
          Weather
        </button>
        <button
          className={tab === "records" ? "active" : ""}
          onClick={() => setTab("records")}
        >
          Saved records
        </button>
      </nav>

      <main>
        {/* Both screens stay mounted so switching tabs does not lose your search */}
        <div hidden={tab !== "weather"}>
          <WeatherTab units={units} />
        </div>
        <div hidden={tab !== "records"}>
          <RecordsTab />
        </div>
      </main>

      <AboutPM />
    </div>
  );
}

export default App;

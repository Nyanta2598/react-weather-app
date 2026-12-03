import {
  BookmarkPlus,
  Check,
  Droplets,
  Navigation,
  RefreshCw,
  Sun,
  Thermometer,
  Wind,
} from 'lucide-react';
import {
  formatCoords,
  formatIsoClock,
  formatValue,
  getCondition,
  getDaylightMetrics,
  getHumidityComfort,
  getUvBand,
  getWindCardinal,
} from '../lib/weather';
import { DailyForecast } from './DailyForecast';
import { HourlyTrajectory } from './HourlyTrajectory';
import { SegmentedControl } from './SegmentedControl';
import { WeatherGlyph } from './WeatherGlyph';

export function WeatherObservatory({
  selected,
  isSaved,
  onSavePlace,
  weather,
  weatherError,
  loading,
  onReload,
  unit,
  onUnitChange,
  atmosphereEnabled,
  onToggleAtmosphere,
  registerCard,
  className = '',
}) {
  if (!selected) {
    return (
      <section
        className={`weather-panel ${className}`.trim()}
        aria-label="Weather observatory"
      >
        <div ref={registerCard} className="glass-surface lamp-card empty-observatory">
          <span className="lamp" aria-hidden="true" />
          <p className="empty-kicker">No active station</p>
          <h2>Select a place or click the map</h2>
          <p className="empty-desc">
            Search any city worldwide, tap your GPS location, or click directly on the vector map
            to inspect live atmospheric conditions.
          </p>
        </div>
      </section>
    );
  }

  const current = weather?.current;
  const isDay = current ? current.is_day === 1 : true;
  const condition = current ? getCondition(current.weather_code, isDay) : null;
  const unitSymbol = unit === 'fahrenheit' ? '°F' : '°C';
  const windUnit = unit === 'fahrenheit' ? 'mph' : 'km/h';

  const todayHi = weather?.daily?.temperature_2m_max?.[0];
  const todayLo = weather?.daily?.temperature_2m_min?.[0];
  const localClock = current?.time ? formatIsoClock(current.time) : null;
  const cardinal = getWindCardinal(current?.wind_direction_10m);
  const uvInfo = getUvBand(current?.uv_index);
  const humidityComfort = getHumidityComfort(current?.relative_humidity_2m);
  const daylight = getDaylightMetrics(
    current?.time,
    weather?.daily?.sunrise?.[0],
    weather?.daily?.sunset?.[0]
  );

  const apparentDelta =
    current && Number.isFinite(current.apparent_temperature) && Number.isFinite(current.temperature_2m)
      ? Math.round(current.apparent_temperature - current.temperature_2m)
      : null;

  const deltaCopy =
    apparentDelta === null
      ? '—'
      : apparentDelta === 0
        ? 'Matches air temp'
        : `${apparentDelta > 0 ? '+' : ''}${apparentDelta}° vs air temp`;

  return (
    <section
      className={`weather-panel ${className}`.trim()}
      aria-label="Weather forecast"
    >
      <div className="weather-toolbar">
        <div className="toolbar-meta">
          <span className="timezone-label">
            {localClock ? `${localClock} · ` : ''}
            {weather?.timezone_abbreviation || selected.country || 'Local time'}
          </span>
        </div>

        <div className="toolbar-controls">
          <SegmentedControl
            size="sm"
            ariaLabel="Atmospheric layer"
            value={atmosphereEnabled ? 'live' : 'calm'}
            onChange={(val) => onToggleAtmosphere(val === 'live')}
            options={[
              { value: 'live', label: 'Live', title: 'Animated weather atmosphere' },
              { value: 'calm', label: 'Calm', title: 'Static atmosphere layer' },
            ]}
          />
          <SegmentedControl
            size="sm"
            ariaLabel="Temperature units"
            value={unit}
            onChange={onUnitChange}
            options={[
              { value: 'celsius', label: '°C' },
              { value: 'fahrenheit', label: '°F' },
            ]}
          />
          <button
            type="button"
            className={`icon-btn refresh-btn ${loading ? 'is-spinning' : ''}`}
            onClick={onReload}
            aria-label="Refresh forecast"
            title="Refresh forecast"
          >
            <RefreshCw size={15} strokeWidth={1.9} />
          </button>
        </div>
      </div>

      <article ref={registerCard} className="glass-surface lamp-card weather-hero">
        <span className="lamp" aria-hidden="true" />

        <div className="hero-top-meta">
          <div className="hero-place-block">
            <h1 className="hero-place-name">{selected.name}</h1>
            <p className="hero-place-sub">
              {selected.region || formatCoords(selected.lat, selected.lon)}
            </p>
          </div>

          {!isSaved ? (
            <button
              type="button"
              className="save-station-btn"
              onClick={() => onSavePlace(selected)}
            >
              <BookmarkPlus size={14} strokeWidth={2} />
              <span>Save station</span>
            </button>
          ) : (
            <span className="saved-indicator" title="Saved in station list">
              <Check size={12} strokeWidth={2.2} />
              <span>Saved</span>
            </span>
          )}
        </div>

        <div className="hero-readout">
          <div className="hero-temp-col">
            <div className="hero-temp-row">
              {current ? (
                <span className="hero-temp-value">
                  {formatValue(current.temperature_2m)}
                  <span className="hero-temp-unit">{unitSymbol}</span>
                </span>
              ) : (
                <span className="hero-temp-value is-muted">
                  {loading ? '…' : '—'}
                </span>
              )}
            </div>

            <div className="hero-condition-row">
              <span className="condition-text">
                {condition ? condition.description : loading ? 'Fetching local conditions…' : 'No reading'}
              </span>
              {Number.isFinite(todayHi) && Number.isFinite(todayLo) && (
                <span className="hero-hilo">
                  H {formatValue(todayHi)}° · L {formatValue(todayLo)}°
                </span>
              )}
            </div>
          </div>

          <div className="hero-glyph-wrap">
            <WeatherGlyph
              kind={condition?.kind || 'partly-cloudy-day'}
              size={76}
              label={condition?.description || 'Weather icon'}
            />
          </div>
        </div>

        {weatherError && (
          <div className="weather-error-banner" role="alert">
            <span>{weatherError}</span>
            <button type="button" className="retry-link" onClick={onReload}>
              Retry
            </button>
          </div>
        )}
      </article>

      <div className="weather-stats">
        <article ref={registerCard} className="glass-surface lamp-card stat-card">
          <span className="lamp" aria-hidden="true" />
          <div className="stat-head">
            <Thermometer size={14} strokeWidth={1.9} aria-hidden="true" />
            <span>Feels like</span>
          </div>
          <div className="stat-val">
            {current ? `${formatValue(current.apparent_temperature)}${unitSymbol}` : '—'}
          </div>
          <div className="stat-sub">{deltaCopy}</div>
        </article>

        <article ref={registerCard} className="glass-surface lamp-card stat-card">
          <span className="lamp" aria-hidden="true" />
          <div className="stat-head">
            <Wind size={14} strokeWidth={1.9} aria-hidden="true" />
            <span>Wind</span>
          </div>
          <div className="stat-val stat-wind-row">
            <span>{current ? `${formatValue(current.wind_speed_10m)} ${windUnit}` : '—'}</span>
            {current && Number.isFinite(current.wind_direction_10m) && (
              <span className="wind-compass" title={`Direction ${Math.round(current.wind_direction_10m)}°`}>
                <Navigation
                  size={12}
                  strokeWidth={2.1}
                  style={{ transform: `rotate(${current.wind_direction_10m}deg)` }}
                  aria-hidden="true"
                />
                <span>{cardinal}</span>
              </span>
            )}
          </div>
          <div className="stat-sub">
            {current && Number.isFinite(current.wind_gusts_10m)
              ? `Gusts ${formatValue(current.wind_gusts_10m)} ${windUnit}`
              : 'Steady airflow'}
          </div>
        </article>

        <article ref={registerCard} className="glass-surface lamp-card stat-card">
          <span className="lamp" aria-hidden="true" />
          <div className="stat-head">
            <Droplets size={14} strokeWidth={1.9} aria-hidden="true" />
            <span>Humidity</span>
          </div>
          <div className="stat-val">
            {current ? `${formatValue(current.relative_humidity_2m)}%` : '—'}
          </div>
          <div className="stat-sub">
            {humidityComfort}
            {current && Number.isFinite(current.precipitation)
              ? ` · ${formatValue(current.precipitation, 1)} mm`
              : ''}
          </div>
        </article>

        <article ref={registerCard} className="glass-surface lamp-card stat-card">
          <span className="lamp" aria-hidden="true" />
          <div className="stat-head">
            <Sun size={14} strokeWidth={1.9} aria-hidden="true" />
            <span>UV & Daylight</span>
          </div>
          <div className="stat-val">
            {current ? `${formatValue(current.uv_index, 1)} ` : '—'}
            {current && <span className="stat-tag">{uvInfo.label}</span>}
          </div>
          <div className="stat-sub">
            {daylight
              ? `${daylight.sunriseLabel} – ${daylight.sunsetLabel}`
              : formatCoords(selected.lat, selected.lon)}
          </div>
        </article>
      </div>

      <HourlyTrajectory
        hourly={weather?.hourly}
        currentIso={current?.time}
        cardRef={registerCard}
      />

      <DailyForecast
        daily={weather?.daily}
        currentTemp={current?.temperature_2m}
        cardRef={registerCard}
      />
    </section>
  );
}

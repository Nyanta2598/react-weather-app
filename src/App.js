import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { maplibreGL } from '@maplibre/maplibre-gl-leaflet';
import { setWorkerUrl } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).toString());

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const STORAGE_KEY = 'wx:savedPlaces';
const WORLD_CENTER = [20, 0];
const DEFAULT_PLACES = [
  { name: 'Manila', region: 'Philippines', country: 'Philippines', lat: 14.5995, lon: 120.9842 },
];

const samePlace = (a, b) =>
  a && b && Math.abs(a.lat - b.lat) < 0.0005 && Math.abs(a.lon - b.lon) < 0.0005;

function FlyTo({ place }) {
  const map = useMap();
  useEffect(() => {
    if (place) map.flyTo([place.lat, place.lon], 10, { duration: 1.2 });
  }, [place, map]);
  return null;
}

function OpenFreeMapLayer() {
  const map = useMap();
  useEffect(() => {
    const layer = maplibreGL({ style: 'https://tiles.openfreemap.org/styles/dark' }).addTo(map);
    return () => map.removeLayer(layer);
  }, [map]);
  return null;
}

function getCondition(code, isDay) {
  const descriptions = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Fog',
    48: 'Rime fog',
    51: 'Light drizzle',
    53: 'Drizzle',
    55: 'Heavy drizzle',
    56: 'Freezing drizzle',
    57: 'Heavy freezing drizzle',
    61: 'Light rain',
    63: 'Rain',
    65: 'Heavy rain',
    66: 'Freezing rain',
    67: 'Heavy freezing rain',
    71: 'Light snow',
    73: 'Snow',
    75: 'Heavy snow',
    77: 'Snow grains',
    80: 'Rain showers',
    81: 'Heavy rain showers',
    82: 'Violent rain showers',
    85: 'Snow showers',
    86: 'Heavy snow showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with hail',
    97: 'Heavy thunderstorm',
    99: 'Thunderstorm with heavy hail',
  };
  let icon = '🌡️';
  if (code === 0) icon = isDay ? '☀️' : '🌙';
  else if (code === 1) icon = isDay ? '🌤️' : '🌙';
  else if (code === 2) icon = '⛅';
  else if (code === 3) icon = '☁️';
  else if (code === 45 || code === 48) icon = '🌫️';
  else if (code >= 51 && code <= 57) icon = '🌦️';
  else if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) icon = '🌧️';
  else if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) icon = '🌨️';
  else if (code >= 95) icon = '⛈️';
  return { icon, description: descriptions[code] || 'Weather conditions' };
}

function formatValue(value, digits = 0) {
  return Number.isFinite(value) ? value.toFixed(digits) : '—';
}

function formatForecastDay(date, index) {
  if (index === 0) return 'Today';
  return new Date(date + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short' });
}

const Icon = {
  Menu: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="4" y1="7" x2="20" y2="7" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="17" x2="20" y2="17" />
    </svg>
  ),
  Search: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="11" cy="11" r="7" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  ),
  Locate: () => (
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="7" /><circle cx="12" cy="12" r="2" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
    </svg>
  ),
  Trash: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6M14 11v6" /><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  ),
  Therm: () => (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z" />
    </svg>
  ),
  Drop: () => (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2.5s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" />
    </svg>
  ),
  Wind: () => (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9.59 4.59A2 2 0 1 1 11 8H2" /><path d="M12.59 19.41A2 2 0 1 0 14 16H2" /><path d="M17.73 7.73A2.5 2.5 0 1 1 19.5 12H2" />
    </svg>
  ),
  Sun: () => (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  ),
};

function App() {
  const [savedPlaces, setSavedPlaces] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter((place) => Number.isFinite(place.lat) && Number.isFinite(place.lon));
        }
      }
    } catch (_) {}
    return DEFAULT_PLACES;
  });
  const [selected, setSelected] = useState(() => savedPlaces[0] ?? null);
  const [weather, setWeather] = useState(null);
  const [weatherError, setWeatherError] = useState('');
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchError, setSearchError] = useState('');
  const [locationError, setLocationError] = useState('');
  const [loadingWeather, setLoadingWeather] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [unit, setUnit] = useState('celsius');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const searchRequest = useRef(0);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedPlaces));
    } catch (_) {}
  }, [savedPlaces]);

  useEffect(() => {
    if (!selected) {
      setWeather(null);
      setWeatherError('');
      setLoadingWeather(false);
      return undefined;
    }

    const controller = new AbortController();
    const params = new URLSearchParams({
      latitude: String(selected.lat),
      longitude: String(selected.lon),
      current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,uv_index',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max',
      forecast_days: '7',
      timezone: 'auto',
      temperature_unit: unit === 'fahrenheit' ? 'fahrenheit' : 'celsius',
      wind_speed_unit: unit === 'fahrenheit' ? 'mph' : 'kmh',
    });

    setWeather(null);
    setWeatherError('');
    setLoadingWeather(true);
    fetch('https://api.open-meteo.com/v1/forecast?' + params.toString(), { signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.reason || 'Weather request failed');
        setWeather(data);
      })
      .catch((error) => {
        if (error.name === 'AbortError') return;
        setWeatherError('Weather is unavailable right now. Please try again shortly.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingWeather(false);
      });

    return () => controller.abort();
  }, [selected, unit]);

  const addAndSelect = (place) => {
    setSavedPlaces((previous) =>
      previous.some((saved) => samePlace(saved, place)) ? previous : [...previous, place]
    );
    setSelected(place);
  };

  const removePlace = (place) => {
    setSavedPlaces((previous) => previous.filter((saved) => !samePlace(saved, place)));
    setSelected((current) => (samePlace(current, place) ? null : current));
  };

  const handleSearch = async (event) => {
    event.preventDefault();
    const searchTerm = query.trim();
    setSearchError('');
    setLocationError('');
    setSearchResults([]);
    if (searchTerm.length < 2) {
      setSearchError('Enter at least two characters to search.');
      return;
    }

    const requestId = ++searchRequest.current;
    setSearchLoading(true);
    try {
      const params = new URLSearchParams({ name: searchTerm, count: '8', language: 'en', format: 'json' });
      const response = await fetch('https://geocoding-api.open-meteo.com/v1/search?' + params.toString());
      const data = await response.json();
      if (!response.ok) throw new Error(data.reason || 'Location search failed');
      if (requestId !== searchRequest.current) return;
      const results = Array.isArray(data.results) ? data.results : [];
      setSearchResults(results);
      if (!results.length) setSearchError('No places found. Try adding a country, like “Paris, France”.');
    } catch (_) {
      if (requestId === searchRequest.current) setSearchError('Location search failed. Please try again.');
    } finally {
      if (requestId === searchRequest.current) setSearchLoading(false);
    }
  };

  const chooseSearchResult = (result) => {
    addAndSelect({
      name: result.name,
      region: [result.admin1, result.country].filter(Boolean).join(', '),
      country: result.country || '',
      lat: result.latitude,
      lon: result.longitude,
    });
    setQuery('');
    setSearchResults([]);
    setSearchError('');
  };

  const locateMe = () => {
    setLocationError('');
    setSearchError('');
    if (!navigator.geolocation) {
      setLocationError('Location is not available in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        addAndSelect({
          name: 'My location',
          region: 'Current position',
          lat: coords.latitude,
          lon: coords.longitude,
        });
      },
      () => setLocationError('Could not get your location. Check browser location permissions.'),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  };

  const current = weather?.current;
  const condition = current ? getCondition(current.weather_code, current.is_day === 1) : null;
  const temperatureUnit = unit === 'fahrenheit' ? '°F' : '°C';
  const windUnit = unit === 'fahrenheit' ? 'mph' : 'km/h';

  return (
    <div className="app">
      <aside className={'sidebar ' + (sidebarOpen ? '' : 'hidden')}>
        <div className="sidebar-header">
          <button
            className="icon-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Hide sidebar"
            title="Hide sidebar"
          >
            <Icon.Menu />
          </button>
          <button
            className="icon-btn locate-btn"
            onClick={locateMe}
            aria-label="Use my location"
            title="Use my location"
          >
            <Icon.Locate />
          </button>
        </div>

        <form className="search-form" onSubmit={handleSearch}>
          <input
            className="search-input"
            value={query}
            onChange={(event) => {
              searchRequest.current += 1;
              setSearchLoading(false);
              setQuery(event.target.value);
              setSearchResults([]);
              setSearchError('');
            }}
            placeholder="City, region, or country"
            aria-label="Search anywhere in the world"
          />
          <button type="submit" className="icon-btn search-submit" aria-label="Search locations" disabled={searchLoading}>
            {searchLoading ? <span className="search-spinner" /> : <Icon.Search />}
          </button>
        </form>
        {searchError && <p className="search-error" role="status">{searchError}</p>}
        {locationError && <p className="search-error" role="status">{locationError}</p>}
        {searchResults.length > 0 && (
          <ul className="search-results" aria-label="Location search results">
            {searchResults.map((result) => (
              <li key={result.id || result.name + result.latitude + result.longitude}>
                <button type="button" className="search-result" onClick={() => chooseSearchResult(result)}>
                  <span className="result-name">{result.name}</span>
                  <span className="result-details">
                    {[result.admin1, result.country].filter(Boolean).join(', ')}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <h3 className="sidebar-title">Saved places</h3>
        <ul className="places-list">
          {savedPlaces.length === 0 && (
            <li className="places-empty">No saved places. Search to add one.</li>
          )}
          {savedPlaces.map((place) => {
            const active = samePlace(selected, place);
            return (
              <li key={place.lat + '-' + place.lon + '-' + place.name} className={'place-item ' + (active ? 'active' : '')}>
                <button type="button" className="place-select" onClick={() => setSelected(place)}>
                  <span className="place-name">{place.name}</span>
                  {place.region && <span className="place-region">{place.region}</span>}
                </button>
                <button
                  className="place-delete"
                  onClick={() => removePlace(place)}
                  aria-label={'Remove ' + place.name}
                  title={'Remove ' + place.name}
                >
                  <Icon.Trash />
                </button>
              </li>
            );
          })}
        </ul>
        <p className="sidebar-attribution">
          Weather by <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>
          <span> · </span>
          Locations © <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a>
        </p>
      </aside>

      {!sidebarOpen && (
        <button
          className="icon-btn floating-menu"
          onClick={() => setSidebarOpen(true)}
          aria-label="Show sidebar"
          title="Show sidebar"
        >
          <Icon.Menu />
        </button>
      )}

      <main className="map-wrap">
        <MapContainer center={WORLD_CENTER} zoom={2} minZoom={1} className="map" zoomControl>
          <OpenFreeMapLayer />
          {savedPlaces.map((place) => (
            <Marker
              key={place.lat + '-' + place.lon + '-' + place.name}
              position={[place.lat, place.lon]}
              eventHandlers={{ click: () => setSelected(place) }}
            />
          ))}
          <FlyTo place={selected} />
        </MapContainer>

        {selected && (
          <section className="weather-panel" aria-label="Weather forecast">
            <div className="weather-toolbar">
              <span className="timezone-label">
                {weather?.timezone_abbreviation || selected.country || 'Local forecast'}
              </span>
              <div className="unit-switch" role="group" aria-label="Temperature units">
                <button
                  type="button"
                  className={unit === 'celsius' ? 'selected' : ''}
                  onClick={() => setUnit('celsius')}
                  aria-pressed={unit === 'celsius'}
                >°C</button>
                <button
                  type="button"
                  className={unit === 'fahrenheit' ? 'selected' : ''}
                  onClick={() => setUnit('fahrenheit')}
                  aria-pressed={unit === 'fahrenheit'}
                >°F</button>
              </div>
            </div>

            <div className="weather-card weather-main">
              <div className="weather-temp">
                {current ? (
                  <h1>{formatValue(current.temperature_2m)}<span>{temperatureUnit}</span></h1>
                ) : (
                  <h1 className="muted">{loadingWeather ? '…' : '—'}</h1>
                )}
                <p className="current-location">
                  {selected.name}{selected.region ? ', ' + selected.region : ''}
                </p>
                {condition && <p className="condition-label">{condition.description}</p>}
              </div>
              {condition ? (
                <span className="weather-icon" role="img" aria-label={condition.description}>{condition.icon}</span>
              ) : (
                <span className="weather-icon placeholder-icon" aria-hidden="true">🌍</span>
              )}
            </div>

            {weatherError && <p className="weather-error" role="alert">{weatherError}</p>}
            {loadingWeather && <p className="weather-loading">Loading local forecast…</p>}

            <div className="weather-stats">
              <div className="stat-card">
                <div className="stat-icon"><Icon.Therm /></div>
                <div>
                  <div className="stat-val">{current ? formatValue(current.apparent_temperature) + temperatureUnit : '—'}</div>
                  <div className="stat-label">Feels like</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon"><Icon.Drop /></div>
                <div>
                  <div className="stat-val">{current ? formatValue(current.relative_humidity_2m) + '%' : '—'}</div>
                  <div className="stat-label">Humidity</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon"><Icon.Wind /></div>
                <div>
                  <div className="stat-val">{current ? formatValue(current.wind_speed_10m) + ' ' + windUnit : '—'}</div>
                  <div className="stat-label">Wind</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon"><Icon.Sun /></div>
                <div>
                  <div className="stat-val">{current ? formatValue(current.uv_index, 1) : '—'}</div>
                  <div className="stat-label">UV index</div>
                </div>
              </div>
            </div>

            {weather?.daily && (
              <div className="forecast-card">
                <h2>7-day forecast</h2>
                <div className="forecast-list">
                  {weather.daily.time.map((day, index) => {
                    const dayCondition = getCondition(weather.daily.weather_code[index], true);
                    return (
                      <div className="forecast-row" key={day}>
                        <span className="forecast-day">{formatForecastDay(day, index)}</span>
                        <span className="forecast-icon" role="img" aria-label={dayCondition.description}>{dayCondition.icon}</span>
                        <span className="forecast-condition">{dayCondition.description}</span>
                        <span className="forecast-precip">
                          {weather.daily.precipitation_probability_max[index] == null
                            ? '—'
                            : weather.daily.precipitation_probability_max[index] + '%'}
                        </span>
                        <span className="forecast-temperatures">
                          <strong>{formatValue(weather.daily.temperature_2m_max[index])}°</strong>
                          <span>{formatValue(weather.daily.temperature_2m_min[index])}°</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
                <p className="forecast-legend">Rain chance · High / low</p>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

export default App;

import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import axios from 'axios';
import 'leaflet/dist/leaflet.css';

import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

import philippineCities from './data/philippineCities';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const OWM_KEY = '2f94fc7479e5a507a727b0727d6184e0';
const STORAGE_KEY = 'wx:savedPlaces';
const PH_CENTER = [12.8797, 121.7740];

const DEFAULT_PLACES = [
  philippineCities.find((c) => c.name === 'Mamatid'),
  philippineCities.find((c) => c.name === 'Calamba'),
  { name: 'Laguna', region: '', lat: 14.1407, lon: 121.4691 },
  philippineCities.find((c) => c.name === 'Manila'),
  philippineCities.find((c) => c.name === 'Tagaytay'),
].filter(Boolean);

const samePlace = (a, b) =>
  a && b && Math.abs(a.lat - b.lat) < 0.0005 && Math.abs(a.lon - b.lon) < 0.0005;

function FlyTo({ place }) {
  const map = useMap();
  useEffect(() => {
    if (place) map.flyTo([place.lat, place.lon], 11, { duration: 1.2 });
  }, [place, map]);
  return null;
}

const Icon = {
  Menu: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="4" y1="7" x2="20" y2="7" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="17" x2="20" y2="17" />
    </svg>
  ),
  Bell: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  ),
  Search: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="7" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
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
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  ),
};

function App() {
  const [savedPlaces, setSavedPlaces] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch (_) {}
    return DEFAULT_PLACES;
  });
  const [selected, setSelected] = useState(() => savedPlaces[0] ?? null);
  const [weather, setWeather] = useState(null);
  const [uv, setUv] = useState(null);
  const [query, setQuery] = useState('');
  const [searchError, setSearchError] = useState('');
  const [loadingWeather, setLoadingWeather] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const reqRef = useRef(0);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedPlaces));
  }, [savedPlaces]);

  useEffect(() => {
    if (!selected) {
      setWeather(null);
      setUv(null);
      return;
    }
    const requestId = ++reqRef.current;
    setLoadingWeather(true);
    const wxUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${selected.lat}&lon=${selected.lon}&appid=${OWM_KEY}&units=imperial`;
    const uvUrl = `https://api.open-meteo.com/v1/forecast?latitude=${selected.lat}&longitude=${selected.lon}&current=uv_index`;
    Promise.all([axios.get(wxUrl), axios.get(uvUrl).catch(() => null)])
      .then(([wxRes, uvRes]) => {
        if (reqRef.current !== requestId) return;
        setWeather(wxRes.data);
        setUv(uvRes?.data?.current?.uv_index ?? null);
      })
      .catch((err) => {
        if (reqRef.current !== requestId) return;
        console.error('Weather fetch failed', err);
        setWeather(null);
        setUv(null);
      })
      .finally(() => {
        if (reqRef.current === requestId) setLoadingWeather(false);
      });
  }, [selected]);

  const handleSearch = async (e) => {
    e.preventDefault();
    setSearchError('');
    const q = query.trim();
    if (!q) return;

    const local = philippineCities.find(
      (c) => c.name.toLowerCase() === q.toLowerCase()
    );
    if (local) {
      addAndSelect(local);
      setQuery('');
      return;
    }

    try {
      const geoUrl = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(q)},PH&limit=1&appid=${OWM_KEY}`;
      const { data } = await axios.get(geoUrl);
      if (!data?.length) {
        setSearchError('No results found');
        return;
      }
      const r = data[0];
      addAndSelect({ name: r.name, region: r.state || '', lat: r.lat, lon: r.lon });
      setQuery('');
    } catch (err) {
      console.error(err);
      setSearchError('Search failed. Try again.');
    }
  };

  const addAndSelect = (place) => {
    setSavedPlaces((prev) =>
      prev.some((p) => samePlace(p, place)) ? prev : [...prev, place]
    );
    setSelected(place);
  };

  const removePlace = (place) => {
    setSavedPlaces((prev) => prev.filter((p) => !samePlace(p, place)));
    if (samePlace(selected, place)) setSelected(null);
  };

  const iconUrl = weather?.weather?.[0]?.icon
    ? `https://openweathermap.org/img/wn/${weather.weather[0].icon}@4x.png`
    : null;

  return (
    <div className="app">
      <aside className={`sidebar ${sidebarOpen ? '' : 'hidden'}`}>
        <div className="sidebar-header">
          <button
            className="icon-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Hide sidebar"
            title="Hide sidebar"
          >
            <Icon.Menu />
          </button>
          <button className="icon-btn" aria-label="Notifications" title="Notifications">
            <Icon.Bell />
          </button>
        </div>

        <form className="search-form" onSubmit={handleSearch}>
          <input
            className="search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Location"
          />
          <button type="submit" className="icon-btn search-submit" aria-label="Search">
            <Icon.Search />
          </button>
        </form>
        {searchError && <p className="search-error">{searchError}</p>}

        <h3 className="sidebar-title">Saved Places</h3>
        <ul className="places-list">
          {savedPlaces.length === 0 && (
            <li className="places-empty">No saved places. Search to add one.</li>
          )}
          {savedPlaces.map((p) => {
            const active = samePlace(selected, p);
            return (
              <li
                key={`${p.lat}-${p.lon}-${p.name}`}
                className={`place-item ${active ? 'active' : ''}`}
                onClick={() => setSelected(p)}
              >
                <span className="place-name">{p.name}</span>
                <button
                  className="place-delete"
                  onClick={(e) => {
                    e.stopPropagation();
                    removePlace(p);
                  }}
                  aria-label={`Remove ${p.name}`}
                  title={`Remove ${p.name}`}
                >
                  <Icon.Trash />
                </button>
              </li>
            );
          })}
        </ul>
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
        <MapContainer center={PH_CENTER} zoom={6} className="map" zoomControl={true}>
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
            subdomains="abcd"
            maxZoom={20}
          />
          {savedPlaces.map((p) => (
            <Marker
              key={`${p.lat}-${p.lon}-${p.name}`}
              position={[p.lat, p.lon]}
              eventHandlers={{ click: () => setSelected(p) }}
            />
          ))}
          <FlyTo place={selected} />
        </MapContainer>

        {selected && (
          <div className="weather-panel">
            <div className="weather-card weather-main">
              <div className="weather-temp">
                {weather ? (
                  <h1>
                    {weather.main.temp.toFixed(2)}
                    <span>°F</span>
                  </h1>
                ) : (
                  <h1 className="muted">{loadingWeather ? '…' : '—'}</h1>
                )}
                <p>
                  {selected.name}
                  {selected.region ? `, ${selected.region}` : ''}
                </p>
              </div>
              {iconUrl && (
                <img
                  className="weather-icon"
                  src={iconUrl}
                  alt={weather?.weather?.[0]?.description ?? ''}
                />
              )}
            </div>

            <div className="weather-stats">
              <div className="stat-card">
                <div className="stat-icon"><Icon.Therm /></div>
                <div>
                  <div className="stat-val">
                    {weather ? `${weather.main.feels_like.toFixed(2)}°F` : '—'}
                  </div>
                  <div className="stat-label">Feels Like</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon"><Icon.Drop /></div>
                <div>
                  <div className="stat-val">
                    {weather ? `${weather.main.humidity}%` : '—'}
                  </div>
                  <div className="stat-label">Humidity</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon"><Icon.Wind /></div>
                <div>
                  <div className="stat-val">
                    {weather ? `${weather.wind.speed.toFixed(2)} MPH` : '—'}
                  </div>
                  <div className="stat-label">Wind Speed</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon"><Icon.Sun /></div>
                <div>
                  <div className="stat-val">{uv !== null ? uv : '—'}</div>
                  <div className="stat-label">UV Index</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;

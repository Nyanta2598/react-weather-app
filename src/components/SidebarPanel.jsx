import { Compass, LocateFixed, PanelLeftClose, Search, Trash2, X } from 'lucide-react';
import { formatCoords, placeKey, samePlace } from '../lib/weather';

export function SidebarPanel({
  open,
  onClose,
  onLocateMe,
  locationError,
  search,
  onChooseResult,
  savedPlaces,
  selected,
  onSelectPlace,
  onRemovePlace,
  panelRef,
  className = '',
}) {
  return (
    <aside
      ref={panelRef}
      className={`sidebar glass-surface lamp-card ${open ? '' : 'is-hidden'} ${className}`.trim()}
      aria-label="Stations and search"
    >
      <span className="lamp" aria-hidden="true" />

      <div className="sidebar-header">
        <div className="brand-lockup">
          <span className="brand-mark" aria-hidden="true">
            <Compass size={15} strokeWidth={1.9} />
          </span>
          <div className="brand-copy">
            <span className="brand-name">Worldwide Weather</span>
            <span className="brand-sub">Global observatory</span>
          </div>
        </div>

        <div className="sidebar-actions">
          <button
            type="button"
            className="icon-btn locate-btn"
            onClick={onLocateMe}
            aria-label="Use my location"
            title="Use my location"
          >
            <LocateFixed size={17} strokeWidth={1.8} />
          </button>
          <button
            type="button"
            className="icon-btn desktop-only-btn"
            onClick={onClose}
            aria-label="Hide sidebar"
            title="Hide sidebar"
          >
            <PanelLeftClose size={17} strokeWidth={1.8} />
          </button>
        </div>
      </div>

      <form className="search-form" onSubmit={search.submitSearch} role="search">
        <Search size={15} strokeWidth={1.8} className="search-leading-icon" aria-hidden="true" />
        <input
          className="search-input"
          value={search.query}
          onChange={(event) => search.updateQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') search.clearSearch();
          }}
          placeholder="Search city, region, country…"
          aria-label="Search anywhere in the world"
        />
        {search.query && !search.loading && (
          <button
            type="button"
            className="icon-btn search-clear"
            onClick={search.clearSearch}
            aria-label="Clear search"
          >
            <X size={14} strokeWidth={2} />
          </button>
        )}
        <button
          type="submit"
          className="search-submit-btn"
          aria-label="Search locations"
          disabled={search.loading}
        >
          {search.loading ? <span className="search-spinner" aria-hidden="true" /> : 'Go'}
        </button>
      </form>

      {search.error && (
        <p className="feedback-error" role="status">
          {search.error}
        </p>
      )}
      {locationError && (
        <p className="feedback-error" role="status">
          {locationError}
        </p>
      )}

      {search.results.length > 0 && (
        <ul className="search-results" aria-label="Location search results">
          {search.results.map((result) => (
            <li key={result.id || `${result.name}-${result.latitude}-${result.longitude}`}>
              <button
                type="button"
                className="search-result"
                onClick={() => onChooseResult(result)}
              >
                <span className="result-name">{result.name}</span>
                <span className="result-details">
                  {[result.admin1, result.country].filter(Boolean).join(', ')}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="places-section">
        <div className="section-heading-row">
          <h3 className="sidebar-title">Saved stations</h3>
          <span className="station-count">{savedPlaces.length}</span>
        </div>

        <ul className="places-list">
          {savedPlaces.length === 0 && (
            <li className="places-empty">
              No saved stations yet. Search above or click anywhere on the map to inspect a spot.
            </li>
          )}
          {savedPlaces.map((place) => {
            const active = samePlace(selected, place);
            return (
              <li
                key={placeKey(place)}
                className={`place-item ${active ? 'active' : ''}`}
              >
                <button
                  type="button"
                  className="place-select"
                  onClick={() => onSelectPlace(place)}
                  aria-current={active ? 'location' : undefined}
                >
                  <span className="place-title-line">
                    <span className="place-dot" aria-hidden="true" />
                    <span className="place-name">{place.name}</span>
                  </span>
                  <span className="place-meta">
                    {place.region || formatCoords(place.lat, place.lon)}
                  </span>
                </button>
                <button
                  type="button"
                  className="place-delete"
                  onClick={() => onRemovePlace(place)}
                  aria-label={`Remove ${place.name}`}
                  title={`Remove ${place.name}`}
                >
                  <Trash2 size={14} strokeWidth={1.8} />
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <p className="sidebar-attribution">
        Forecasts via{' '}
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
          Open-Meteo
        </a>{' '}
        · Places ©{' '}
        <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">
          GeoNames
        </a>{' '}
        · Map{' '}
        <a href="https://openfreemap.org/" target="_blank" rel="noreferrer">
          OpenFreeMap
        </a>
      </p>
    </aside>
  );
}

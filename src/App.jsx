import { StrictMode, useCallback, useEffect, useState, useTransition } from 'react';
import { PanelLeftOpen, Map as MapIcon, CloudSun, Bookmark } from 'lucide-react';
import { MapStage } from './components/MapStage';
import { SegmentedControl } from './components/SegmentedControl';
import { SidebarPanel } from './components/SidebarPanel';
import { WeatherAtmosphere } from './components/WeatherAtmosphere';
import { WeatherObservatory } from './components/WeatherObservatory';
import { usePlaceSearch } from './hooks/usePlaceSearch';
import { usePointerFlashlight } from './hooks/usePointerFlashlight';
import { useSavedPlaces } from './hooks/useSavedPlaces';
import { useWeatherForecast } from './hooks/useWeatherForecast';
import {
  ATMOSPHERE_STORAGE_KEY,
  UNIT_STORAGE_KEY,
  formatValue,
  getCondition,
} from './lib/weather';

function readStoredString(key, fallback, allowed) {
  try {
    const value = localStorage.getItem(key);
    if (value && allowed.includes(value)) return value;
  } catch {
    // Ignore storage read failures.
  }
  return fallback;
}

export function App() {
  const {
    savedPlaces,
    selected,
    setSelected,
    isSaved,
    addAndSelect,
    savePlace,
    removePlace,
  } = useSavedPlaces();

  const [unit, setUnit] = useState(() =>
    readStoredString(UNIT_STORAGE_KEY, 'celsius', ['celsius', 'fahrenheit'])
  );
  const [atmosphereEnabled, setAtmosphereEnabled] = useState(() =>
    readStoredString(ATMOSPHERE_STORAGE_KEY, 'live', ['live', 'calm']) === 'live'
  );
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobilePanel, setMobilePanel] = useState('forecast');
  const [locationError, setLocationError] = useState('');
  const [flyNonce, setFlyNonce] = useState(0);
  const [, startTransition] = useTransition();

  const search = usePlaceSearch();
  const registerCard = usePointerFlashlight();
  const { weather, weatherError, loading, reload } = useWeatherForecast(selected, unit);

  useEffect(() => {
    try {
      localStorage.setItem(UNIT_STORAGE_KEY, unit);
    } catch {
      // Ignore storage write failures.
    }
  }, [unit]);

  useEffect(() => {
    try {
      localStorage.setItem(ATMOSPHERE_STORAGE_KEY, atmosphereEnabled ? 'live' : 'calm');
    } catch {
      // Ignore storage write failures.
    }
  }, [atmosphereEnabled]);

  const handleSelectPlace = useCallback(
    (place) => {
      startTransition(() => {
        setSelected(place);
        setFlyNonce((n) => n + 1);
        setMobilePanel('forecast');
      });
    },
    [setSelected]
  );

  const handleChooseSearchResult = useCallback(
    (result) => {
      const place = {
        name: result.name,
        region: [result.admin1, result.country].filter(Boolean).join(', '),
        country: result.country || '',
        lat: result.latitude,
        lon: result.longitude,
      };
      startTransition(() => {
        addAndSelect(place);
        setFlyNonce((n) => n + 1);
        setMobilePanel('forecast');
      });
      search.clearSearch();
    },
    [addAndSelect, search]
  );

  const handleInspectMapPoint = useCallback(
    (point) => {
      startTransition(() => {
        setSelected(point);
        setMobilePanel('forecast');
      });
    },
    [setSelected]
  );

  const handleLocateMe = useCallback(() => {
    setLocationError('');
    if (!navigator.geolocation) {
      setLocationError('Location is not available in this browser.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        startTransition(() => {
          addAndSelect({
            name: 'My location',
            region: 'Current position',
            country: '',
            lat: coords.latitude,
            lon: coords.longitude,
          });
          setFlyNonce((n) => n + 1);
          setMobilePanel('forecast');
        });
      },
      () => {
        setLocationError('Could not get your location. Check browser location permissions.');
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  }, [addAndSelect]);

  const handleUnitChange = useCallback((nextUnit) => {
    startTransition(() => {
      setUnit(nextUnit);
    });
  }, []);

  const current = weather?.current;
  const condition = current
    ? getCondition(current.weather_code, current.is_day === 1)
    : null;
  const unitSymbol = unit === 'fahrenheit' ? '°F' : '°C';
  const pageTitle =
    selected && current
      ? `${formatValue(current.temperature_2m)}${unitSymbol} · ${selected.name} — Worldwide Weather`
      : selected
        ? `${selected.name} — Worldwide Weather`
        : 'Worldwide Weather';

  return (
    <div className="app-shell" data-mood={condition?.mood || 'clear-night'}>
      <title>{pageTitle}</title>

      <main className="map-stage">
        <MapStage
          savedPlaces={savedPlaces}
          selected={selected}
          activeTemp={current?.temperature_2m}
          unit={unit}
          onSelectPlace={handleSelectPlace}
          onInspectPoint={handleInspectMapPoint}
          onLocateMe={handleLocateMe}
          flyNonce={flyNonce}
        />

        <WeatherAtmosphere
          mood={condition?.mood || 'clear-night'}
          windSpeed={current?.wind_speed_10m ?? 8}
          enabled={atmosphereEnabled}
        />

        {/* Subtle progressive blur at top margin for floating controls */}
        <div className="progressive-top-blur" aria-hidden="true">
          <div />
          <div />
          <div />
          <div />
        </div>

        {/* Architectural perimeter rails and corner markers */}
        <div className="workspace-frame" aria-hidden="true">
          <span className="frame-corner tl" />
          <span className="frame-corner tr" />
          <span className="frame-corner bl" />
          <span className="frame-corner br" />
        </div>

        {mobilePanel !== 'map' && (
          <div className="mobile-sheet-scrim" aria-hidden="true" />
        )}

        <SidebarPanel
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onLocateMe={handleLocateMe}
          locationError={locationError}
          search={search}
          onChooseResult={handleChooseSearchResult}
          savedPlaces={savedPlaces}
          selected={selected}
          onSelectPlace={handleSelectPlace}
          onRemovePlace={removePlace}
          panelRef={registerCard}
          className={mobilePanel === 'places' ? 'mobile-active' : 'mobile-inactive'}
        />

        {!sidebarOpen && (
          <button
            type="button"
            className="glass-surface icon-btn floating-menu"
            onClick={() => setSidebarOpen(true)}
            aria-label="Show sidebar"
            title="Show sidebar"
          >
            <PanelLeftOpen size={18} strokeWidth={1.85} />
          </button>
        )}

        <WeatherObservatory
          selected={selected}
          isSaved={Boolean(selected && isSaved(selected))}
          onSavePlace={savePlace}
          weather={weather}
          weatherError={weatherError}
          loading={loading}
          onReload={reload}
          unit={unit}
          onUnitChange={handleUnitChange}
          atmosphereEnabled={atmosphereEnabled}
          onToggleAtmosphere={setAtmosphereEnabled}
          registerCard={registerCard}
          className={mobilePanel === 'forecast' ? 'mobile-active' : 'mobile-inactive'}
        />

        {mobilePanel === 'map' && selected && (
          <button
            type="button"
            className="glass-surface mobile-peek-pill"
            onClick={() => setMobilePanel('forecast')}
          >
            <span className="peek-name">{selected.name}</span>
            <span className="peek-temp">
              {current ? `${formatValue(current.temperature_2m)}${unitSymbol}` : '—'}
            </span>
          </button>
        )}

        <nav className="mobile-view-dock" aria-label="Workspace view">
          <SegmentedControl
            size="md"
            ariaLabel="Switch mobile workspace view"
            value={mobilePanel}
            onChange={setMobilePanel}
            options={[
              { value: 'forecast', label: 'Forecast', icon: <CloudSun size={14} strokeWidth={1.9} /> },
              { value: 'places', label: 'Stations', icon: <Bookmark size={14} strokeWidth={1.9} /> },
              { value: 'map', label: 'Map', icon: <MapIcon size={14} strokeWidth={1.9} /> },
            ]}
          />
        </nav>
      </main>
    </div>
  );
}

export default function RootApp() {
  return (
    <StrictMode>
      <App />
    </StrictMode>
  );
}

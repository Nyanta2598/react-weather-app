import { useEffect, useMemo, useRef } from 'react';
import { MapContainer, Marker, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { maplibreGL } from '@maplibre/maplibre-gl-leaflet';
import { setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { LocateFixed, Minus, Plus, Globe } from 'lucide-react';
import { WORLD_CENTER, formatValue, placeKey, samePlace } from '../lib/weather';

setWorkerUrl(workerUrl);

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function createBeaconIcon({ name, active, tempLabel, isProbe }) {
  const safeName = escapeHtml(name);
  const safeTemp = tempLabel ? escapeHtml(tempLabel) : '';
  const stateClass = active ? 'is-active' : '';
  const probeClass = isProbe ? 'is-probe' : '';

  return L.divIcon({
    className: 'wx-marker-host',
    iconSize: [0, 0],
    iconAnchor: [0, 0],
    html: `
      <div class="wx-beacon ${stateClass} ${probeClass}">
        <span class="wx-beacon-dot"></span>
        <span class="wx-beacon-pill">
          <span class="wx-beacon-name">${safeName}</span>
          ${safeTemp ? `<span class="wx-beacon-temp">${safeTemp}</span>` : ''}
        </span>
      </div>
    `,
  });
}

function OpenFreeMapLayer() {
  const map = useMap();

  useEffect(() => {
    let layer = null;
    try {
      layer = maplibreGL({
        style: 'https://tiles.openfreemap.org/styles/dark',
      }).addTo(map);
    } catch {
      // Headless or software environments without WebGL gracefully fall back to base canvas.
    }

    return () => {
      if (layer && map.hasLayer(layer)) {
        try {
          map.removeLayer(layer);
        } catch {
          // Ignore teardown errors during strict unmount.
        }
      }
    };
  }, [map]);

  return null;
}

function FlyToPlace({ place, zoomTrigger }) {
  const map = useMap();

  useEffect(() => {
    if (!place) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      map.setView([place.lat, place.lon], 10, { animate: false });
    } else {
      map.flyTo([place.lat, place.lon], 10, { duration: 1.1 });
    }
  }, [place, zoomTrigger, map]);

  return null;
}

function MapClickProbe({ onInspectPoint }) {
  useMapEvents({
    click(event) {
      const { lat, lng } = event.latlng;
      const wrappedLng = ((((lng + 180) % 360) + 360) % 360) - 180;
      onInspectPoint({
        name: 'Pinned coordinates',
        region: `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'N' : 'S'}, ${Math.abs(wrappedLng).toFixed(2)}°${wrappedLng >= 0 ? 'E' : 'W'}`,
        country: '',
        lat: Number(lat.toFixed(4)),
        lon: Number(wrappedLng.toFixed(4)),
        isProbe: true,
      });
    },
  });
  return null;
}

function MapControls({ onLocateMe, selected }) {
  const map = useMap();
  const dockRef = useRef(null);

  useEffect(() => {
    if (dockRef.current) {
      L.DomEvent.disableClickPropagation(dockRef.current);
      L.DomEvent.disableScrollPropagation(dockRef.current);
    }
  }, []);

  const recenterSelected = () => {
    if (!selected) {
      map.flyTo(WORLD_CENTER, 2, { duration: 0.9 });
      return;
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      map.setView([selected.lat, selected.lon], 10, { animate: false });
    } else {
      map.flyTo([selected.lat, selected.lon], 10, { duration: 0.9 });
    }
  };

  return (
    <div ref={dockRef} className="map-controls-dock" role="toolbar" aria-label="Map controls">
      <button
        type="button"
        className="map-ctrl-btn"
        onClick={() => map.zoomIn()}
        aria-label="Zoom in"
        title="Zoom in"
      >
        <Plus size={16} strokeWidth={1.9} />
      </button>
      <button
        type="button"
        className="map-ctrl-btn"
        onClick={() => map.zoomOut()}
        aria-label="Zoom out"
        title="Zoom out"
      >
        <Minus size={16} strokeWidth={1.9} />
      </button>
      <span className="map-ctrl-divider" aria-hidden="true" />
      <button
        type="button"
        className="map-ctrl-btn"
        onClick={recenterSelected}
        aria-label="Center on active station"
        title="Center on active station"
      >
        <Globe size={15} strokeWidth={1.8} />
      </button>
      <button
        type="button"
        className="map-ctrl-btn"
        onClick={onLocateMe}
        aria-label="Use my location"
        title="Use my location"
      >
        <LocateFixed size={15} strokeWidth={1.8} />
      </button>
    </div>
  );
}

export function MapStage({
  savedPlaces,
  selected,
  activeTemp,
  unit,
  onSelectPlace,
  onInspectPoint,
  onLocateMe,
  flyNonce,
}) {
  const unitSymbol = unit === 'fahrenheit' ? '°F' : '°C';
  const selectedIsSaved = useMemo(
    () => Boolean(selected && savedPlaces.some((place) => samePlace(place, selected))),
    [savedPlaces, selected]
  );

  const visibleMarkers = useMemo(() => {
    const list = savedPlaces.map((place) => ({ place, isProbe: false }));
    if (selected && !selectedIsSaved) {
      list.push({ place: selected, isProbe: true });
    }
    return list;
  }, [savedPlaces, selected, selectedIsSaved]);

  return (
    <MapContainer
      center={selected ? [selected.lat, selected.lon] : WORLD_CENTER}
      zoom={selected ? 6 : 2}
      minZoom={1.5}
      worldCopyJump
      zoomControl={false}
      className="map-canvas"
    >
      <OpenFreeMapLayer />
      {visibleMarkers.map(({ place, isProbe }) => {
        const active = samePlace(selected, place);
        const tempLabel =
          active && Number.isFinite(activeTemp)
            ? `${formatValue(activeTemp)}${unitSymbol}`
            : '';

        return (
          <Marker
            key={placeKey(place)}
            position={[place.lat, place.lon]}
            icon={createBeaconIcon({
              name: place.name,
              active,
              tempLabel,
              isProbe,
            })}
            eventHandlers={{
              click: () => onSelectPlace(place),
            }}
          />
        );
      })}
      <FlyToPlace place={selected} zoomTrigger={flyNonce} />
      <MapClickProbe onInspectPoint={onInspectPoint} />
      <MapControls onLocateMe={onLocateMe} selected={selected} />
    </MapContainer>
  );
}

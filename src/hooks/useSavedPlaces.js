import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_PLACES, STORAGE_KEY, samePlace } from '../lib/weather';

function readInitialPlaces() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (place) =>
            place &&
            typeof place.name === 'string' &&
            Number.isFinite(place.lat) &&
            Number.isFinite(place.lon)
        );
      }
    }
  } catch {
    // Ignore storage read failures in restricted environments.
  }
  return DEFAULT_PLACES;
}

export function useSavedPlaces() {
  const [savedPlaces, setSavedPlaces] = useState(readInitialPlaces);
  const [selected, setSelected] = useState(() => savedPlaces[0] ?? null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedPlaces));
    } catch {
      // Ignore quota / privacy mode failures cleanly.
    }
  }, [savedPlaces]);

  const isSaved = useCallback(
    (place) => savedPlaces.some((saved) => samePlace(saved, place)),
    [savedPlaces]
  );

  const addAndSelect = useCallback((place) => {
    setSavedPlaces((previous) =>
      previous.some((saved) => samePlace(saved, place)) ? previous : [...previous, place]
    );
    setSelected(place);
  }, []);

  const savePlace = useCallback((place) => {
    if (!place) return;
    setSavedPlaces((previous) =>
      previous.some((saved) => samePlace(saved, place)) ? previous : [...previous, place]
    );
  }, []);

  const removePlace = useCallback((place) => {
    setSavedPlaces((previous) => {
      const next = previous.filter((saved) => !samePlace(saved, place));
      setSelected((current) => {
        if (!samePlace(current, place)) return current;
        return next[0] ?? null;
      });
      return next;
    });
  }, []);

  return {
    savedPlaces,
    selected,
    setSelected,
    isSaved,
    addAndSelect,
    savePlace,
    removePlace,
  };
}

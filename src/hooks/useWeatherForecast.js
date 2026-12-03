import { useCallback, useEffect, useState } from 'react';

export function useWeatherForecast(place, unit) {
  const [refreshCount, setRefreshCount] = useState(0);
  const [entries, setEntries] = useState({});
  const [lastCompletedKey, setLastCompletedKey] = useState(null);

  const coordKey = place ? `${place.lat.toFixed(4)},${place.lon.toFixed(4)}:${unit}` : null;
  const requestKey = coordKey ? `${coordKey}#${refreshCount}` : null;
  const currentEntry = requestKey ? entries[requestKey] : undefined;

  useEffect(() => {
    if (!place || !requestKey) return undefined;
    if (currentEntry) return undefined;

    const controller = new AbortController();
    const params = new URLSearchParams({
      latitude: String(place.lat),
      longitude: String(place.lon),
      current: [
        'temperature_2m',
        'relative_humidity_2m',
        'apparent_temperature',
        'is_day',
        'precipitation',
        'weather_code',
        'cloud_cover',
        'surface_pressure',
        'wind_speed_10m',
        'wind_direction_10m',
        'wind_gusts_10m',
        'uv_index',
      ].join(','),
      hourly: 'temperature_2m,precipitation_probability,weather_code,is_day',
      daily: [
        'weather_code',
        'temperature_2m_max',
        'temperature_2m_min',
        'precipitation_probability_max',
        'uv_index_max',
        'sunrise',
        'sunset',
      ].join(','),
      forecast_days: '7',
      timezone: 'auto',
      temperature_unit: unit === 'fahrenheit' ? 'fahrenheit' : 'celsius',
      wind_speed_unit: unit === 'fahrenheit' ? 'mph' : 'kmh',
    });

    fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.reason || 'Weather request failed');
        setEntries((previous) => ({
          ...previous,
          [requestKey]: { data, error: '' },
        }));
        setLastCompletedKey(requestKey);
      })
      .catch((error) => {
        if (error.name === 'AbortError') return;
        setEntries((previous) => ({
          ...previous,
          [requestKey]: {
            data: null,
            error: 'Forecast unavailable right now. Check connection and try again.',
          },
        }));
      });

    return () => controller.abort();
  }, [place, unit, requestKey, currentEntry]);

  const reload = useCallback(() => {
    setRefreshCount((count) => count + 1);
  }, []);

  const fallbackData = lastCompletedKey ? entries[lastCompletedKey]?.data ?? null : null;
  const weather = currentEntry?.data ?? (place && !currentEntry ? fallbackData : null);
  const weatherError = currentEntry?.error ?? '';
  const loading = Boolean(place && requestKey && !currentEntry);

  return {
    weather,
    weatherError,
    loading,
    isStalePreview: Boolean(loading && fallbackData),
    reload,
  };
}

export const STORAGE_KEY = 'wx:savedPlaces';
export const UNIT_STORAGE_KEY = 'wx:unit';
export const ATMOSPHERE_STORAGE_KEY = 'wx:atmosphere';
export const WORLD_CENTER = [20, 0];

export const DEFAULT_PLACES = [
  {
    name: 'Manila',
    region: 'Metro Manila, Philippines',
    country: 'Philippines',
    lat: 14.5995,
    lon: 120.9842,
  },
];

export function samePlace(a, b) {
  return Boolean(
    a &&
      b &&
      Number.isFinite(a.lat) &&
      Number.isFinite(a.lon) &&
      Number.isFinite(b.lat) &&
      Number.isFinite(b.lon) &&
      Math.abs(a.lat - b.lat) < 0.0005 &&
      Math.abs(a.lon - b.lon) < 0.0005
  );
}

export function placeKey(place) {
  return `${place.lat.toFixed(4)},${place.lon.toFixed(4)}:${place.name}`;
}

export function formatCoords(lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return '—';
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(2)}°${ns}, ${Math.abs(lon).toFixed(2)}°${ew}`;
}

export function formatValue(value, digits = 0) {
  return Number.isFinite(value) ? value.toFixed(digits) : '—';
}

export function formatForecastDay(date, index) {
  if (index === 0) return 'Today';
  return new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short' });
}

const WMO_DESCRIPTIONS = {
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

export function getCondition(code, isDay = true) {
  const description = WMO_DESCRIPTIONS[code] || 'Weather conditions';

  if (code === 0 || code === 1) {
    return {
      kind: isDay ? 'clear-day' : 'clear-night',
      mood: isDay ? 'clear-day' : 'clear-night',
      description,
    };
  }
  if (code === 2) {
    return {
      kind: isDay ? 'partly-cloudy-day' : 'partly-cloudy-night',
      mood: isDay ? 'clear-day' : 'cloudy',
      description,
    };
  }
  if (code === 3) {
    return { kind: 'cloudy', mood: 'cloudy', description };
  }
  if (code === 45 || code === 48) {
    return { kind: 'fog', mood: 'fog', description };
  }
  if (code >= 51 && code <= 57) {
    return { kind: 'drizzle', mood: 'rain', description };
  }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return { kind: 'rain', mood: 'rain', description };
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { kind: 'snow', mood: 'snow', description };
  }
  if (code >= 95) {
    return { kind: 'storm', mood: 'storm', description };
  }

  return {
    kind: isDay ? 'partly-cloudy-day' : 'partly-cloudy-night',
    mood: isDay ? 'clear-day' : 'clear-night',
    description,
  };
}

const CARDINALS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

export function getWindCardinal(degrees) {
  if (!Number.isFinite(degrees)) return '—';
  const normalized = ((degrees % 360) + 360) % 360;
  return CARDINALS[Math.round(normalized / 45) % 8];
}

export function getUvBand(uv) {
  if (!Number.isFinite(uv)) return { label: '—', ratio: 0 };
  if (uv < 3) return { label: 'Low', ratio: Math.min(1, uv / 11) };
  if (uv < 6) return { label: 'Moderate', ratio: Math.min(1, uv / 11) };
  if (uv < 8) return { label: 'High', ratio: Math.min(1, uv / 11) };
  if (uv < 11) return { label: 'Very high', ratio: Math.min(1, uv / 11) };
  return { label: 'Extreme', ratio: 1 };
}

export function getHumidityComfort(humidity) {
  if (!Number.isFinite(humidity)) return '—';
  if (humidity < 30) return 'Dry air';
  if (humidity <= 60) return 'Comfortable';
  if (humidity <= 75) return 'Humid';
  return 'Muggy';
}

export function formatIsoClock(isoString) {
  if (typeof isoString !== 'string' || !isoString.includes('T')) return '—';
  const [, timePart] = isoString.split('T');
  const [hourStr, minStr] = timePart.split(':');
  const hour24 = Number(hourStr);
  const minute = Number(minStr);
  if (!Number.isFinite(hour24) || !Number.isFinite(minute)) return '—';
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 || 12;
  return `${hour12}:${String(minute).padStart(2, '0')} ${period}`;
}

export function formatHourShort(isoString) {
  if (typeof isoString !== 'string' || !isoString.includes('T')) return '—';
  const [, timePart] = isoString.split('T');
  const hour24 = Number(timePart.split(':')[0]);
  if (!Number.isFinite(hour24)) return '—';
  const period = hour24 >= 12 ? 'p' : 'a';
  const hour12 = hour24 % 12 || 12;
  return `${hour12}${period}`;
}

function isoMinutesOfDay(isoString) {
  if (typeof isoString !== 'string' || !isoString.includes('T')) return null;
  const [, timePart] = isoString.split('T');
  const [hourStr, minStr] = timePart.split(':');
  const h = Number(hourStr);
  const m = Number(minStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  return h * 60 + m;
}

export function getDaylightMetrics(currentIso, sunriseIso, sunsetIso) {
  const sunriseMins = isoMinutesOfDay(sunriseIso);
  const sunsetMins = isoMinutesOfDay(sunsetIso);
  const currentMins = isoMinutesOfDay(currentIso);

  if (sunriseMins == null || sunsetMins == null || sunsetMins <= sunriseMins) {
    return null;
  }

  const totalMins = sunsetMins - sunriseMins;
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  const rawProgress =
    currentMins == null ? 0.5 : (currentMins - sunriseMins) / totalMins;

  return {
    sunriseLabel: formatIsoClock(sunriseIso),
    sunsetLabel: formatIsoClock(sunsetIso),
    durationLabel: `${hours}h ${mins}m daylight`,
    progress: Math.max(0, Math.min(1, rawProgress)),
    isDaylightWindow:
      currentMins != null && currentMins >= sunriseMins && currentMins <= sunsetMins,
  };
}

export function extractHourlyTrajectory(hourly, currentIso, limit = 24) {
  if (!hourly?.time?.length || !hourly?.temperature_2m?.length) return [];
  const currentPrefix = typeof currentIso === 'string' ? currentIso.slice(0, 13) : '';
  let startIndex = 0;

  if (currentPrefix) {
    const matched = hourly.time.findIndex((stamp) => stamp.slice(0, 13) >= currentPrefix);
    if (matched >= 0) startIndex = matched;
  }

  const points = [];
  const end = Math.min(hourly.time.length, startIndex + limit);
  for (let i = startIndex; i < end; i += 1) {
    points.push({
      time: hourly.time[i],
      hourLabel: i === startIndex ? 'Now' : formatHourShort(hourly.time[i]),
      temp: hourly.temperature_2m[i],
      precipProb: hourly.precipitation_probability?.[i] ?? 0,
      code: hourly.weather_code?.[i] ?? 0,
      isDay: (hourly.is_day?.[i] ?? 1) === 1,
    });
  }
  return points;
}

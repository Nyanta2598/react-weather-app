import { describe, expect, it } from 'vitest';
import {
  extractHourlyTrajectory,
  formatCoords,
  formatForecastDay,
  formatIsoClock,
  getCondition,
  getDaylightMetrics,
  getHumidityComfort,
  getUvBand,
  getWindCardinal,
  samePlace,
} from '../lib/weather';

describe('weather domain helpers', () => {
  it('matches places within coordinate tolerance', () => {
    expect(samePlace({ lat: 14.5995, lon: 120.9842 }, { lat: 14.5996, lon: 120.9841 })).toBe(true);
    expect(samePlace({ lat: 14.5995, lon: 120.9842 }, { lat: 35.6762, lon: 139.6503 })).toBe(false);
    expect(samePlace(null, { lat: 0, lon: 0 })).toBe(false);
  });

  it('formats coordinates with hemisphere suffixes', () => {
    expect(formatCoords(14.5995, 120.9842)).toBe('14.60°N, 120.98°E');
    expect(formatCoords(-33.8688, -70.6693)).toBe('33.87°S, 70.67°W');
  });

  it('maps WMO codes and day/night state cleanly', () => {
    expect(getCondition(0, true)).toEqual({
      kind: 'clear-day',
      mood: 'clear-day',
      description: 'Clear sky',
    });
    expect(getCondition(0, false)).toEqual({
      kind: 'clear-night',
      mood: 'clear-night',
      description: 'Clear sky',
    });
    expect(getCondition(95, true)).toEqual({
      kind: 'storm',
      mood: 'storm',
      description: 'Thunderstorm',
    });
  });

  it('calculates wind cardinal, UV bands, and humidity comfort', () => {
    expect(getWindCardinal(0)).toBe('N');
    expect(getWindCardinal(45)).toBe('NE');
    expect(getWindCardinal(225)).toBe('SW');
    expect(getWindCardinal(359)).toBe('N');
    expect(getUvBand(1.5).label).toBe('Low');
    expect(getUvBand(7.2).label).toBe('High');
    expect(getHumidityComfort(52)).toBe('Comfortable');
    expect(getHumidityComfort(84)).toBe('Muggy');
  });

  it('formats local ISO clocks and daylight metrics without timezone drift', () => {
    expect(formatIsoClock('2026-12-03T13:05')).toBe('1:05 PM');
    expect(formatIsoClock('2026-12-03T00:08')).toBe('12:08 AM');

    const daylight = getDaylightMetrics(
      '2026-12-03T12:00',
      '2026-12-03T06:00',
      '2026-12-03T18:00'
    );
    expect(daylight).toMatchObject({
      sunriseLabel: '6:00 AM',
      sunsetLabel: '6:00 PM',
      durationLabel: '12h 0m daylight',
      progress: 0.5,
      isDaylightWindow: true,
    });
  });

  it('slices hourly trajectory starting from current local hour', () => {
    const hourly = {
      time: ['2026-12-03T10:00', '2026-12-03T11:00', '2026-12-03T12:00', '2026-12-03T13:00'],
      temperature_2m: [26, 28, 30, 31],
      precipitation_probability: [0, 10, 20, 40],
      weather_code: [1, 2, 3, 61],
      is_day: [1, 1, 1, 1],
    };

    const points = extractHourlyTrajectory(hourly, '2026-12-03T11:30', 24);
    expect(points).toHaveLength(3);
    expect(points[0]).toMatchObject({ hourLabel: 'Now', temp: 28, precipProb: 10 });
    expect(points[2]).toMatchObject({ hourLabel: '1p', temp: 31, precipProb: 40 });
  });

  it('formats forecast day index 0 as Today', () => {
    expect(formatForecastDay('2026-12-03', 0)).toBe('Today');
  });
});

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import RootApp from '../App';

vi.mock('../components/MapStage', () => ({
  MapStage: ({ savedPlaces, selected, onSelectPlace, onInspectPoint }) => (
    <div data-testid="mock-map-stage">
      <span data-testid="map-selected">{selected?.name ?? 'none'}</span>
      {savedPlaces.map((place) => (
        <button
          key={place.name}
          type="button"
          onClick={() => onSelectPlace(place)}
        >
          Pin: {place.name}
        </button>
      ))}
      <button
        type="button"
        onClick={() =>
          onInspectPoint({
            name: 'Pinned coordinates',
            region: '35.68°N, 139.65°E',
            country: '',
            lat: 35.6762,
            lon: 139.6503,
            isProbe: true,
          })
        }
      >
        Click Map Probe
      </button>
    </div>
  ),
}));

vi.mock('../components/WeatherAtmosphere', () => ({
  WeatherAtmosphere: ({ mood, enabled }) => (
    <div data-testid="mock-atmosphere" data-mood={mood} data-enabled={String(enabled)} />
  ),
}));

function buildForecastPayload(temp = 30, unit = 'celsius') {
  const isF = unit === 'fahrenheit';
  const offset = isF ? 50 : 0;
  return {
    timezone_abbreviation: 'PST',
    current: {
      time: '2026-12-03T12:00',
      temperature_2m: temp,
      relative_humidity_2m: 68,
      apparent_temperature: temp + 3,
      is_day: 1,
      precipitation: 0,
      weather_code: 1,
      cloud_cover: 15,
      surface_pressure: 1012,
      wind_speed_10m: 14,
      wind_direction_10m: 45,
      wind_gusts_10m: 22,
      uv_index: 6.5,
    },
    hourly: {
      time: Array.from({ length: 24 }, (_, idx) => {
        const hour = String((12 + idx) % 24).padStart(2, '0');
        const day = idx < 12 ? '2026-12-03' : '2026-12-04';
        return `${day}T${hour}:00`;
      }),
      temperature_2m: Array.from({ length: 24 }, (_, idx) => temp - 2 + (idx % 5)),
      precipitation_probability: Array.from({ length: 24 }, (_, idx) => (idx % 2 === 0 ? 10 : 25)),
      weather_code: Array.from({ length: 24 }, () => 1),
      is_day: Array.from({ length: 24 }, () => 1),
    },
    daily: {
      time: [
        '2026-12-03',
        '2026-12-04',
        '2026-12-05',
        '2026-12-06',
        '2026-12-07',
        '2026-12-08',
        '2026-12-09',
      ],
      weather_code: [1, 2, 61, 3, 0, 2, 95],
      temperature_2m_max: [32, 31, 29, 30, 33, 32, 30].map((v) => v + offset),
      temperature_2m_min: [24, 24, 23, 24, 25, 24, 23].map((v) => v + offset),
      precipitation_probability_max: [10, 20, 80, 30, 5, 15, 90],
      uv_index_max: [7, 7, 5, 6, 8, 8, 6],
      sunrise: Array.from({ length: 7 }, () => '2026-12-03T06:06'),
      sunset: Array.from({ length: 7 }, () => '2026-12-03T17:27'),
    },
  };
}

describe('Worldwide Weather App', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('loads default Manila forecast, toggles °F, and displays hourly + 7-day outlook', async () => {
    const fetchMock = vi.fn(async (url) => {
      const parsed = new URL(url);
      const unit = parsed.searchParams.get('temperature_unit');
      return {
        ok: true,
        json: async () => buildForecastPayload(unit === 'fahrenheit' ? 86 : 30, unit),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    const user = userEvent.setup();
    render(<RootApp />);

    expect(await screen.findByText('30')).toBeInTheDocument();
    expect(screen.getAllByText('Mainly clear').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('24-hour trajectory')).toBeInTheDocument();
    expect(screen.getByText('7-day outlook')).toBeInTheDocument();
    expect(screen.getByText('NE')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '°F' }));
    expect(await screen.findByText('86')).toBeInTheDocument();
  });

  it('searches worldwide places, adds selection, and allows removing stations', async () => {
    const fetchMock = vi.fn(async (url) => {
      if (url.includes('geocoding-api.open-meteo.com')) {
        return {
          ok: true,
          json: async () => ({
            results: [
              {
                id: 1850147,
                name: 'Tokyo',
                admin1: 'Tokyo',
                country: 'Japan',
                latitude: 35.6895,
                longitude: 139.6917,
              },
            ],
          }),
        };
      }
      return {
        ok: true,
        json: async () => buildForecastPayload(18, 'celsius'),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    const user = userEvent.setup();
    render(<RootApp />);

    const input = screen.getByLabelText('Search anywhere in the world');
    await user.type(input, 'Tokyo');
    await user.click(screen.getByRole('button', { name: 'Search locations' }));

    const resultBtn = await screen.findByRole('button', { name: /Tokyo/i });
    await user.click(resultBtn);

    await waitFor(() => {
      expect(screen.getByTestId('map-selected')).toHaveTextContent('Tokyo');
    });

    await user.click(screen.getByRole('button', { name: 'Remove Tokyo' }));
    expect(screen.queryByRole('button', { name: 'Remove Tokyo' })).not.toBeInTheDocument();
  });

  it('allows inspecting a clicked map probe and saving it as a station', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => buildForecastPayload(22, 'celsius'),
    }));
    vi.stubGlobal('fetch', fetchMock);

    const user = userEvent.setup();
    render(<RootApp />);

    await user.click(screen.getByRole('button', { name: 'Click Map Probe' }));
    expect(await screen.findByRole('heading', { name: 'Pinned coordinates' })).toBeInTheDocument();

    const saveBtn = screen.getByRole('button', { name: 'Save station' });
    await user.click(saveBtn);

    expect(screen.getByText('Saved')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove Pinned coordinates' })).toBeInTheDocument();
  });

  it('handles forecast failures with retry recovery', async () => {
    let attempts = 0;
    const fetchMock = vi.fn(async () => {
      attempts += 1;
      if (attempts === 1) {
        return { ok: false, json: async () => ({ reason: 'Temporary outage' }) };
      }
      return { ok: true, json: async () => buildForecastPayload(27, 'celsius') };
    });
    vi.stubGlobal('fetch', fetchMock);

    const user = userEvent.setup();
    render(<RootApp />);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/Forecast unavailable/i);

    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('27')).toBeInTheDocument();
  });
});

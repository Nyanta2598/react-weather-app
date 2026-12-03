import { useMemo } from 'react';
import { formatForecastDay, formatValue, getCondition } from '../lib/weather';
import { WeatherGlyph } from './WeatherGlyph';

export function DailyForecast({ daily, currentTemp, cardRef }) {
  const rows = useMemo(() => {
    if (!daily?.time?.length) return [];
    const highs = daily.temperature_2m_max.filter(Number.isFinite);
    const lows = daily.temperature_2m_min.filter(Number.isFinite);
    const weekMin = lows.length ? Math.min(...lows) : 0;
    const weekMax = highs.length ? Math.max(...highs) : 1;
    const weekSpan = Math.max(1, weekMax - weekMin);

    return daily.time.map((day, index) => {
      const hi = daily.temperature_2m_max[index];
      const lo = daily.temperature_2m_min[index];
      const precip = daily.precipitation_probability_max?.[index];
      const cond = getCondition(daily.weather_code[index], true);

      const leftPct = Number.isFinite(lo) ? ((lo - weekMin) / weekSpan) * 100 : 0;
      const rightPct = Number.isFinite(hi) ? ((hi - weekMin) / weekSpan) * 100 : 100;
      const widthPct = Math.max(6, rightPct - leftPct);

      const nowPct =
        index === 0 && Number.isFinite(currentTemp)
          ? Math.max(0, Math.min(100, ((currentTemp - weekMin) / weekSpan) * 100))
          : null;

      return {
        day,
        label: formatForecastDay(day, index),
        cond,
        precip,
        hi,
        lo,
        leftPct,
        widthPct,
        nowPct,
      };
    });
  }, [daily, currentTemp]);

  if (!rows.length) return null;

  return (
    <section
      ref={cardRef}
      className="glass-surface lamp-card forecast-card"
      aria-label="7-day forecast"
    >
      <span className="lamp" aria-hidden="true" />
      <div className="card-header-row">
        <h2>7-day outlook</h2>
        <span className="card-meta">Rain · Range</span>
      </div>

      <div className="forecast-list">
        {rows.map((row) => (
          <div className="forecast-row" key={row.day}>
            <span className="forecast-day">{row.label}</span>
            <span className="forecast-glyph" title={row.cond.description}>
              <WeatherGlyph kind={row.cond.kind} size={22} label={row.cond.description} />
            </span>
            <span className="forecast-condition">{row.cond.description}</span>
            <span className="forecast-precip">
              {row.precip == null ? '—' : `${row.precip}%`}
            </span>
            <div className="forecast-range-group">
              <span className="forecast-lo">{formatValue(row.lo)}°</span>
              <div className="thermal-track" aria-hidden="true">
                <div
                  className="thermal-fill"
                  style={{
                    left: `${row.leftPct.toFixed(1)}%`,
                    width: `${row.widthPct.toFixed(1)}%`,
                  }}
                />
                {row.nowPct != null && (
                  <span
                    className="thermal-now-dot"
                    style={{ left: `${row.nowPct.toFixed(1)}%` }}
                  />
                )}
              </div>
              <strong className="forecast-hi">{formatValue(row.hi)}°</strong>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

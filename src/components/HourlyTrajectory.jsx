import { useMemo } from 'react';
import { extractHourlyTrajectory, formatValue, getCondition } from '../lib/weather';
import { WeatherGlyph } from './WeatherGlyph';

export function HourlyTrajectory({ hourly, currentIso, cardRef }) {
  const points = useMemo(
    () => extractHourlyTrajectory(hourly, currentIso, 24),
    [hourly, currentIso]
  );

  const stops = useMemo(() => {
    if (!points.length) return [];
    const sampled = [];
    for (let i = 0; i < points.length; i += 3) {
      sampled.push(points[i]);
    }
    return sampled.slice(0, 8);
  }, [points]);

  const sparkline = useMemo(() => {
    if (points.length < 2) return null;
    const width = 360;
    const height = 64;
    const padX = 8;
    const padY = 12;
    const temps = points.map((p) => p.temp).filter(Number.isFinite);
    if (temps.length < 2) return null;

    const min = Math.min(...temps);
    const max = Math.max(...temps);
    const span = Math.max(1, max - min);

    const coords = points.map((point, index) => {
      const x = padX + (index / (points.length - 1)) * (width - padX * 2);
      const y = height - padY - ((point.temp - min) / span) * (height - padY * 2);
      return { x, y };
    });

    const linePath = coords
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');
    const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${height} L ${coords[0].x.toFixed(1)} ${height} Z`;

    return { width, height, linePath, areaPath, start: coords[0], min, max };
  }, [points]);

  if (!stops.length) return null;

  return (
    <section
      ref={cardRef}
      className="glass-surface lamp-card hourly-card"
      aria-label="24-hour trajectory"
    >
      <span className="lamp" aria-hidden="true" />
      <div className="card-header-row">
        <h2>24-hour trajectory</h2>
        {sparkline && (
          <span className="card-meta">
            {formatValue(sparkline.min)}° – {formatValue(sparkline.max)}°
          </span>
        )}
      </div>

      {sparkline && (
        <div className="sparkline-wrap" aria-hidden="true">
          <svg
            viewBox={`0 0 ${sparkline.width} ${sparkline.height}`}
            preserveAspectRatio="none"
            className="sparkline-svg"
          >
            <defs>
              <linearGradient id="tempAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(147, 197, 253, 0.28)" />
                <stop offset="100%" stopColor="rgba(147, 197, 253, 0)" />
              </linearGradient>
            </defs>
            <path d={sparkline.areaPath} fill="url(#tempAreaGrad)" />
            <path
              d={sparkline.linePath}
              fill="none"
              stroke="rgba(191, 219, 254, 0.85)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle
              cx={sparkline.start.x}
              cy={sparkline.start.y}
              r="3.2"
              fill="#f8fafc"
              stroke="rgba(96, 165, 250, 0.9)"
              strokeWidth="1.8"
            />
          </svg>
        </div>
      )}

      <div className="hourly-strip">
        {stops.map((stop) => {
          const cond = getCondition(stop.code, stop.isDay);
          return (
            <div className="hourly-stop" key={stop.time}>
              <span className="hourly-time">{stop.hourLabel}</span>
              <WeatherGlyph kind={cond.kind} size={22} />
              <span className="hourly-temp">{formatValue(stop.temp)}°</span>
              <span className="hourly-precip">
                {stop.precipProb > 0 ? `${stop.precipProb}%` : '·'}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

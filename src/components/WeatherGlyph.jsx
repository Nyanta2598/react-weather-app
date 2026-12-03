import { useId } from 'react';

export function WeatherGlyph({ kind = 'clear-day', size = 64, label, className = '' }) {
  const uid = useId().replace(/:/g, '');
  const sunId = `sun-${uid}`;
  const cloudId = `cloud-${uid}`;
  const rainId = `rain-${uid}`;
  const moonId = `moon-${uid}`;
  const boltId = `bolt-${uid}`;

  const ariaProps = label
    ? { role: 'img', 'aria-label': label }
    : { 'aria-hidden': 'true' };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      {...ariaProps}
    >
      <defs>
        <radialGradient id={sunId} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="55%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#f59e0b" />
        </radialGradient>
        <linearGradient id={moonId} x1="16" y1="12" x2="48" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f1f5f9" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
        <linearGradient id={cloudId} x1="18" y1="22" x2="46" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f8fafc" stopOpacity="0.96" />
          <stop offset="65%" stopColor="#cbd5e1" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#94a3b8" stopOpacity="0.78" />
        </linearGradient>
        <linearGradient id={rainId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#93c5fd" />
          <stop offset="100%" stopColor="#3b82f6" />
        </linearGradient>
        <linearGradient id={boltId} x1="28" y1="36" x2="36" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>

      {kind === 'clear-day' && (
        <g>
          <circle cx="32" cy="32" r="13" fill={`url(#${sunId})`} />
          <g stroke="#fde68a" strokeWidth="2.4" strokeLinecap="round" opacity="0.85">
            <line x1="32" y1="9" x2="32" y2="14" />
            <line x1="32" y1="50" x2="32" y2="55" />
            <line x1="9" y1="32" x2="14" y2="32" />
            <line x1="50" y1="32" x2="55" y2="32" />
            <line x1="15.7" y1="15.7" x2="19.3" y2="19.3" />
            <line x1="44.7" y1="44.7" x2="48.3" y2="48.3" />
            <line x1="48.3" y1="15.7" x2="44.7" y2="19.3" />
            <line x1="19.3" y1="44.7" x2="15.7" y2="48.3" />
          </g>
        </g>
      )}

      {kind === 'clear-night' && (
        <g>
          <path
            d="M38.5 14.5A17.5 17.5 0 1 0 49.5 41a14 14 0 1 1-11-26.5Z"
            fill={`url(#${moonId})`}
          />
          <circle cx="46" cy="18" r="1.6" fill="#e2e8f0" opacity="0.9" />
          <circle cx="51" cy="26" r="1.1" fill="#cbd5e1" opacity="0.7" />
          <circle cx="21" cy="16" r="1.1" fill="#cbd5e1" opacity="0.55" />
        </g>
      )}

      {kind === 'partly-cloudy-day' && (
        <g>
          <circle cx="41" cy="23" r="9.5" fill={`url(#${sunId})`} />
          <g stroke="#fde68a" strokeWidth="2" strokeLinecap="round" opacity="0.78">
            <line x1="41" y1="8.5" x2="41" y2="11.5" />
            <line x1="52.5" y1="23" x2="55.5" y2="23" />
            <line x1="49.5" y1="14.5" x2="51.6" y2="12.4" />
            <line x1="32.5" y1="14.5" x2="30.4" y2="12.4" />
          </g>
          <CloudShape fill={`url(#${cloudId})`} />
        </g>
      )}

      {kind === 'partly-cloudy-night' && (
        <g>
          <path
            d="M42.5 13A11 11 0 1 0 50.5 30.5a8.8 8.8 0 1 1-8-17.5Z"
            fill={`url(#${moonId})`}
          />
          <CloudShape fill={`url(#${cloudId})`} />
        </g>
      )}

      {kind === 'cloudy' && (
        <g>
          <path
            d="M24 38h23a8.5 8.5 0 0 0 1.4-16.9A11.5 11.5 0 0 0 26 23.2 8 8 0 0 0 24 38Z"
            fill="#64748b"
            opacity="0.45"
          />
          <CloudShape fill={`url(#${cloudId})`} />
        </g>
      )}

      {kind === 'fog' && (
        <g>
          <CloudShape fill={`url(#${cloudId})`} yOffset={-4} />
          <g stroke="#cbd5e1" strokeWidth="2.6" strokeLinecap="round" opacity="0.72">
            <line x1="15" y1="44" x2="49" y2="44" />
            <line x1="19" y1="50" x2="45" y2="50" opacity="0.6" />
            <line x1="23" y1="56" x2="41" y2="56" opacity="0.4" />
          </g>
        </g>
      )}

      {(kind === 'drizzle' || kind === 'rain') && (
        <g>
          <CloudShape fill={`url(#${cloudId})`} yOffset={-5} />
          <g stroke={`url(#${rainId})`} strokeWidth="2.6" strokeLinecap="round">
            <line x1="23" y1="44" x2="20" y2={kind === 'rain' ? '54' : '50'} />
            <line x1="33" y1="44" x2="30" y2={kind === 'rain' ? '56' : '52'} />
            <line x1="43" y1="44" x2="40" y2={kind === 'rain' ? '54' : '50'} />
          </g>
        </g>
      )}

      {kind === 'snow' && (
        <g>
          <CloudShape fill={`url(#${cloudId})`} yOffset={-5} />
          <g fill="#e0f2fe">
            <circle cx="22" cy="48" r="2.2" />
            <circle cx="32" cy="53" r="2.4" />
            <circle cx="42" cy="48" r="2.2" />
            <circle cx="27" cy="56" r="1.6" opacity="0.7" />
            <circle cx="37" cy="56" r="1.6" opacity="0.7" />
          </g>
        </g>
      )}

      {kind === 'storm' && (
        <g>
          <CloudShape fill={`url(#${cloudId})`} yOffset={-6} />
          <path
            d="M34 38 26.5 49h6.2L29.5 58l10-12.5h-6.2L34 38Z"
            fill={`url(#${boltId})`}
          />
          <line
            x1="20"
            y1="44"
            x2="17.5"
            y2="52"
            stroke={`url(#${rainId})`}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <line
            x1="44"
            y1="44"
            x2="41.5"
            y2="52"
            stroke={`url(#${rainId})`}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>
      )}
    </svg>
  );
}

function CloudShape({ fill, yOffset = 0 }) {
  return (
    <path
      transform={yOffset ? `translate(0 ${yOffset})` : undefined}
      d="M21 45h23.5a9.5 9.5 0 0 0 1.4-18.9A13 13 0 0 0 21 24.5a10 10 0 0 0 0 20.5Z"
      fill={fill}
    />
  );
}

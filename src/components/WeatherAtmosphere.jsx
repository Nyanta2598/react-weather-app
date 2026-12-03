import { useEffect, useRef } from 'react';

const MOOD_PALETTES = {
  'clear-day': {
    folds: ['rgba(251, 191, 36, 0.14)', 'rgba(96, 165, 250, 0.12)', 'rgba(253, 224, 71, 0.08)'],
    bloom: 'rgba(251, 191, 36, 0.13)',
    bloomOrigin: [0.78, 0.18],
  },
  'clear-night': {
    folds: ['rgba(99, 102, 241, 0.14)', 'rgba(56, 189, 248, 0.10)', 'rgba(148, 163, 184, 0.07)'],
    bloom: 'rgba(99, 102, 241, 0.14)',
    bloomOrigin: [0.82, 0.22],
  },
  cloudy: {
    folds: ['rgba(148, 163, 184, 0.12)', 'rgba(100, 116, 139, 0.10)', 'rgba(191, 219, 254, 0.06)'],
    bloom: 'rgba(148, 163, 184, 0.11)',
    bloomOrigin: [0.74, 0.28],
  },
  fog: {
    folds: ['rgba(203, 213, 225, 0.15)', 'rgba(148, 163, 184, 0.11)', 'rgba(226, 232, 240, 0.08)'],
    bloom: 'rgba(203, 213, 225, 0.12)',
    bloomOrigin: [0.68, 0.72],
  },
  rain: {
    folds: ['rgba(59, 130, 246, 0.16)', 'rgba(56, 189, 248, 0.11)', 'rgba(148, 163, 184, 0.08)'],
    bloom: 'rgba(59, 130, 246, 0.14)',
    bloomOrigin: [0.8, 0.78],
  },
  storm: {
    folds: ['rgba(99, 102, 241, 0.17)', 'rgba(56, 189, 248, 0.13)', 'rgba(196, 181, 253, 0.07)'],
    bloom: 'rgba(79, 70, 229, 0.16)',
    bloomOrigin: [0.76, 0.3],
  },
  snow: {
    folds: ['rgba(224, 242, 254, 0.16)', 'rgba(147, 197, 253, 0.12)', 'rgba(241, 245, 249, 0.08)'],
    bloom: 'rgba(186, 230, 253, 0.14)',
    bloomOrigin: [0.75, 0.24],
  },
};

export function WeatherAtmosphere({ mood = 'clear-night', windSpeed = 8, enabled = true }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const context = canvas.getContext('2d');
    if (!context) return undefined;

    const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0;
    let height = 0;
    let frameId = 0;
    let lastTime = performance.now();
    let stormPulse = 0;
    let nextStrikeAt = performance.now() + 3400;

    const palette = MOOD_PALETTES[mood] || MOOD_PALETTES['clear-night'];
    const isRain = mood === 'rain' || mood === 'storm';
    const isStorm = mood === 'storm';
    const isSnow = mood === 'snow';
    const isNightStars = mood === 'clear-night';

    const dropCount = isStorm ? 85 : isRain ? 55 : isSnow ? 52 : isNightStars ? 38 : 0;
    const particles = Array.from({ length: dropCount }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      depth: 0.45 + Math.random() * 0.65,
      phase: i * 0.73 + Math.random() * Math.PI,
      length: isRain ? 12 + Math.random() * 16 : 1.2 + Math.random() * 2.2,
    }));

    const folds = [
      { x: 0.22, width: 0.28, speed: 0.00018, phase: 0.2, color: palette.folds[0] },
      { x: 0.56, width: 0.34, speed: 0.00014, phase: 1.9, color: palette.folds[1] },
      { x: 0.82, width: 0.26, speed: 0.00021, phase: 3.4, color: palette.folds[2] },
    ];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const animated = enabled && !reduceMotionQuery.matches && !document.hidden;

      context.clearRect(0, 0, width, height);

      // Restrained drifting vertical light curtains (screen blend)
      context.save();
      context.globalCompositeOperation = 'screen';

      for (const fold of folds) {
        const sway = animated ? Math.sin(now * fold.speed + fold.phase) * width * 0.045 : 0;
        const cx = fold.x * width + sway;
        const halfW = fold.width * width;

        // Elliptical soft glow fades smoothly to zero on all sides with no hard bounding edges.
        context.save();
        context.translate(cx, height * 0.5);
        context.scale(1, 2.2);
        const ellipticalMask = context.createRadialGradient(0, 0, 0, 0, 0, halfW);
        ellipticalMask.addColorStop(0, fold.color);
        ellipticalMask.addColorStop(0.55, fold.color.replace(/[\d.]+\)$/, '0.04)'));
        ellipticalMask.addColorStop(1, 'rgba(0, 0, 0, 0)');
        context.fillStyle = ellipticalMask;
        context.beginPath();
        context.arc(0, 0, halfW, 0, Math.PI * 2);
        context.fill();
        context.restore();
      }

      // Corner atmospheric bloom
      const [bx, by] = palette.bloomOrigin;
      const bloomRadius = Math.max(width, height) * 0.52;
      const bloom = context.createRadialGradient(
        width * bx,
        height * by,
        0,
        width * bx,
        height * by,
        bloomRadius
      );
      bloom.addColorStop(0, palette.bloom);
      bloom.addColorStop(1, 'rgba(0, 0, 0, 0)');
      context.fillStyle = bloom;
      context.fillRect(0, 0, width, height);

      // Storm pulse strictly beneath UI glass (capped under 0.11 opacity)
      if (isStorm && animated) {
        if (now >= nextStrikeAt) {
          stormPulse = 0.65 + Math.random() * 0.35;
          nextStrikeAt = now + 4500 + Math.random() * 7500;
        }
        if (stormPulse > 0.01) {
          stormPulse *= Math.exp(-dt / 0.12);
          context.fillStyle = `rgba(219, 234, 254, ${(stormPulse * 0.1).toFixed(3)})`;
          context.fillRect(0, 0, width, height);
        }
      }

      context.restore();

      // Weather particles
      if (particles.length > 0 && enabled) {
        const clampedWind = Math.min(45, Math.max(2, Number(windSpeed) || 8));
        const speedNorm = isStorm ? 1.35 : 1;
        const slantFactor = (clampedWind / 26) * (speedNorm * speedNorm) * 0.28;

        if (isRain) {
          context.strokeStyle = isStorm
            ? 'rgba(191, 219, 254, 0.24)'
            : 'rgba(147, 197, 253, 0.20)';
          context.lineWidth = 1;
          context.beginPath();

          for (const p of particles) {
            if (animated) {
              p.y += dt * (0.52 * speedNorm) * p.depth;
              p.x += dt * slantFactor * p.depth;
              if (p.y > 1.05) {
                p.y = -0.05;
                p.x = Math.random();
              }
              if (p.x > 1.05) p.x -= 1.1;
            }
            const px = p.x * width;
            const py = p.y * height;
            const dx = p.length * slantFactor * 1.4;
            const dy = p.length * p.depth;
            context.moveTo(px, py);
            context.lineTo(px + dx, py + dy);
          }
          context.stroke();
        } else if (isSnow) {
          context.fillStyle = 'rgba(226, 232, 240, 0.42)';
          for (const p of particles) {
            if (animated) {
              p.y += dt * 0.08 * p.depth;
              p.x += Math.sin(now * 0.001 + p.phase) * dt * 0.018 + dt * slantFactor * 0.15;
              if (p.y > 1.04) {
                p.y = -0.04;
                p.x = Math.random();
              }
              if (p.x > 1.04) p.x -= 1.08;
              if (p.x < -0.04) p.x += 1.08;
            }
            context.beginPath();
            context.arc(p.x * width, p.y * height, p.length * p.depth * 0.7, 0, Math.PI * 2);
            context.fill();
          }
        } else if (isNightStars) {
          for (const p of particles) {
            const twinkle = animated ? 0.35 + 0.45 * Math.sin(now * 0.0014 + p.phase) : 0.45;
            context.fillStyle = `rgba(226, 232, 240, ${(twinkle * 0.5).toFixed(3)})`;
            context.beginPath();
            context.arc(p.x * width, p.y * height * 0.58, p.length * 0.45, 0, Math.PI * 2);
            context.fill();
          }
        }
      }

      if (animated) {
        frameId = window.requestAnimationFrame(drawFrame);
      }
    };

    const startOrStop = () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
      lastTime = performance.now();
      drawFrame(lastTime);
    };

    resize();
    startOrStop();

    const resizeObserver = new ResizeObserver(() => {
      resize();
      startOrStop();
    });
    resizeObserver.observe(canvas);
    document.addEventListener('visibilitychange', startOrStop);
    reduceMotionQuery.addEventListener('change', startOrStop);

    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', startOrStop);
      reduceMotionQuery.removeEventListener('change', startOrStop);
    };
  }, [mood, windSpeed, enabled]);

  return (
    <canvas
      ref={canvasRef}
      className="weather-atmosphere"
      aria-hidden="true"
    />
  );
}

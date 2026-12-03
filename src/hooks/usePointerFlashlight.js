import { useCallback, useEffect, useRef } from 'react';

const FLASHLIGHT_RADIUS = 260;

export function usePointerFlashlight() {
  const registeredCards = useRef(new Set());
  const visibleCards = useRef(new Set());
  const observerRef = useRef(null);
  const resizeObserverRef = useRef(null);
  const schedulePaintRef = useRef(() => {});

  useEffect(() => {
    const capable = window.matchMedia(
      '(hover: hover) and (pointer: fine) and (forced-colors: none)'
    );
    let pointer = null;
    let frameId = 0;

    const paint = () => {
      frameId = 0;
      const entries = [];
      for (const card of visibleCards.current) {
        if (card.isConnected) {
          entries.push([card, card.getBoundingClientRect()]);
        }
      }

      for (const [card, rect] of entries) {
        const x = pointer ? pointer.x - rect.left : 0;
        const y = pointer ? pointer.y - rect.top : 0;
        const dx = Math.max(0, -x, x - rect.width);
        const dy = Math.max(0, -y, y - rect.height);
        const near = Boolean(pointer && capable.matches && Math.hypot(dx, dy) < FLASHLIGHT_RADIUS);

        if (near) {
          card.style.setProperty('--lamp-x', `${x}px`);
          card.style.setProperty('--lamp-y', `${y}px`);
        }
        card.classList.toggle('lamp-near', near);
      }
    };

    const schedule = () => {
      if (!frameId) {
        frameId = window.requestAnimationFrame(paint);
      }
    };
    schedulePaintRef.current = schedule;

    const clear = () => {
      pointer = null;
      schedule();
    };

    const intersectionObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          visibleCards.current.add(entry.target);
        } else {
          visibleCards.current.delete(entry.target);
          entry.target.classList.remove('lamp-near');
        }
      }
      schedule();
    });

    const resizeObserver = new ResizeObserver(schedule);
    observerRef.current = intersectionObserver;
    resizeObserverRef.current = resizeObserver;

    for (const card of registeredCards.current) {
      intersectionObserver.observe(card);
      resizeObserver.observe(card);
    }

    const handlePointerMove = (event) => {
      if (event.pointerType === 'touch' || !capable.matches) {
        if (pointer) clear();
        return;
      }
      pointer = { x: event.clientX, y: event.clientY };
      schedule();
    };

    const handleVisibilityChange = () => {
      if (document.hidden) clear();
    };

    document.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('scroll', schedule, { capture: true, passive: true });
    document.documentElement.addEventListener('pointerleave', clear);
    document.addEventListener('pointercancel', clear);
    window.addEventListener('blur', clear);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    capable.addEventListener('change', clear);

    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      schedulePaintRef.current = () => {};
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      observerRef.current = null;
      resizeObserverRef.current = null;
      document.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('scroll', schedule, { capture: true });
      document.documentElement.removeEventListener('pointerleave', clear);
      document.removeEventListener('pointercancel', clear);
      window.removeEventListener('blur', clear);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      capable.removeEventListener('change', clear);
    };
  }, []);

  const registerCard = useCallback((node) => {
    if (!node) return;
    registeredCards.current.add(node);
    visibleCards.current.add(node);
    observerRef.current?.observe(node);
    resizeObserverRef.current?.observe(node);
    schedulePaintRef.current();

    return () => {
      registeredCards.current.delete(node);
      visibleCards.current.delete(node);
      observerRef.current?.unobserve(node);
      resizeObserverRef.current?.unobserve(node);
    };
  }, []);

  return registerCard;
}

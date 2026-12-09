import React, { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Horizontally scrolls text automatically when it is wider than the available
 * space. The overflow is clipped, so no scrollbar is ever rendered.
 */
export default function AutoScrollText({
  children,
  className = '',
  contentClassName = '',
  title,
  durationPerPixel = 18
}) {
  const containerRef = useRef(null);
  const contentRef = useRef(null);
  const [distance, setDistance] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const measure = useCallback(() => {
    const container = containerRef.current;
    const content = contentRef.current;
    if (!container || !content) return;

    const overflow = Math.max(0, content.scrollWidth - container.clientWidth);
    setDistance(overflow);
  }, []);

  // Re-measure whenever the text or the available width changes.
  useEffect(() => {
    measure();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(measure);
      if (containerRef.current) observer.observe(containerRef.current);
      if (contentRef.current) observer.observe(contentRef.current);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure, children]);

  // Honour the OS "reduce motion" accessibility preference.
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }

    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setPrefersReducedMotion(query.matches);
    update();

    if (typeof query.addEventListener === 'function') {
      query.addEventListener('change', update);
      return () => query.removeEventListener('change', update);
    }
    return undefined;
  }, []);

  const shouldScroll = distance > 0 && !prefersReducedMotion;
  const duration = Math.min(30, Math.max(8, distance / durationPerPixel));

  return (
    <span
      ref={containerRef}
      className={`infraui-auto-scroll block overflow-hidden whitespace-nowrap ${className}`}
      title={title}
    >
      <span
        ref={contentRef}
        className={`infraui-auto-scroll-content inline-block w-max ${contentClassName}`}
        style={
          shouldScroll
            ? {
                '--marquee-distance': `-${distance}px`,
                animation: `infraui-marquee ${duration}s ease-in-out infinite`
              }
            : undefined
        }
      >
        {children}
      </span>
    </span>
  );
}

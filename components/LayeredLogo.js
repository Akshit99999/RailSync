'use client';

import { useEffect, useRef } from 'react';

export default function LayeredLogo({ text, as: Tag = 'h1', className = '' }) {
  const l1Ref = useRef(null);
  const l2Ref = useRef(null);
  const logoRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return undefined;

    let cleanup = () => {};
    let cancelled = false;

    (async () => {
      const { gsap } = await import('gsap');
      if (cancelled) return;

      gsap.fromTo(
        l1Ref.current,
        { x: -18, y: 18, opacity: 0.35 },
        { x: -7, y: 7, opacity: 0.85, duration: 0.8, ease: 'power3.out' }
      );
      gsap.fromTo(
        l2Ref.current,
        { x: 16, y: -16, opacity: 0.2 },
        { x: 6, y: -6, opacity: 0.62, duration: 0.8, ease: 'power3.out', delay: 0.06 }
      );

      const spread = { value: 1 };
      const pointer = { dx: 0, dy: 0 };

      const paint = () => {
        gsap.set(l1Ref.current, {
          x: -7 * spread.value + pointer.dx * 6,
          y: 7 * spread.value + pointer.dy * 5,
        });
        gsap.set(l2Ref.current, {
          x: 6 * spread.value - pointer.dx * 5,
          y: -6 * spread.value - pointer.dy * 4,
        });
      };

      const onMove = (event) => {
        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;
        pointer.dx = (event.clientX - cx) / cx;
        pointer.dy = (event.clientY - cy) / cy;
        paint();
      };

      const onEnter = () => {
        gsap.to(spread, { value: 2.6, duration: 0.4, ease: 'power2.out', onUpdate: paint });
      };
      const onLeave = () => {
        gsap.to(spread, { value: 1, duration: 0.5, ease: 'power2.out', onUpdate: paint });
      };

      const logo = logoRef.current;
      window.addEventListener('pointermove', onMove);
      if (logo) {
        logo.addEventListener('pointerenter', onEnter);
        logo.addEventListener('pointerleave', onLeave);
      }

      cleanup = () => {
        window.removeEventListener('pointermove', onMove);
        if (logo) {
          logo.removeEventListener('pointerenter', onEnter);
          logo.removeEventListener('pointerleave', onLeave);
        }
      };
    })();

    return () => {
      cancelled = true;
      cleanup();
    };
  }, []);

  return (
    <Tag className={`ps-logo${className ? ` ${className}` : ''}`} ref={logoRef}>
      <span className="ps-logo-layer l1" ref={l1Ref} aria-hidden="true">
        {text}
      </span>
      <span className="ps-logo-layer l2" ref={l2Ref} aria-hidden="true">
        {text}
      </span>
      <span className="ps-logo-face">{text}</span>
    </Tag>
  );
}

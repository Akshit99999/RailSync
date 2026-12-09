'use client';

import { useEffect, useRef } from 'react';

/**
 * Global ambient 3D railway corridor rendered behind the UI.
 * Displays perspective broad-gauge rails, streaming sleepers, OHE portals,
 * and distant signal beacons in the ICF Guard Coach color palette.
 */
export default function RailwayScene3D({ variant = 'app' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === 'undefined') return undefined;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let disposed = false;
    let rafId = 0;
    let renderer = null;
    let themeObserver = null;
    let resizeHandler = null;

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const scrollState = { lastY: window.scrollY, boost: 0 };

    const onPointerMove = (e) => {
      if (!window.matchMedia('(pointer: fine)').matches) return;
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    const onScroll = () => {
      const dy = Math.abs(window.scrollY - scrollState.lastY);
      scrollState.lastY = window.scrollY;
      scrollState.boost = Math.min(0.45, scrollState.boost + dy * 0.0022);
    };

    const onResize = () => {
      if (!renderer || disposed) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h, false);
    };

    const init = async () => {
      try {
        const THREE = await import('three');
        if (disposed) return;

        const w = window.innerWidth;
        const h = window.innerHeight;

        renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: true,
          alpha: true,
          powerPreference: 'low-power',
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(w, h, false);

        const scene = new THREE.Scene();
        const isDarkNow = () =>
          document.documentElement.classList.contains('dark');

        scene.fog = new THREE.FogExp2(isDarkNow() ? 0x070d16 : 0xf1f4f8, 0.022);

        const camera = new THREE.PerspectiveCamera(52, w / h, 0.2, 160);
        camera.position.set(0, 2.5, 8);
        camera.lookAt(0, 0.8, -32);

        const world = new THREE.Group();
        scene.add(world);

        // Twin perspective steel rails stretching to the horizon
        const railGeo = new THREE.BoxGeometry(0.08, 0.07, 130);
        const railMat = new THREE.MeshBasicMaterial({
          color: isDarkNow() ? 0x5ba8d0 : 0x1e4a7a,
          transparent: true,
          opacity: isDarkNow() ? 0.36 : 0.16,
        });

        const leftRail = new THREE.Mesh(railGeo, railMat);
        leftRail.position.set(-1.35, -1.2, -52);
        world.add(leftRail);

        const rightRail = new THREE.Mesh(railGeo, railMat);
        rightRail.position.set(1.35, -1.2, -52);
        world.add(rightRail);

        // Streaming concrete sleepers
        const sleeperCount = 44;
        const sleeperSpan = 120;
        const sleeperGeo = new THREE.BoxGeometry(3.4, 0.05, 0.22);
        const sleeperMat = new THREE.MeshBasicMaterial({
          color: isDarkNow() ? 0x26486e : 0x91a7be,
          transparent: true,
          opacity: isDarkNow() ? 0.28 : 0.14,
        });
        const sleepers = [];
        for (let i = 0; i < sleeperCount; i++) {
          const m = new THREE.Mesh(sleeperGeo, sleeperMat);
          m.position.set(0, -1.24, 6 - (i / sleeperCount) * sleeperSpan);
          world.add(m);
          sleepers.push(m);
        }

        // Overhead 25kV OHE gantry portals receding into distance
        const gantryCount = 10;
        const gantryMat = new THREE.MeshBasicMaterial({
          color: isDarkNow() ? 0x2b5584 : 0x62809e,
          transparent: true,
          opacity: isDarkNow() ? 0.22 : 0.1,
        });
        const gantries = [];
        const gantrySpan = 120;
        for (let i = 0; i < gantryCount; i++) {
          const g = new THREE.Group();
          const postL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 5.2, 0.06), gantryMat);
          postL.position.set(-2.5, 1.35, 0);
          const postR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 5.2, 0.06), gantryMat);
          postR.position.set(2.5, 1.35, 0);
          const beam = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.05, 0.05), gantryMat);
          beam.position.set(0, 3.85, 0);

          // Tiny yellow signal indicator on right mast
          const beacon = new THREE.Mesh(
            new THREE.SphereGeometry(0.055, 8, 8),
            new THREE.MeshBasicMaterial({
              color: i % 3 === 0 ? 0xf2bf18 : 0x6cb4d4,
              transparent: true,
              opacity: isDarkNow() ? 0.72 : 0.35,
            })
          );
          beacon.position.set(2.38, 2.75, 0.05);

          g.add(postL, postR, beam, beacon);
          g.position.set(0, 0, 4 - (i / gantryCount) * gantrySpan);
          world.add(g);
          gantries.push(g);
        }

        // Subtle floating 3D dust / signal particles in ICF Blue & Yellow
        const particleCount = 70;
        const positions = new Float32Array(particleCount * 3);
        for (let i = 0; i < particleCount; i++) {
          positions[i * 3] = (Math.random() - 0.5) * 18;
          positions[i * 3 + 1] = Math.random() * 7 - 1;
          positions[i * 3 + 2] = -Math.random() * 90;
        }
        const partGeo = new THREE.BufferGeometry();
        partGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const partMat = new THREE.PointsMaterial({
          color: isDarkNow() ? 0xf2bf18 : 0x174578,
          size: 0.08,
          transparent: true,
          opacity: isDarkNow() ? 0.45 : 0.18,
        });
        const particles = new THREE.Points(partGeo, partMat);
        world.add(particles);

        const syncTheme = () => {
          const dark = isDarkNow();
          scene.fog.color.setHex(dark ? 0x070d16 : 0xf1f4f8);
          railMat.color.setHex(dark ? 0x5ba8d0 : 0x1e4a7a);
          railMat.opacity = dark ? 0.36 : 0.16;
          sleeperMat.color.setHex(dark ? 0x26486e : 0x91a7be);
          sleeperMat.opacity = dark ? 0.28 : 0.14;
          gantryMat.color.setHex(dark ? 0x2b5584 : 0x62809e);
          gantryMat.opacity = dark ? 0.22 : 0.1;
          partMat.color.setHex(dark ? 0xf2bf18 : 0x174578);
          partMat.opacity = dark ? 0.45 : 0.18;
        };

        themeObserver = new MutationObserver(syncTheme);
        themeObserver.observe(document.documentElement, {
          attributes: true,
          attributeFilter: ['class'],
        });

        resizeHandler = () => {
          onResize();
          camera.aspect = window.innerWidth / window.innerHeight;
          camera.updateProjectionMatrix();
        };

        window.addEventListener('pointermove', onPointerMove, { passive: true });
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', resizeHandler);

        const animate = () => {
          if (disposed) return;

          // Skip GPU work while the tab is hidden or 3D depth is switched off.
          const isFlat = document.documentElement.getAttribute('data-rail-3d') === 'flat';
          if (isFlat || document.hidden) {
            rafId = window.setTimeout(animate, 300);
            return;
          }

          rafId = window.requestAnimationFrame(animate);

          pointer.x += (pointer.tx - pointer.x) * 0.05;
          pointer.y += (pointer.ty - pointer.y) * 0.05;
          scrollState.boost *= 0.92;

          camera.position.x = pointer.x * 1.1;
          camera.position.y = 2.5 - pointer.y * 0.45;
          camera.lookAt(pointer.x * 0.35, 0.7 - pointer.y * 0.25, -32);

          if (!reduceMotion) {
            const speed = 0.22 + scrollState.boost;
            for (const s of sleepers) {
              s.position.z += speed;
              if (s.position.z > 8) s.position.z -= sleeperSpan;
            }
            for (const g of gantries) {
              g.position.z += speed;
              if (g.position.z > 8) g.position.z -= gantrySpan;
            }
            particles.rotation.z += 0.0004;
          }

          renderer.render(scene, camera);
        };

        if (reduceMotion) {
          renderer.render(scene, camera);
        } else {
          animate();
        }
      } catch {
        // Gracefully ignore if WebGL is disabled
      }
    };

    init();

    return () => {
      disposed = true;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        window.clearTimeout(rafId);
      }
      if (themeObserver) themeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      if (resizeHandler) window.removeEventListener('resize', resizeHandler);
      if (renderer) {
        renderer.dispose();
        renderer.forceContextLoss();
      }
    };
  }, [variant]);

  return (
    <canvas
      ref={canvasRef}
      className={`rail-scene-3d${variant === 'hero' ? ' is-hero' : ''}`}
      aria-hidden="true"
    />
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Eye,
  Lightbulb,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { playRailwayChime } from '@/lib/audio-chime';

const CAMERA_PRESETS = [
  {
    id: 'exterior',
    label: 'Exterior',
    pos: [5.45, 1.82, 4.85],
    target: [0, 0.88, -0.15],
  },
  {
    id: 'tail',
    label: "Tail 'X'",
    pos: [2.1, 1.55, -5.1],
    target: [0, 0.95, -1.6],
  },
  {
    id: 'cabin',
    label: 'Guard Cabin',
    pos: [1.85, 1.26, 2.25],
    target: [0, 1.02, 1.75],
  },
  {
    id: 'track',
    label: 'Low Rail',
    pos: [-3.9, 0.65, 4.7],
    target: [0, 0.85, 0],
  },
];

const TRACK_LENGTH = 44;
const HALF_TRACK = TRACK_LENGTH * 0.5;
const SLEEPER_COUNT = 76;
const MAST_COUNT = 4;

function buildRailwayTrack(THREE, isDark) {
  const trackGroup = new THREE.Group();
  trackGroup.name = 'broad_gauge_track';

  // Subtle low-profile ballast strip under sleepers (no chunky floating slab)
  const ballastGeo = new THREE.BoxGeometry(1.78, 0.024, TRACK_LENGTH);
  const ballastMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x16263a : 0xc2ccd6,
    roughness: 0.96,
    metalness: 0.04,
    transparent: true,
    opacity: isDark ? 0.42 : 0.38,
  });
  const ballast = new THREE.Mesh(ballastGeo, ballastMat);
  ballast.position.set(0, -0.015, 0);
  ballast.receiveShadow = true;
  trackGroup.add(ballast);

  // Moving ballast gravel specks for speed sensation
  const gravelCount = 110;
  const gravelGeo = new THREE.BoxGeometry(0.042, 0.014, 0.085);
  const gravelMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x354d68 : 0x8e9cab,
    roughness: 0.9,
    transparent: true,
    opacity: 0.65,
  });
  const gravelMesh = new THREE.InstancedMesh(gravelGeo, gravelMat, gravelCount);
  const gravelOffsets = [];
  for (let i = 0; i < gravelCount; i++) {
    gravelOffsets.push({
      x: (Math.random() - 0.5) * 1.7,
      z: (Math.random() - 0.5) * TRACK_LENGTH,
    });
  }
  trackGroup.add(gravelMesh);

  // Moving concrete sleepers (PSC sleepers)
  const sleeperGeo = new THREE.BoxGeometry(1.66, 0.085, 0.16);
  const sleeperMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x26384d : 0x8d9aa7,
    roughness: 0.88,
    metalness: 0.12,
  });
  const sleepers = new THREE.InstancedMesh(sleeperGeo, sleeperMat, SLEEPER_COUNT);
  sleepers.receiveShadow = true;
  sleepers.castShadow = true;
  const sleeperBaseZ = [];
  for (let i = 0; i < SLEEPER_COUNT; i++) {
    sleeperBaseZ.push(-HALF_TRACK + (i / SLEEPER_COUNT) * TRACK_LENGTH);
  }
  trackGroup.add(sleepers);

  // Twin brushed steel broad-gauge rails
  const railGeo = new THREE.BoxGeometry(0.055, 0.095, TRACK_LENGTH);
  const railMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0xa3bdd6 : 0x4b5d70,
    roughness: 0.25,
    metalness: 0.9,
  });

  const leftRail = new THREE.Mesh(railGeo, railMat);
  leftRail.position.set(-0.48, 0.11, 0);
  leftRail.castShadow = true;
  leftRail.receiveShadow = true;
  trackGroup.add(leftRail);

  const rightRail = new THREE.Mesh(railGeo, railMat);
  rightRail.position.set(0.48, 0.11, 0);
  rightRail.castShadow = true;
  rightRail.receiveShadow = true;
  trackGroup.add(rightRail);

  // Multiple looping 25kV OHE Catenary masts & trackside signal posts
  const mastMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x2f4359 : 0x5c6f82,
    roughness: 0.52,
    metalness: 0.65,
  });
  const masts = [];
  for (let i = 0; i < MAST_COUNT; i++) {
    const mast = new THREE.Group();
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.35, 0.08), mastMat);
    post.position.set(-1.32, 1.65, 0);
    post.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.05, 0.05), mastMat);
    arm.position.set(-0.62, 2.95, 0);
    mast.add(post, arm);

    // Put a green/yellow railway signal lamp on every 3rd mast (opposite side)
    if (i === 0) {
      const sigPost = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.2, 0.05), mastMat);
      sigPost.position.set(1.25, 1.05, 0);
      const sigHead = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.12), mastMat);
      sigHead.position.set(1.25, 2.02, 0);
      const greenLamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.042, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0x10e898 })
      );
      greenLamp.position.set(1.25, 2.09, -0.06);
      const greenLampFront = greenLamp.clone();
      greenLampFront.position.z = 0.06;
      mast.add(sigPost, sigHead, greenLamp, greenLampFront);
    }

    mast.position.z = -HALF_TRACK + (i / MAST_COUNT) * TRACK_LENGTH;
    trackGroup.add(mast);
    masts.push({ group: mast, baseZ: mast.position.z });
  }

  const catenaryWireMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x6cb4d4 : 0x264463,
    roughness: 0.35,
    metalness: 0.8,
  });
  const contactWire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, TRACK_LENGTH, 8),
    catenaryWireMat
  );
  contactWire.rotation.x = Math.PI / 2;
  contactWire.position.set(0, 2.86, 0);
  trackGroup.add(contactWire);

  // Subtle passing airflow/speed streaks
  const streakCount = 26;
  const streakGeo = new THREE.BoxGeometry(0.012, 0.012, 0.75);
  const streakMat = new THREE.MeshBasicMaterial({
    color: isDark ? 0x8cc9e4 : 0x3b76ab,
    transparent: true,
    opacity: isDark ? 0.34 : 0.22,
  });
  const streaks = [];
  for (let i = 0; i < streakCount; i++) {
    const mesh = new THREE.Mesh(streakGeo, streakMat);
    const side = i % 2 === 0 ? 1 : -1;
    mesh.position.set(
      side * (0.85 + Math.random() * 1.15),
      0.35 + Math.random() * 1.65,
      (Math.random() - 0.5) * TRACK_LENGTH
    );
    trackGroup.add(mesh);
    streaks.push({ mesh, speedScale: 1.15 + Math.random() * 0.55 });
  }

  const dummy = new THREE.Object3D();
  const updateTrackMotion = (offsetZ) => {
    for (let i = 0; i < SLEEPER_COUNT; i++) {
      const z = (((sleeperBaseZ[i] - offsetZ + HALF_TRACK) % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH - HALF_TRACK;
      dummy.position.set(0, 0.035, z);
      dummy.updateMatrix();
      sleepers.setMatrixAt(i, dummy.matrix);
    }
    sleepers.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < gravelCount; i++) {
      const g = gravelOffsets[i];
      const z = (((g.z - offsetZ + HALF_TRACK) % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH - HALF_TRACK;
      dummy.position.set(g.x, 0.015, z);
      dummy.updateMatrix();
      gravelMesh.setMatrixAt(i, dummy.matrix);
    }
    gravelMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < masts.length; i++) {
      const m = masts[i];
      m.group.position.z = (((m.baseZ - offsetZ + HALF_TRACK) % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH - HALF_TRACK;
    }

    for (let i = 0; i < streaks.length; i++) {
      const st = streaks[i];
      st.mesh.position.z -= 0.28 * st.speedScale;
      if (st.mesh.position.z < -HALF_TRACK) st.mesh.position.z += TRACK_LENGTH;
    }
  };

  updateTrackMotion(0);

  return {
    trackGroup,
    ballastMat,
    gravelMat,
    sleeperMat,
    railMat,
    mastMat,
    catenaryWireMat,
    streakMat,
    updateTrackMotion,
  };
}

/**
 * Interactive Three.js 3D viewer for the Indian Railways ICF Guard Coach (SLR).
 * Replaces the old orbital globe on the Overview page.
 */
export default function TrainCoach3D({ className = 'sr-orb', trainNumber = '12952' }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  const [activePreset, setActivePreset] = useState('exterior');
  const [autoRotate, setAutoRotate] = useState(false);
  const [isMoving, setIsMoving] = useState(true);
  const [lampsOn, setLampsOn] = useState(true);
  const [loadPct, setLoadPct] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const [zoomDisplay, setZoomDisplay] = useState(100);
  const [expanded, setExpanded] = useState(false);
  const [started, setStarted] = useState(false);
  const [modelError, setModelError] = useState(false);

  const controlsApiRef = useRef({
    setPreset: () => {},
    zoomStep: () => {},
    resetView: () => {},
  });

  const autoRotateRef = useRef(false);
  const isMovingRef = useRef(true);
  const lampsOnRef = useRef(true);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    isMovingRef.current = isMoving;
  }, [isMoving]);

  useEffect(() => {
    lampsOnRef.current = lampsOn;
  }, [lampsOn]);

  useEffect(() => {
    if (!started) return undefined;

    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    let disposed = false;
    let rafId = 0;
    let renderer = null;
    let controls = null;
    let resizeObserver = null;
    let themeObserver = null;
    let pmremGen = null;
    let envRT = null;
    let zoomValueRef = 100;

    const init = async () => {
      try {
        const THREE = await import('three');
        const { OrbitControls } = await import('three/examples/jsm/controls/OrbitControls.js');
        const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
        const { RoomEnvironment } = await import('three/examples/jsm/environments/RoomEnvironment.js');

        if (disposed) return;

        const rect = container.getBoundingClientRect();
        const width = Math.max(300, rect.width || 640);
        const height = Math.max(320, rect.height || 560);

        renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(width, height, false);
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.12;
        renderer.outputColorSpace = THREE.SRGBColorSpace;

        const scene = new THREE.Scene();
        const isDarkNow = () => document.documentElement.classList.contains('dark');

        pmremGen = new THREE.PMREMGenerator(renderer);
        envRT = pmremGen.fromScene(new RoomEnvironment(), 0.04);
        scene.environment = envRT.texture;
        scene.environmentIntensity = 0.68;

        const camera = new THREE.PerspectiveCamera(36, width / height, 0.08, 120);
        camera.position.set(...CAMERA_PRESETS[0].pos);

        controls = new OrbitControls(camera, canvas);
        controls.enableDamping = true;
        controls.dampingFactor = 0.065;
        controls.enablePan = true;
        controls.minDistance = 0.65;
        controls.maxDistance = 14;
        controls.maxPolarAngle = Math.PI * 0.495;
        controls.target.set(...CAMERA_PRESETS[0].target);
        controls.update();

        // Studio + Yard Lighting
        const hemiLight = new THREE.HemisphereLight(0xbbe1f5, 0x263447, isDarkNow() ? 0.8 : 1.15);
        scene.add(hemiLight);

        const keyLight = new THREE.DirectionalLight(0xfff4df, isDarkNow() ? 2.1 : 2.55);
        keyLight.position.set(6.5, 9.5, 5.5);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.near = 1;
        keyLight.shadow.camera.far = 26;
        keyLight.shadow.camera.left = -5.5;
        keyLight.shadow.camera.right = 5.5;
        keyLight.shadow.camera.top = 5.5;
        keyLight.shadow.camera.bottom = -5.5;
        keyLight.shadow.bias = -0.0006;
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight(0x7cc8ec, isDarkNow() ? 1.45 : 0.85);
        rimLight.position.set(-6.0, 4.2, -5.5);
        scene.add(rimLight);

        // Guard cabin interior warm tungsten light (positioned inside +Z guard cabin)
        const cabinLight = new THREE.PointLight(0xffcb66, 2.6, 5.2, 1.6);
        cabinLight.position.set(0, 1.28, 1.85);
        scene.add(cabinLight);

        // Rear guard 'X' blinking tail lamp
        const tailLamp = new THREE.PointLight(0xff3344, 1.8, 3.2, 2);
        tailLamp.position.set(0, 1.05, -3.05);
        scene.add(tailLamp);

        const tailBulb = new THREE.Mesh(
          new THREE.SphereGeometry(0.036, 12, 12),
          new THREE.MeshBasicMaterial({ color: 0xff3b4e })
        );
        tailBulb.position.set(0, 1.02, -2.92);
        scene.add(tailBulb);

        // Ground shadow catcher
        const groundPlane = new THREE.Mesh(
          new THREE.PlaneGeometry(24, 24),
          new THREE.ShadowMaterial({ opacity: isDarkNow() ? 0.45 : 0.24 })
        );
        groundPlane.rotation.x = -Math.PI / 2;
        groundPlane.position.y = -0.12;
        groundPlane.receiveShadow = true;
        scene.add(groundPlane);

        // Broad-gauge track + catenary
        const trackAssets = buildRailwayTrack(THREE, isDarkNow());
        scene.add(trackAssets.trackGroup);

        // Camera smooth transition state
        const camAnim = {
          active: false,
          fromPos: new THREE.Vector3(),
          toPos: new THREE.Vector3(),
          fromTarget: new THREE.Vector3(),
          toTarget: new THREE.Vector3(),
          progress: 0,
        };

        const applyPreset = (presetId) => {
          const preset = CAMERA_PRESETS.find((p) => p.id === presetId) || CAMERA_PRESETS[0];
          camAnim.active = true;
          camAnim.progress = 0;
          camAnim.fromPos.copy(camera.position);
          camAnim.toPos.set(...preset.pos);
          camAnim.fromTarget.copy(controls.target);
          camAnim.toTarget.set(...preset.target);
          // Pause auto-rotate when inspecting the interior cabin
          if (presetId === 'cabin') {
            setAutoRotate(false);
          }
          setActivePreset(preset.id);
        };

        controlsApiRef.current = {
          setPreset: applyPreset,
          zoomStep: (factor) => {
            camAnim.active = false;
            const dir = new THREE.Vector3().subVectors(camera.position, controls.target);
            const nextLen = Math.max(0.75, Math.min(13.5, dir.length() * factor));
            dir.setLength(nextLen);
            camera.position.copy(controls.target).add(dir);
            controls.update();
          },
          resetView: () => {
            setAutoRotate(false);
            applyPreset('exterior');
          },
        };

        // Load GLTF with case-safe texture URL mapping (control_ -> Control_)
        const manager = new THREE.LoadingManager();
        manager.setURLModifier((url) => url.replace('/textures/control_', '/textures/Control_'));
        manager.onProgress = (_item, itemsLoaded, itemsTotal) => {
          if (!disposed && itemsTotal > 0) {
            setLoadPct(Math.round((itemsLoaded / itemsTotal) * 100));
          }
        };

        const loader = new GLTFLoader(manager);
        let coachGroup = null;
        let coachBaseY = 0;

        loader.load(
          '/models/guard-coach/scene.gltf',
          (gltf) => {
            if (disposed) return;
            const model = gltf.scene;

            model.traverse((child) => {
              if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
                if (child.material && child.material.map) {
                  child.material.map.anisotropy = 8;
                }
              }
            });

            // Normalize orientation & scale so the coach sits squarely along Z on the rails
            const wrapper = new THREE.Group();
            wrapper.add(model);

            const rawBox = new THREE.Box3().setFromObject(wrapper);
            const rawSize = rawBox.getSize(new THREE.Vector3());

            // Rotate around Y if longest dimension is along X
            if (rawSize.x > rawSize.z) {
              model.rotation.y = Math.PI / 2;
            }

            const alignedBox = new THREE.Box3().setFromObject(wrapper);
            const alignedSize = alignedBox.getSize(new THREE.Vector3());
            const maxSpan = Math.max(alignedSize.x, alignedSize.y, alignedSize.z) || 1;
            const targetLength = 5.85;
            const scale = targetLength / maxSpan;
            wrapper.scale.setScalar(scale);

            // Recompute box after scaling and center X/Z, sit bottom flush on rail head (y = 0.155)
            const finalBox = new THREE.Box3().setFromObject(wrapper);
            const center = finalBox.getCenter(new THREE.Vector3());
            wrapper.position.x -= center.x;
            wrapper.position.z -= center.z;
            wrapper.position.y += 0.155 - finalBox.min.y;
            coachBaseY = wrapper.position.y;

            coachGroup = wrapper;
            scene.add(coachGroup);
            setLoaded(true);
            setLoadPct(100);
          },
          undefined,
          () => {
            if (!disposed) setModelError(true);
          }
        );

        // Theme sync observer
        const syncTheme = () => {
          const dark = isDarkNow();
          hemiLight.intensity = dark ? 0.8 : 1.15;
          keyLight.intensity = dark ? 2.1 : 2.55;
          rimLight.intensity = dark ? 1.45 : 0.85;
          groundPlane.material.opacity = dark ? 0.45 : 0.24;
          trackAssets.ballastMat.color.setHex(dark ? 0x16263a : 0xc2ccd6);
          trackAssets.ballastMat.opacity = dark ? 0.42 : 0.38;
          trackAssets.gravelMat.color.setHex(dark ? 0x354d68 : 0x8e9cab);
          trackAssets.sleeperMat.color.setHex(dark ? 0x26384d : 0x8d9aa7);
          trackAssets.railMat.color.setHex(dark ? 0xa3bdd6 : 0x4b5d70);
          trackAssets.mastMat.color.setHex(dark ? 0x2f4359 : 0x5c6f82);
          trackAssets.catenaryWireMat.color.setHex(dark ? 0x6cb4d4 : 0x264463);
          trackAssets.streakMat.color.setHex(dark ? 0x8cc9e4 : 0x3b76ab);
          trackAssets.streakMat.opacity = dark ? 0.34 : 0.22;
        };

        themeObserver = new MutationObserver(syncTheme);
        themeObserver.observe(document.documentElement, {
          attributes: true,
          attributeFilter: ['class'],
        });

        // Responsive sizing
        resizeObserver = new ResizeObserver(() => {
          if (disposed || !renderer) return;
          const r = container.getBoundingClientRect();
          const w = Math.max(280, r.width);
          const h = Math.max(300, r.height);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h, false);
        });
        resizeObserver.observe(container);

        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const clock = new THREE.Clock();
        let trackTravel = 0;
        let currentSpeed = 12.5;

        const animate = () => {
          if (disposed) return;

          // Do not spend GPU frames while the tab is hidden.
          if (document.hidden) {
            rafId = window.setTimeout(animate, 300);
            return;
          }

          rafId = window.requestAnimationFrame(animate);
          const dt = Math.min(0.05, clock.getDelta());
          const elapsed = clock.elapsedTime;

          // Smooth camera preset interpolation
          if (camAnim.active) {
            camAnim.progress = Math.min(1, camAnim.progress + 0.045);
            const t = 1 - Math.pow(1 - camAnim.progress, 3);
            camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, t);
            controls.target.lerpVectors(camAnim.fromTarget, camAnim.toTarget, t);
            if (camAnim.progress >= 1) camAnim.active = false;
          }

          controls.autoRotate = !reduceMotion && autoRotateRef.current && !camAnim.active;
          controls.autoRotateSpeed = 0.45;
          controls.update();

          // Continuous train cruise along the broad-gauge tracks
          const targetSpeed = !reduceMotion && isMovingRef.current ? 12.5 : 0;
          currentSpeed += (targetSpeed - currentSpeed) * 0.06;
          trackTravel += currentSpeed * dt;
          trackAssets.updateTrackMotion(trackTravel);

          // Realistic bogie suspension, lateral hunting sway, and rail-joint cadence
          if (coachGroup && !reduceMotion) {
            const speedRatio = currentSpeed / 12.5;
            const jointBump = Math.pow(Math.abs(Math.sin(trackTravel * 0.65)), 12) * 0.008;
            coachGroup.position.y =
              coachBaseY + (Math.sin(elapsed * 4.8) * 0.0038 + jointBump) * speedRatio;
            coachGroup.position.x = Math.sin(elapsed * 2.1) * 0.0055 * speedRatio;
            coachGroup.rotation.z = Math.sin(elapsed * 1.7) * 0.0045 * speedRatio;
            coachGroup.rotation.x = Math.cos(elapsed * 3.4) * 0.0022 * speedRatio;
          }

          const lampsEnabled = lampsOnRef.current;
          cabinLight.intensity = lampsEnabled ? 2.2 : 0;
          const pulse = 0.55 + 0.45 * Math.sin(elapsed * 4.5);
          tailLamp.intensity = lampsEnabled ? 1.2 + pulse * 1.4 : 0;
          tailBulb.visible = lampsEnabled;
          tailBulb.material.color.setRGB(1, 0.12 + pulse * 0.16, 0.18);

          // Update zoom indicator periodically
          const dist = camera.position.distanceTo(controls.target);
          const pct = Math.round(Math.max(40, Math.min(260, (7.4 / Math.max(0.8, dist)) * 100)));
          if (Math.abs(zoomValueRef - pct) >= 3) {
            zoomValueRef = pct;
            setZoomDisplay(pct);
          }

          renderer.render(scene, camera);
        };

        animate();
      } catch {
        if (!disposed) setWebglError(true);
      }
    };

    init();

    return () => {
      disposed = true;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        window.clearTimeout(rafId);
      }
      if (resizeObserver) resizeObserver.disconnect();
      if (themeObserver) themeObserver.disconnect();
      if (controls) controls.dispose();
      if (envRT) envRT.dispose();
      if (pmremGen) pmremGen.dispose();
      if (renderer) {
        renderer.dispose();
        // Release the context so repeated tab visits cannot exhaust WebGL contexts.
        renderer.forceContextLoss();
      }
    };
  }, [started]);

  if (!started) {
    return (
      <div className={`${className} sr-loop sr-coach-stage sr-coach-standby`} role="region" aria-label="Interactive 3D Indian Railways ICF Guard Coach preview">
        <div className="sr-coach-standby-card">
          <span className="sr-label">ICF Guard Coach · SLR</span>
          <strong>Interactive 3D coach</strong>
          <p>The detailed model is loaded only when you open it, so the timetable stays light.</p>
          <button type="button" className="rail-btn-primary text-xs" onClick={() => setStarted(true)}>
            Load 3D coach
          </button>
        </div>
      </div>
    );
  }

  if (webglError) {
    return (
      <div className={`${className} sr-coach-fallback`} ref={containerRef}>
        <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
        <div className="sr-coach-fallback-card">
          <span className="sr-label">ICF Guard Coach · SLR</span>
          <strong>3D Coach Preview</strong>
          <p>WebGL acceleration is unavailable in this browser context.</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`${className} sr-loop sr-coach-stage${expanded ? ' is-expanded' : ''}`}
      role="region"
      aria-label="Interactive 3D Indian Railways ICF Guard Coach"
    >
      <canvas ref={canvasRef} className="sr-globe-canvas" />

      {/* Top left live telemetry & livery badge */}
      <div className="sr-coach-badge">
        <span className="sr-coach-stripes" aria-hidden="true" />
        <div className="sr-coach-badge-copy">
          <span className="num">
            SLR · {trainNumber} · {isMoving ? '110 KM/H' : 'HALTED'}
          </span>
          <span className="sub">ICF Guard &amp; Luggage Van · 3D</span>
        </div>
      </div>

      {/* Top right camera presets */}
      <div className="sr-coach-presets" role="toolbar" aria-label="3D camera angles">
        {CAMERA_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className={`sr-coach-pill${activePreset === preset.id ? ' is-active' : ''}`}
            onClick={() => controlsApiRef.current.setPreset(preset.id)}
            aria-pressed={activePreset === preset.id}
          >
            {preset.id === 'cabin' ? <Eye size={12} /> : <Camera size={12} />}
            <span>{preset.label}</span>
          </button>
        ))}
      </div>

      {/* Model failure notice (renderer stays mounted) */}
      {modelError && (
        <div className="sr-coach-model-error" role="status">
          3D model could not be loaded. The rest of the page is unaffected.
        </div>
      )}

      {/* Loading progress overlay */}
      {!loaded && !modelError && (
        <div className="sr-coach-loader" aria-live="polite">
          <div className="sr-coach-loader-bar">
            <span style={{ width: `${Math.max(12, loadPct)}%` }} />
          </div>
          <span className="sr-label">Loading 3D Guard Coach… {loadPct}%</span>
        </div>
      )}

      {/* Bottom HUD */}
      <div className="sr-globe-hud">
        <div className="sr-globe-controls" role="group" aria-label="3D coach controls">
          <button
            type="button"
            onClick={() => setIsMoving((v) => !v)}
            title={isMoving ? 'Pause train motion' : 'Resume train motion'}
            aria-label={isMoving ? 'Pause train motion' : 'Resume train motion'}
            aria-pressed={isMoving}
            className={isMoving ? 'is-lit' : ''}
          >
            {isMoving ? <Pause size={13} /> : <Play size={13} />}
          </button>
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            title={autoRotate ? 'Pause auto-orbit' : 'Resume auto-orbit'}
            aria-label={autoRotate ? 'Pause auto-orbit' : 'Resume auto-orbit'}
            aria-pressed={autoRotate}
          >
            <RotateCw size={13} className={autoRotate ? 'sr-spin-slow' : ''} />
          </button>
          <button
            type="button"
            onClick={() => setLampsOn((v) => !v)}
            title={lampsOn ? 'Turn off cabin & tail lamps' : 'Turn on cabin & tail lamps'}
            aria-label={lampsOn ? 'Turn off cabin and tail lamps' : 'Turn on cabin and tail lamps'}
            aria-pressed={lampsOn}
            className={lampsOn ? 'is-lit' : ''}
          >
            <Lightbulb size={13} />
          </button>
          <button
            type="button"
            onClick={() => playRailwayChime()}
            title="Play railway guard chime"
            aria-label="Play railway guard chime"
          >
            <Volume2 size={13} />
          </button>
          <button
            type="button"
            onClick={() => controlsApiRef.current.zoomStep(0.84)}
            title="Zoom in"
            aria-label="Zoom in"
          >
            <ZoomIn size={13} />
          </button>
          <span className="sr-globe-zoom-val">{zoomDisplay}%</span>
          <button
            type="button"
            onClick={() => controlsApiRef.current.zoomStep(1.18)}
            title="Zoom out"
            aria-label="Zoom out"
          >
            <ZoomOut size={13} />
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            title={expanded ? 'Compact view' : 'Expand 3D stage'}
            aria-label={expanded ? 'Compact view' : 'Expand 3D stage'}
          >
            {expanded ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
          </button>
          <button
            type="button"
            className="sr-globe-reset"
            onClick={() => controlsApiRef.current.resetView()}
            title="Reset 3D view"
          >
            <RotateCcw size={12} />
            Reset
          </button>
        </div>
      </div>

      {/* Model attribution credit (CC BY-NC-ND 4.0) */}
      <div className="sr-coach-credit">
        <span>3D Model: Nayan Pachori · CC BY-NC-ND 4.0</span>
      </div>
    </div>
  );
}

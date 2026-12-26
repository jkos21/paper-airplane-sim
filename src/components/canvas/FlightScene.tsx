import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import confetti from 'canvas-confetti';
import { useAirplaneStore } from '../../state/useAirplaneStore';
import { buildIndoorArena } from './IndoorArena';
import { buildCGGizmo } from './CGGizmo';
import { buildAirplaneObject } from './AirplaneMesh';
import { buildTrajectoryRibbon } from './TrajectoryRibbon';
import { stepAircraftDynamics } from '../../core/physics/flightDynamics';
import { updateCameraRig } from './CameraRig';

function disposeObjectTree(root: THREE.Object3D) {
  const seenMaterials = new Set<THREE.Material>();
  const seenTextures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && typeof mesh.geometry.dispose === 'function') {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (!mat) return;
    const mats = Array.isArray(mat) ? mat : [mat];
    for (const m of mats) {
      if (seenMaterials.has(m)) continue;
      seenMaterials.add(m);
      const std = m as THREE.MeshStandardMaterial;
      if (std.map && !seenTextures.has(std.map)) {
        seenTextures.add(std.map);
        std.map.dispose();
      }
      m.dispose();
    }
  });
}

interface FlightSceneProps {
  bottomObstructionRatio?: number;
}

export const FlightScene: React.FC<FlightSceneProps> = ({
  bottomObstructionRatio = 0,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const {
    mode,
    geometry,
    paper,
    massProps,
    visualToggles,
    aircraftState,
    cameraMode,
    trajectory,
    updateDynamics,
  } = useAirplaneStore();

  const stateRef = useRef(aircraftState);
  stateRef.current = aircraftState;

  const modeRef = useRef(mode);
  modeRef.current = mode;

  const facetsRef = useRef(geometry.facets);
  facetsRef.current = geometry.facets;

  const massPropsRef = useRef(massProps);
  massPropsRef.current = massProps;

  const cameraModeRef = useRef(cameraMode);
  cameraModeRef.current = cameraMode;

  const visualTogglesRef = useRef(visualToggles);
  visualTogglesRef.current = visualToggles;

  const bottomObstructionRef = useRef(bottomObstructionRatio);
  bottomObstructionRef.current = bottomObstructionRatio;

  const orbitRef = useRef({
    yaw: 0.8,
    pitch: 0.35,
    distance: 0.45,
  });

  // Store scene controllers for React prop updates
  const sceneControllersRef = useRef<{
    airplane: ReturnType<typeof buildAirplaneObject>;
    cgGizmo: ReturnType<typeof buildCGGizmo>;
    trajectory: ReturnType<typeof buildTrajectoryRibbon>;
  } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // 1. Scene, Camera, Renderer
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);
    scene.fog = new THREE.FogExp2(0x0f172a, 0.022);

    const initW = Math.max(1, container.clientWidth);
    const initH = Math.max(1, container.clientHeight);
    orbitRef.current.distance = initW < initH ? 0.58 : 0.45;
    const camera = new THREE.PerspectiveCamera(55, initW / initH, 0.01, 120);
    camera.position.set(0, 0.4, 0.6);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(initW, initH);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    // 2. Indoor Gymnasium Arena
    const arena = buildIndoorArena();
    scene.add(arena);

    // 3. Gymnasium Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.75);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xfffaed, 1.3);
    sunLight.position.set(6, 11, 4);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 40;
    sunLight.shadow.camera.left = -15;
    sunLight.shadow.camera.right = 15;
    sunLight.shadow.camera.top = 15;
    sunLight.shadow.camera.bottom = -35;
    sunLight.shadow.bias = -0.0001;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.5);
    fillLight.position.set(-6, 8, -10);
    scene.add(fillLight);

    // Pedestal for Studio Mode
    const pedestalGroup = new THREE.Group();
    const pedestalBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 0.02, 32),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.2 })
    );
    pedestalBase.position.y = 0.01;
    pedestalBase.receiveShadow = true;
    pedestalGroup.add(pedestalBase);

    const pedestalRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.006, 0.38, 16),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.1 })
    );
    pedestalRod.position.y = 0.20;
    pedestalGroup.add(pedestalRod);
    scene.add(pedestalGroup);

    // 4. Aircraft Container
    const airplaneContainer = new THREE.Group();
    airplaneContainer.name = 'airplane-container';
    scene.add(airplaneContainer);

    const airplaneCtrl = buildAirplaneObject();
    airplaneContainer.add(airplaneCtrl.group);

    const cgGizmoCtrl = buildCGGizmo();
    airplaneContainer.add(cgGizmoCtrl.group);

    const trajectoryCtrl = buildTrajectoryRibbon();
    scene.add(trajectoryCtrl.line);

    sceneControllersRef.current = {
      airplane: airplaneCtrl,
      cgGizmo: cgGizmoCtrl,
      trajectory: trajectoryCtrl,
    };

    // Initial sync
    airplaneCtrl.update(geometry, paper, visualToggles.showCreases);
    cgGizmoCtrl.update(massProps, visualToggles.showCG, visualToggles.showNeutralPoint);
    trajectoryCtrl.update(trajectory, visualToggles.showRibbon);

    // Unified Pointer Events for mouse orbit, touch drag, and 2-finger pinch-zoom
    const activePointers = new Map<number, { x: number; y: number }>();
    let lastPinchDist: number | null = null;

    const getPinchDistance = (): number | null => {
      if (activePointers.size < 2) return null;
      const pts = Array.from(activePointers.values());
      return Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    };

    const onPointerDown = (e: PointerEvent) => {
      container.setPointerCapture?.(e.pointerId);
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 2) {
        lastPinchDist = getPinchDistance();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const prev = activePointers.get(e.pointerId);
      if (!prev) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size === 1) {
        const dx = e.clientX - prev.x;
        const dy = e.clientY - prev.y;
        orbitRef.current.yaw -= dx * 0.008;
        orbitRef.current.pitch = Math.max(
          -Math.PI / 3,
          Math.min(Math.PI / 2.5, orbitRef.current.pitch + dy * 0.008)
        );
      } else if (activePointers.size >= 2) {
        const dist = getPinchDistance();
        if (dist !== null && lastPinchDist !== null) {
          const delta = (lastPinchDist - dist) * 0.005;
          orbitRef.current.distance = Math.max(0.15, Math.min(6.0, orbitRef.current.distance + delta));
        }
        lastPinchDist = dist;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) {
        lastPinchDist = null;
      }
      if (container.hasPointerCapture?.(e.pointerId)) {
        container.releasePointerCapture(e.pointerId);
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const zoomDelta = e.deltaY * 0.001;
      orbitRef.current.distance = Math.max(0.15, Math.min(6.0, orbitRef.current.distance + zoomDelta));
    };

    container.addEventListener('pointerdown', onPointerDown);
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerup', onPointerUp);
    container.addEventListener('pointercancel', onPointerUp);
    container.addEventListener('wheel', onWheel, { passive: false });

    const handleResize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener('resize', handleResize);

    // Main Animation & Physics Loop
    let lastTime = performance.now();
    let animFrameId: number;
    let hasTriggeredLandingConfetti = false;
    let currentViewOffsetPx = 0;
    let appliedViewOffsetPx = 0;
    let appliedW = initW;
    let appliedH = initH;

    const animate = (currentTime: number) => {
      animFrameId = requestAnimationFrame(animate);

      const dt = Math.min(0.05, Math.max(0.001, (currentTime - lastTime) / 1000.0));
      lastTime = currentTime;

      const curW = Math.max(1, container.clientWidth);
      const curH = Math.max(1, container.clientHeight);
      const targetOffsetPx = Math.max(0, bottomObstructionRef.current) * curH;
      const offsetAlpha = 1 - Math.exp(-10.0 * dt);
      currentViewOffsetPx += (targetOffsetPx - currentViewOffsetPx) * offsetAlpha;
      const roundedOffset = currentViewOffsetPx < 0.5 ? 0 : Math.round(currentViewOffsetPx);
      if (roundedOffset !== appliedViewOffsetPx || curW !== appliedW || curH !== appliedH) {
        appliedViewOffsetPx = roundedOffset;
        appliedW = curW;
        appliedH = curH;
        if (roundedOffset > 0) {
          camera.setViewOffset(curW, curH, 0, roundedOffset, curW, curH);
        } else {
          camera.clearViewOffset();
        }
      }

      const isStudio = modeRef.current === 'studio';
      pedestalGroup.visible = isStudio;

      const currentProps = massPropsRef.current;
      const toggles = visualTogglesRef.current;

      // Update CG gizmo
      cgGizmoCtrl.update(currentProps, toggles.showCG, toggles.showNeutralPoint);

      // Physics Integration in Flight Mode
      let curState = stateRef.current;
      if (!isStudio && curState.isAirborne && !curState.isLanded) {
        const stepRes = stepAircraftDynamics(
          curState,
          facetsRef.current,
          currentProps,
          dt,
          4
        );
        curState = stepRes.state;

        if (curState.isLanded && !hasTriggeredLandingConfetti) {
          hasTriggeredLandingConfetti = true;
          confetti({
            particleCount: 75,
            spread: 60,
            origin: { y: 0.7 },
          });
        }

        updateDynamics(curState, {
          position: curState.position,
          speed: Math.hypot(...curState.velocity),
        });
      } else if (!curState.isAirborne) {
        hasTriggeredLandingConfetti = false;
      }

      // Position Aircraft
      if (isStudio) {
        const hoverY = 0.40 + Math.sin(currentTime * 0.002) * 0.004;
        airplaneContainer.position.set(0, hoverY, 0);
        airplaneContainer.quaternion.set(0, 0, 0, 1);
      } else {
        airplaneContainer.position.set(...curState.position);
        airplaneContainer.quaternion.set(...curState.quaternion);
      }

      // Update Camera Rig
      updateCameraRig(
        camera,
        cameraModeRef.current,
        isStudio ? [0, 0.4, 0] : curState.position,
        isStudio ? [0, 0, 0, 1] : curState.quaternion,
        curState.velocity,
        isStudio,
        orbitRef.current,
        dt
      );

      renderer.render(scene, camera);
    };

    animFrameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animFrameId);
      resizeObserver.disconnect();
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointercancel', onPointerUp);
      container.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', handleResize);
      airplaneCtrl.dispose();
      cgGizmoCtrl.dispose();
      trajectoryCtrl.dispose();
      disposeObjectTree(arena);
      disposeObjectTree(pedestalGroup);
      sceneControllersRef.current = null;
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Sync Geometry & Material changes
  useEffect(() => {
    if (sceneControllersRef.current) {
      sceneControllersRef.current.airplane.update(geometry, paper, visualToggles.showCreases);
    }
  }, [geometry, paper, visualToggles.showCreases]);

  // Sync Trajectory Ribbon updates
  useEffect(() => {
    if (sceneControllersRef.current) {
      sceneControllersRef.current.trajectory.update(trajectory, visualToggles.showRibbon);
    }
  }, [trajectory, visualToggles.showRibbon]);

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: '100%',
        position: 'absolute',
        top: 0,
        left: 0,
        overflow: 'hidden',
        touchAction: 'none',
        cursor: mode === 'studio' || cameraMode === 'orbit' ? 'grab' : 'default',
      }}
    />
  );
};

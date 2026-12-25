import * as THREE from 'three';
import { TrajectoryPoint } from '../../state/useAirplaneStore';

const MAX_TRAJECTORY_POINTS = 605;

export function speedToColor(speed: number): THREE.Color {
  const s = Math.max(0, Math.min(15, speed));
  if (s < 4.0) {
    const t = s / 4.0;
    return new THREE.Color().setRGB(0.1 + 0.1 * t, 0.5 + 0.4 * t, 1.0);
  } else if (s < 8.0) {
    const t = (s - 4.0) / 4.0;
    return new THREE.Color().setRGB(0.2 * (1 - t) + 0.1 * t, 0.9, 1.0 * (1 - t) + 0.3 * t);
  } else if (s < 11.0) {
    const t = (s - 8.0) / 3.0;
    return new THREE.Color().setRGB(0.1 + 0.85 * t, 0.9 - 0.2 * t, 0.3 * (1 - t) + 0.1 * t);
  } else {
    const t = Math.min(1.0, (s - 11.0) / 4.0);
    return new THREE.Color().setRGB(0.95 + 0.05 * t, 0.7 * (1 - t) + 0.2 * t, 0.1 * (1 - t) + 0.3 * t);
  }
}

export interface TrajectoryRibbonController {
  line: THREE.Line;
  update: (points: TrajectoryPoint[], visible: boolean) => void;
  dispose: () => void;
}

export function buildTrajectoryRibbon(): TrajectoryRibbonController {
  const positions = new Float32Array(MAX_TRAJECTORY_POINTS * 3);
  const colors = new Float32Array(MAX_TRAJECTORY_POINTS * 3);
  const geom = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  const colAttr = new THREE.BufferAttribute(colors, 3);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  colAttr.setUsage(THREE.DynamicDrawUsage);
  geom.setAttribute('position', posAttr);
  geom.setAttribute('color', colAttr);
  geom.setDrawRange(0, 0);

  const mat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
  });
  const line = new THREE.Line(geom, mat);
  line.name = 'trajectory-ribbon';
  line.frustumCulled = false;

  const update = (points: TrajectoryPoint[], visible: boolean) => {
    if (!visible || points.length < 2) {
      line.visible = false;
      geom.setDrawRange(0, 0);
      return;
    }
    line.visible = true;

    const count = Math.min(points.length, MAX_TRAJECTORY_POINTS);
    const startIdx = points.length - count;

    for (let i = 0; i < count; i++) {
      const p = points[startIdx + i];
      const base = i * 3;
      positions[base] = p.position[0];
      positions[base + 1] = p.position[1];
      positions[base + 2] = p.position[2];

      const c = speedToColor(p.speed);
      colors[base] = c.r;
      colors[base + 1] = c.g;
      colors[base + 2] = c.b;
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    geom.setDrawRange(0, count);
  };

  const dispose = () => {
    geom.dispose();
    mat.dispose();
  };

  return { line, update, dispose };
}

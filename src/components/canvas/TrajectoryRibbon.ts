import * as THREE from 'three';
import { TrajectoryPoint } from '../../state/useAirplaneStore';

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
}

export function buildTrajectoryRibbon(): TrajectoryRibbonController {
  const geom = new THREE.BufferGeometry();
  const mat = new THREE.LineBasicMaterial({
    vertexColors: true,
    linewidth: 3,
    transparent: true,
    opacity: 0.85,
  });
  const line = new THREE.Line(geom, mat);
  line.name = 'trajectory-ribbon';

  const update = (points: TrajectoryPoint[], visible: boolean) => {
    if (!visible || points.length < 2) {
      line.visible = false;
      return;
    }
    line.visible = true;

    const positions: number[] = [];
    const colors: number[] = [];

    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      positions.push(p.position[0], p.position[1], p.position[2]);
      const c = speedToColor(p.speed);
      colors.push(c.r, c.g, c.b);
    }

    const newGeom = new THREE.BufferGeometry();
    newGeom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    newGeom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

    line.geometry.dispose();
    line.geometry = newGeom;
  };

  return { line, update };
}

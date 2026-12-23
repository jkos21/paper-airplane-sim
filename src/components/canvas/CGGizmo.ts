import * as THREE from 'three';
import { MassProperties } from '../../core/paper/massCalculator';

export function createCGSphereTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#F59E0B'; // Aviation yellow
  ctx.fillRect(0, 0, 128, 64);

  ctx.fillStyle = '#111827'; // Dark charcoal/black
  ctx.fillRect(0, 0, 64, 32);
  ctx.fillRect(64, 32, 64, 32);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

export interface CGGizmoController {
  group: THREE.Group;
  update: (massProps: MassProperties, showCG: boolean, showNP: boolean) => void;
}

export function buildCGGizmo(): CGGizmoController {
  const group = new THREE.Group();
  group.name = 'cg-gizmo-group';

  // 1. Center of Mass Aviation Sphere
  const cgTex = createCGSphereTexture();
  const cgSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.009, 24, 24),
    new THREE.MeshStandardMaterial({
      map: cgTex,
      roughness: 0.3,
      metalness: 0.2,
      emissive: 0x222222,
    })
  );
  cgSphere.castShadow = true;
  group.add(cgSphere);

  // 2. Neutral Point Cyan Diamond
  const npDiamond = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.007, 0),
    new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      roughness: 0.2,
      metalness: 0.8,
      emissive: 0x0891b2,
      emissiveIntensity: 0.5,
    })
  );
  group.add(npDiamond);

  // 3. Static Margin connecting line
  const lineGeom = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(),
    new THREE.Vector3(),
  ]);
  const lineMat = new THREE.LineBasicMaterial({ color: 0x10b981, linewidth: 2 });
  const smLine = new THREE.Line(lineGeom, lineMat);
  group.add(smLine);

  const update = (massProps: MassProperties, showCG: boolean, showNP: boolean) => {
    group.visible = showCG;
    if (!showCG) return;

    cgSphere.position.set(...massProps.centerOfMass);
    npDiamond.position.set(...massProps.neutralPoint);
    npDiamond.visible = showNP;
    smLine.visible = showNP;

    if (showNP) {
      const posAttr = smLine.geometry.attributes.position as THREE.BufferAttribute;
      posAttr.setXYZ(0, ...massProps.centerOfMass);
      posAttr.setXYZ(1, ...massProps.neutralPoint);
      posAttr.needsUpdate = true;

      const isStable = massProps.staticMargin > 0.002;
      lineMat.color.setHex(
        isStable ? 0x10b981 : (massProps.staticMargin >= -0.002 ? 0xf59e0b : 0xef4444)
      );
    }
  };

  return { group, update };
}

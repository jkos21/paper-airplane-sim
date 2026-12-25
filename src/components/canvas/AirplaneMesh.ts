import * as THREE from 'three';
import { FoldedAirplaneGeometry } from '../../core/folding/foldTypes';
import { PaperSpec } from '../../core/paper/paperTypes';
import { buildAirplaneMesh } from '../../core/folding/meshGenerator';

export interface AirplaneMeshController {
  group: THREE.Group;
  update: (geom: FoldedAirplaneGeometry, paper: PaperSpec, showCreases: boolean) => void;
  dispose: () => void;
}

export function buildAirplaneObject(): AirplaneMeshController {
  const group = new THREE.Group();
  group.name = 'airplane-body-group';

  const paperMaterial = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.65,
    metalness: 0.05,
    side: THREE.DoubleSide,
    shadowSide: THREE.DoubleSide,
  });

  const creaseMaterial = new THREE.LineBasicMaterial({
    color: 0x334155,
    transparent: true,
    opacity: 0.7,
  });

  let planeMesh: THREE.Mesh | null = null;
  let creaseMesh: THREE.LineSegments | null = null;

  const update = (geom: FoldedAirplaneGeometry, paper: PaperSpec, showCreases: boolean) => {
    if (planeMesh) {
      group.remove(planeMesh);
      planeMesh.geometry.dispose();
      planeMesh = null;
    }
    if (creaseMesh) {
      group.remove(creaseMesh);
      creaseMesh.geometry.dispose();
      creaseMesh = null;
    }

    const bundle = buildAirplaneMesh(geom, paper);

    planeMesh = new THREE.Mesh(bundle.geometry, paperMaterial);
    planeMesh.castShadow = true;
    planeMesh.receiveShadow = true;
    group.add(planeMesh);

    if (showCreases && bundle.creaseGeometry) {
      creaseMesh = new THREE.LineSegments(bundle.creaseGeometry, creaseMaterial);
      group.add(creaseMesh);
    } else {
      bundle.creaseGeometry.dispose();
    }
  };

  const dispose = () => {
    if (planeMesh) {
      group.remove(planeMesh);
      planeMesh.geometry.dispose();
      planeMesh = null;
    }
    if (creaseMesh) {
      group.remove(creaseMesh);
      creaseMesh.geometry.dispose();
      creaseMesh = null;
    }
    paperMaterial.dispose();
    creaseMaterial.dispose();
  };

  return { group, update, dispose };
}

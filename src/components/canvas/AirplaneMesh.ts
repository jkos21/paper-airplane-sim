import * as THREE from 'three';
import { FoldedAirplaneGeometry } from '../../core/folding/foldTypes';
import { PaperSpec } from '../../core/paper/paperTypes';
import { buildAirplaneMesh } from '../../core/folding/meshGenerator';

export interface AirplaneMeshController {
  group: THREE.Group;
  update: (geom: FoldedAirplaneGeometry, paper: PaperSpec, showCreases: boolean) => void;
}

export function buildAirplaneObject(): AirplaneMeshController {
  const group = new THREE.Group();
  group.name = 'airplane-body-group';

  let planeMesh: THREE.Mesh | null = null;
  let creaseMesh: THREE.LineSegments | null = null;

  const update = (geom: FoldedAirplaneGeometry, paper: PaperSpec, showCreases: boolean) => {
    if (planeMesh) {
      group.remove(planeMesh);
      planeMesh.geometry.dispose();
      (planeMesh.material as THREE.Material).dispose();
      planeMesh = null;
    }
    if (creaseMesh) {
      group.remove(creaseMesh);
      creaseMesh.geometry.dispose();
      (creaseMesh.material as THREE.Material).dispose();
      creaseMesh = null;
    }

    const bundle = buildAirplaneMesh(geom, paper);

    planeMesh = new THREE.Mesh(
      bundle.geometry,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.65,
        metalness: 0.05,
        side: THREE.DoubleSide,
        shadowSide: THREE.DoubleSide,
      })
    );
    planeMesh.castShadow = true;
    planeMesh.receiveShadow = true;
    group.add(planeMesh);

    if (showCreases && bundle.creaseGeometry) {
      creaseMesh = new THREE.LineSegments(
        bundle.creaseGeometry,
        new THREE.LineBasicMaterial({
          color: 0x334155,
          linewidth: 1.5,
          transparent: true,
          opacity: 0.7,
        })
      );
      group.add(creaseMesh);
    }
  };

  return { group, update };
}

import * as THREE from 'three';
import { Facet3D, FoldedAirplaneGeometry } from './foldTypes';
import { PaperSpec } from '../paper/paperTypes';

export interface GeneratedMeshBundle {
  geometry: THREE.BufferGeometry;
  creaseGeometry: THREE.BufferGeometry;
}

/**
 * Converts a set of FoldedAirplaneGeometry facets and crease segments
 * into Three.js BufferGeometry objects with double-sided lighting normals,
 * subtle layer offsets, and vertex colors.
 */
export function buildAirplaneMesh(
  airplaneGeom: FoldedAirplaneGeometry,
  paper: PaperSpec
): GeneratedMeshBundle {
  const facets = airplaneGeom.facets;
  const numFacets = facets.length;

  // We generate two triangles per facet (front face and back face with inverted normals)
  // to achieve clean double-sided lighting and shadow reception
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];

  const baseColor = new THREE.Color(paper.color);
  const accentColor = new THREE.Color(paper.accentColor || '#3b82f6');
  const undersideColor = baseColor.clone().multiplyScalar(0.92);

  for (const facet of facets) {
    const v = facet.vertices;
    if (v.length < 3) continue;

    const layerOffset = (facet.layerCount - 1) * paper.thickness * 1.5;
    const nx = facet.normal[0];
    const ny = facet.normal[1];
    const nz = facet.normal[2];

    // Determine facet role tint
    let facetColor = baseColor;
    if (facet.facetRole === 'nose') {
      facetColor = baseColor.clone().lerp(accentColor, 0.15);
    } else if (facet.facetRole.startsWith('elevon')) {
      facetColor = baseColor.clone().lerp(accentColor, 0.25);
    }

    // FRONT FACE (v0, v1, v2)
    for (let i = 0; i < 3; i++) {
      positions.push(
        v[i][0] + nx * layerOffset,
        v[i][1] + ny * layerOffset,
        v[i][2] + nz * layerOffset
      );
      normals.push(nx, ny, nz);
      uvs.push(facet.uvs[i][0], facet.uvs[i][1]);
      colors.push(facetColor.r, facetColor.g, facetColor.b);
    }

    // BACK FACE (v0, v2, v1) with inverted normal for double-sided rendering
    const backIndices = [0, 2, 1];
    for (const i of backIndices) {
      positions.push(
        v[i][0] - nx * layerOffset,
        v[i][1] - ny * layerOffset,
        v[i][2] - nz * layerOffset
      );
      normals.push(-nx, -ny, -nz);
      uvs.push(facet.uvs[i][0], facet.uvs[i][1]);
      colors.push(undersideColor.r, undersideColor.g, undersideColor.b);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeBoundingSphere();
  geometry.computeBoundingBox();

  // CREASE LINES GEOMETRY
  const creasePositions: number[] = [];
  for (const line of airplaneGeom.creaseLines3D) {
    const p0 = line[0];
    const p1 = line[1];
    // Slightly lift crease lines off surfaces to avoid z-fighting
    creasePositions.push(p0[0], p0[1] + 0.0003, p0[2]);
    creasePositions.push(p1[0], p1[1] + 0.0003, p1[2]);
  }

  const creaseGeometry = new THREE.BufferGeometry();
  creaseGeometry.setAttribute('position', new THREE.Float32BufferAttribute(creasePositions, 3));

  return {
    geometry,
    creaseGeometry,
  };
}

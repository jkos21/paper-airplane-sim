import { PaperSpec } from '../paper/paperTypes';
import { Facet3D, FoldedAirplaneGeometry, FoldStep } from './foldTypes';
import { Point2D, pointLineSide, rotatePointAroundAxis, slicePolygon2D } from './polygonSlicer';

/**
 * Computes triangle normal, area, and centroid from three 3D vertices.
 */
function buildFacetMetrics(
  v0: [number, number, number],
  v1: [number, number, number],
  v2: [number, number, number]
): { normal: [number, number, number]; area: number; centroid: [number, number, number] } {
  const centroid: [number, number, number] = [
    (v0[0] + v1[0] + v2[0]) / 3,
    (v0[1] + v1[1] + v2[1]) / 3,
    (v0[2] + v1[2] + v2[2]) / 3,
  ];
  const e1x = v1[0] - v0[0];
  const e1y = v1[1] - v0[1];
  const e1z = v1[2] - v0[2];
  const e2x = v2[0] - v0[0];
  const e2y = v2[1] - v0[1];
  const e2z = v2[2] - v0[2];

  let nx = e1y * e2z - e1z * e2y;
  let ny = e1z * e2x - e1x * e2z;
  let nz = e1x * e2y - e1y * e2x;
  const len = Math.hypot(nx, ny, nz);
  const area = 0.5 * len;
  if (len > 1e-9) {
    nx /= len;
    ny /= len;
    nz /= len;
  } else {
    nx = 0;
    ny = 1;
    nz = 0;
  }
  return { normal: [nx, ny, nz], area, centroid };
}

/**
 * Recomputes bounding box metadata across a list of 3D facets.
 */
export function computeGeometryBounds(facets: Facet3D[], fallbackPaper: PaperSpec): FoldedAirplaneGeometry['bounds'] {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (const facet of facets) {
    for (const v of facet.vertices) {
      if (v[0] < minX) minX = v[0];
      if (v[0] > maxX) maxX = v[0];
      if (v[1] < minY) minY = v[1];
      if (v[1] > maxY) maxY = v[1];
      if (v[2] < minZ) minZ = v[2];
      if (v[2] > maxZ) maxZ = v[2];
    }
  }

  if (!Number.isFinite(minX)) {
    const hw = fallbackPaper.width * 0.5;
    const hl = fallbackPaper.height * 0.5;
    return {
      minX: -hw,
      maxX: hw,
      minY: 0,
      maxY: 0,
      minZ: -hl,
      maxZ: hl,
      wingspan: fallbackPaper.width,
      length: fallbackPaper.height,
    };
  }

  return {
    minX,
    maxX,
    minY,
    maxY,
    minZ,
    maxZ,
    wingspan: maxX - minX,
    length: maxZ - minZ,
  };
}

/**
 * Builds a flat W x L sheet geometry lying on Y = 0 with 4 symmetric triangles meeting at centerline.
 */
export function buildFlatSheetGeometry(paper: PaperSpec): FoldedAirplaneGeometry {
  const halfW = paper.width * 0.5;
  const halfL = paper.height * 0.5;

  const tl: [number, number, number] = [-halfW, 0, -halfL];
  const tm: [number, number, number] = [0, 0, -halfL];
  const tr: [number, number, number] = [halfW, 0, -halfL];
  const bl: [number, number, number] = [-halfW, 0, halfL];
  const bm: [number, number, number] = [0, 0, halfL];
  const br: [number, number, number] = [halfW, 0, halfL];

  const makeTri = (
    id: string,
    v0: [number, number, number],
    v1: [number, number, number],
    v2: [number, number, number],
    role: Facet3D['facetRole']
  ): Facet3D => {
    const metrics = buildFacetMetrics(v0, v1, v2);
    return {
      id,
      vertices: [v0, v1, v2],
      uvs: [
        [0.5 + v0[0] / paper.width, 0.5 + v0[2] / paper.height],
        [0.5 + v1[0] / paper.width, 0.5 + v1[2] / paper.height],
        [0.5 + v2[0] / paper.width, 0.5 + v2[2] / paper.height],
      ],
      normal: metrics.normal,
      area: metrics.area,
      centroid: metrics.centroid,
      layerCount: 1,
      facetRole: role,
    };
  };

  // Counter-clockwise winding viewed from +Y produces normal (0, +1, 0)
  const facets: Facet3D[] = [
    makeTri('flat-l1', tl, bl, bm, 'wing-left'),
    makeTri('flat-l2', tl, bm, tm, 'wing-left'),
    makeTri('flat-r1', tm, bm, br, 'wing-right'),
    makeTri('flat-r2', tm, br, tr, 'wing-right'),
  ];

  const creaseLines3D: [[number, number, number], [number, number, number]][] = [
    [tm, bm],
  ];

  return {
    facets,
    creaseLines3D,
    bounds: computeGeometryBounds(facets, paper),
  };
}

/**
 * Ensures foldProgress = 0 always unfolds to a true flat W x L sheet,
 * smoothly blending from the flat sheet over early fold progress.
 */
export function blendFromFlatSheet(
  foldedGeom: FoldedAirplaneGeometry,
  paper: PaperSpec,
  foldProgress: number
): FoldedAirplaneGeometry {
  const p = Math.max(0, Math.min(1, foldProgress));
  if (p <= 1e-4) {
    return buildFlatSheetGeometry(paper);
  }
  if (p >= 0.15) {
    return foldedGeom;
  }

  // Smooth blend between flat sheet coordinates mapped from facet UVs and the early preset shape
  const blend = p / 0.15;
  const smooth = blend * blend * (3 - 2 * blend);

  const facets: Facet3D[] = foldedGeom.facets.map((f) => {
    const blendedVerts: [number, number, number][] = f.vertices.map((v, i) => {
      const uv = f.uvs[i] || [0.5 + v[0] / paper.width, 0.5 + v[2] / paper.height];
      const flatX = (uv[0] - 0.5) * paper.width;
      const flatY = 0;
      const flatZ = (uv[1] - 0.5) * paper.height;
      return [
        flatX + (v[0] - flatX) * smooth,
        flatY + (v[1] - flatY) * smooth,
        flatZ + (v[2] - flatZ) * smooth,
      ];
    });
    const metrics = buildFacetMetrics(blendedVerts[0], blendedVerts[1], blendedVerts[2]);
    return {
      ...f,
      vertices: blendedVerts,
      normal: metrics.normal,
      area: metrics.area,
      centroid: metrics.centroid,
      layerCount: Math.max(1, Math.round(1 + (f.layerCount - 1) * smooth)),
    };
  });

  const creaseLines3D = foldedGeom.creaseLines3D.map(([a, b]): [[number, number, number], [number, number, number]] => {
    const flatA: [number, number, number] = [a[0], 0, a[2]];
    const flatB: [number, number, number] = [b[0], 0, b[2]];
    return [
      [
        flatA[0] + (a[0] - flatA[0]) * smooth,
        flatA[1] + (a[1] - flatA[1]) * smooth,
        flatA[2] + (a[2] - flatA[2]) * smooth,
      ],
      [
        flatB[0] + (b[0] - flatB[0]) * smooth,
        flatB[1] + (b[1] - flatB[1]) * smooth,
        flatB[2] + (b[2] - flatB[2]) * smooth,
      ],
    ];
  });

  return {
    facets,
    creaseLines3D,
    bounds: computeGeometryBounds(facets, paper),
  };
}

/**
 * Interpolates a 3D vertex from a UV point lying on or inside a triangle using barycentric coordinates.
 */
function interpolateVertexOnTriangle(
  uv: Point2D,
  uvs: [number, number][],
  verts: [number, number, number][]
): [number, number, number] {
  const [a, b, c] = uvs;
  const denom = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
  if (Math.abs(denom) < 1e-10) {
    // Fallback to nearest UV vertex
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < 3; i++) {
      const d = Math.hypot(uv.x - uvs[i][0], uv.y - uvs[i][1]);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return [...verts[bestIdx]] as [number, number, number];
  }
  const w0 = ((b[1] - c[1]) * (uv.x - c[0]) + (c[0] - b[0]) * (uv.y - c[1])) / denom;
  const w1 = ((c[1] - a[1]) * (uv.x - c[0]) + (a[0] - c[0]) * (uv.y - c[1])) / denom;
  const w2 = 1 - w0 - w1;
  return [
    w0 * verts[0][0] + w1 * verts[1][0] + w2 * verts[2][0],
    w0 * verts[0][1] + w1 * verts[1][1] + w2 * verts[2][1],
    w0 * verts[0][2] + w1 * verts[1][2] + w2 * verts[2][2],
  ];
}

/**
 * Estimates the 3D hinge Y coordinate nearest to a normalized UV point on the active mesh.
 */
function sampleSheetY(uv: Point2D, facets: Facet3D[]): number {
  let bestDist = Infinity;
  let bestY = 0;
  for (const facet of facets) {
    for (let i = 0; i < 3; i++) {
      const d = Math.hypot(uv.x - facet.uvs[i][0], uv.y - facet.uvs[i][1]);
      if (d < bestDist) {
        bestDist = d;
        bestY = facet.vertices[i][1];
      }
    }
  }
  return bestY;
}

/**
 * Determines whether a sub-polygon belongs to the moving side specified by FoldStep.movingSide.
 */
function isPolygonOnMovingSide(
  pts: Point2D[],
  c1: Point2D,
  c2: Point2D,
  movingSide: FoldStep['movingSide']
): boolean {
  let cx = 0;
  let cy = 0;
  for (const pt of pts) {
    cx += pt.x;
    cy += pt.y;
  }
  cx /= pts.length;
  cy /= pts.length;
  const side = pointLineSide({ x: cx, y: cy }, c1, c2);
  if (Math.abs(side) < 1e-8) return false;

  const dx = c2.x - c1.x;
  const dy = c2.y - c1.y;
  // Normal pointing to positive `pointLineSide` in UV space (u=x right, v=y down)
  // pointLineSide = dx * (y - y1) - dy * (x - x1) -> normal is (-dy, +dx)
  const nx = -dy;
  const ny = dx;

  switch (movingSide) {
    case 'left':
      return nx !== 0 ? (side * nx < 0) : side < 0;
    case 'right':
      return nx !== 0 ? (side * nx > 0) : side > 0;
    case 'top':
      return ny !== 0 ? (side * ny < 0) : side < 0;
    case 'bottom':
      return ny !== 0 ? (side * ny > 0) : side > 0;
  }
}

/**
 * Applies user-authored 2D crease fold steps onto a 3D airplane geometry using
 * Sutherland-Hodgman polygon slicing and Rodrigues axis rotation.
 */
export function applyCustomFoldSteps(
  baseGeometry: FoldedAirplaneGeometry,
  paper: PaperSpec,
  customSteps: FoldStep[],
  foldProgress: number = 1.0
): FoldedAirplaneGeometry {
  if (!customSteps || customSteps.length === 0) {
    return baseGeometry;
  }

  const progress = Math.max(0, Math.min(1, foldProgress));
  let facets: Facet3D[] = baseGeometry.facets.map((f) => ({
    ...f,
    vertices: f.vertices.map((v) => [...v] as [number, number, number]),
    uvs: f.uvs.map((uv) => [...uv] as [number, number]),
    normal: [...f.normal] as [number, number, number],
    centroid: [...f.centroid] as [number, number, number],
  }));
  const creaseLines3D: [[number, number, number], [number, number, number]][] = [
    ...baseGeometry.creaseLines3D,
  ];

  for (const step of customSteps) {
    const c1: Point2D = { x: step.crease.x1, y: step.crease.y1 };
    const c2: Point2D = { x: step.crease.x2, y: step.crease.y2 };
    if (Math.hypot(c2.x - c1.x, c2.y - c1.y) < 1e-4) continue;

    // 3D hinge line derived from normalized UV endpoints
    const p0: [number, number, number] = [
      (c1.x - 0.5) * paper.width,
      sampleSheetY(c1, facets),
      (c1.y - 0.5) * paper.height,
    ];
    const p1: [number, number, number] = [
      (c2.x - 0.5) * paper.width,
      sampleSheetY(c2, facets),
      (c2.y - 0.5) * paper.height,
    ];
    const axisDir: [number, number, number] = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
    const axisLen = Math.hypot(axisDir[0], axisDir[1], axisDir[2]);
    if (axisLen < 1e-6) continue;

    const nextFacets: Facet3D[] = [];
    const angleMag = (Math.max(0, Math.min(180, step.angle)) * Math.PI) / 180.0 * progress;
    // Sample a point on the moving side to guarantee valley folds always lift (+Y) and mountain folds drop (-Y)
    const testSign = (rawAngle: number, samplePt: [number, number, number]): number => {
      const rotated = rotatePointAroundAxis(samplePt, p0, axisDir, rawAngle);
      const dy = rotated[1] - samplePt[1];
      if (step.isValley) {
        return dy >= 0 ? rawAngle : -rawAngle;
      }
      return dy <= 0 ? rawAngle : -rawAngle;
    };

    let creaseStarted = false;
    for (const facet of facets) {
      const poly = {
        id: facet.id,
        layerCount: facet.layerCount,
        points: facet.uvs.map(([x, y]) => ({ x, y })),
      };
      const sliced = slicePolygon2D(poly, c1, c2);
      const candidates = [sliced.left, sliced.right].filter((p): p is NonNullable<typeof p> => p !== null);

      for (let subIdx = 0; subIdx < candidates.length; subIdx++) {
        const subPoly = candidates[subIdx];
        const pts = subPoly.points;
        if (pts.length < 3) continue;

        const moving = isPolygonOnMovingSide(pts, c1, c2, step.movingSide);
        let signedAngle = 0;
        if (moving && angleMag > 1e-5) {
          const avgPt: Point2D = {
            x: pts.reduce((s, pt) => s + pt.x, 0) / pts.length,
            y: pts.reduce((s, pt) => s + pt.y, 0) / pts.length,
          };
          const avg3D = interpolateVertexOnTriangle(avgPt, facet.uvs, facet.vertices);
          signedAngle = testSign(angleMag, avg3D);
        }

        // Fan-triangulate the sliced convex polygon
        for (let t = 1; t < pts.length - 1; t++) {
          const triUVs: [number, number][] = [
            [pts[0].x, pts[0].y],
            [pts[t].x, pts[t].y],
            [pts[t + 1].x, pts[t + 1].y],
          ];
          const rawVerts = triUVs.map(([u, v]) =>
            interpolateVertexOnTriangle({ x: u, y: v }, facet.uvs, facet.vertices)
          );
          const triVerts: [number, number, number][] = moving && signedAngle !== 0
            ? rawVerts.map((v) => rotatePointAroundAxis(v, p0, axisDir, signedAngle))
            : rawVerts;

          const metrics = buildFacetMetrics(triVerts[0], triVerts[1], triVerts[2]);
          if (metrics.area < 1e-9) continue;

          nextFacets.push({
            ...facet,
            id: `${facet.id}-cf-${subIdx}-${t}`,
            vertices: triVerts,
            uvs: triUVs,
            normal: metrics.normal,
            area: metrics.area,
            centroid: metrics.centroid,
            layerCount: moving && step.angle >= 120 ? facet.layerCount + 1 : facet.layerCount,
          });
        }
      }
      creaseStarted = true;
    }

    if (creaseStarted) {
      facets = nextFacets;
      creaseLines3D.push([p0, p1]);
    }
  }

  return {
    facets,
    creaseLines3D,
    bounds: computeGeometryBounds(facets, paper),
  };
}

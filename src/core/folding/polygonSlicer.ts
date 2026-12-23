export interface Point2D {
  x: number;
  y: number;
}

export interface Polygon2D {
  points: Point2D[];
  layerCount: number;
  id: string;
}

/**
 * Determines which side of a directed line (p1 -> p2) a point p lies on.
 * > 0: Left side
 * < 0: Right side
 * = 0: Collinear / on the line
 */
export function pointLineSide(p: Point2D, p1: Point2D, p2: Point2D): number {
  return (p2.x - p1.x) * (p.y - p1.y) - (p2.y - p1.y) * (p.x - p1.x);
}

/**
 * Calculates intersection point of line segment (a -> b) with infinite line (p1 -> p2).
 */
export function segmentLineIntersection(
  a: Point2D,
  b: Point2D,
  p1: Point2D,
  p2: Point2D
): Point2D | null {
  const dxLine = p2.x - p1.x;
  const dyLine = p2.y - p1.y;

  const dxSeg = b.x - a.x;
  const dySeg = b.y - a.y;

  const denom = dxSeg * dyLine - dySeg * dxLine;
  if (Math.abs(denom) < 1e-10) {
    return null; // Parallel or degenerate
  }

  const num = (p1.x - a.x) * dyLine - (p1.y - a.y) * dxLine;
  const t = num / denom;

  // Clamp t to [0, 1] within numerical tolerance
  if (t < -1e-6 || t > 1 + 1e-6) {
    return null;
  }

  const clampedT = Math.max(0, Math.min(1, t));
  return {
    x: a.x + clampedT * dxSeg,
    y: a.y + clampedT * dySeg,
  };
}

/**
 * Sutherland-Hodgman polygon slicer.
 * Splits a 2D convex or simple polygon into two sub-polygons along a crease line.
 * Returns: { left: Polygon2D | null, right: Polygon2D | null }
 */
export function slicePolygon2D(
  poly: Polygon2D,
  p1: Point2D,
  p2: Point2D
): { left: Polygon2D | null; right: Polygon2D | null } {
  const pts = poly.points;
  const n = pts.length;
  if (n < 3) return { left: null, right: null };

  const leftPts: Point2D[] = [];
  const rightPts: Point2D[] = [];

  for (let i = 0; i < n; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % n];

    const currSide = pointLineSide(curr, p1, p2);
    const nextSide = pointLineSide(next, p1, p2);

    // Current point assignment
    if (currSide >= -1e-7) {
      leftPts.push(curr);
    }
    if (currSide <= 1e-7) {
      rightPts.push(curr);
    }

    // Check edge crossing
    if ((currSide > 1e-7 && nextSide < -1e-7) || (currSide < -1e-7 && nextSide > 1e-7)) {
      const inter = segmentLineIntersection(curr, next, p1, p2);
      if (inter) {
        // Prevent duplicate adjacent points
        if (
          leftPts.length === 0 ||
          Math.hypot(leftPts[leftPts.length - 1].x - inter.x, leftPts[leftPts.length - 1].y - inter.y) > 1e-6
        ) {
          leftPts.push(inter);
        }
        if (
          rightPts.length === 0 ||
          Math.hypot(rightPts[rightPts.length - 1].x - inter.x, rightPts[rightPts.length - 1].y - inter.y) > 1e-6
        ) {
          rightPts.push(inter);
        }
      }
    }
  }

  // Remove potential trailing duplicates
  cleanPolygonPoints(leftPts);
  cleanPolygonPoints(rightPts);

  const leftPoly: Polygon2D | null =
    leftPts.length >= 3
      ? {
          id: `${poly.id}-L`,
          points: leftPts,
          layerCount: poly.layerCount,
        }
      : null;

  const rightPoly: Polygon2D | null =
    rightPts.length >= 3
      ? {
          id: `${poly.id}-R`,
          points: rightPts,
          layerCount: poly.layerCount,
        }
      : null;

  return { left: leftPoly, right: rightPoly };
}

function cleanPolygonPoints(pts: Point2D[]) {
  if (pts.length < 3) return;
  for (let i = pts.length - 1; i > 0; i--) {
    if (Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y) < 1e-6) {
      pts.splice(i, 1);
    }
  }
  if (pts.length >= 2 && Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y) < 1e-6) {
    pts.pop();
  }
}

/**
 * Rotates a 3D point around an arbitrary axis passing through origin p0 with unit direction dir.
 * Rodrigues' rotation formula.
 */
export function rotatePointAroundAxis(
  p: [number, number, number],
  p0: [number, number, number],
  axisDir: [number, number, number],
  angleRad: number
): [number, number, number] {
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);

  // Vector from hinge point to p
  const vx = p[0] - p0[0];
  const vy = p[1] - p0[1];
  const vz = p[2] - p0[2];

  // Axis unit vector
  const len = Math.hypot(axisDir[0], axisDir[1], axisDir[2]);
  if (len < 1e-9) return p;
  const kx = axisDir[0] / len;
  const ky = axisDir[1] / len;
  const kz = axisDir[2] / len;

  // Dot product k . v
  const dot = kx * vx + ky * vy + kz * vz;

  // Cross product k x v
  const cx = ky * vz - kz * vy;
  const cy = kz * vx - kx * vz;
  const cz = kx * vy - ky * vx;

  // Rodrigues: v_rot = v * cos(theta) + (k x v) * sin(theta) + k * (k . v) * (1 - cos(theta))
  const rx = vx * cos + cx * sin + kx * dot * (1 - cos);
  const ry = vy * cos + cy * sin + ky * dot * (1 - cos);
  const rz = vz * cos + cz * sin + kz * dot * (1 - cos);

  return [p0[0] + rx, p0[1] + ry, p0[2] + rz];
}

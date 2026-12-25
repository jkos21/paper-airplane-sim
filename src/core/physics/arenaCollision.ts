export interface ArenaBounds {
  floorY: number;
  ceilingY: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const GYM_ARENA_BOUNDS: ArenaBounds = {
  floorY: 0.0,
  ceilingY: 12.0,
  minX: -12.15, // Inner face of left wall (-12.5 + 0.25 thickness + margin)
  maxX: 12.15,  // Inner face of right wall (12.5 - 0.25 thickness - margin)
  minZ: -35.65, // Inner face of far wall (-36 + 0.25 thickness + margin)
  maxZ: 5.65,   // Inner face of near wall (+6 - 0.25 thickness - margin)
};

export interface CollisionResult {
  hasCollided: boolean;
  isLanded: boolean;
  newPosition: [number, number, number];
  newVelocity: [number, number, number];
  newAngularVelocity: [number, number, number];
}

/**
 * Resolves collision against indoor gym floor, ceiling, and boundaries.
 * Models inelastic paper restitution, floor sliding friction, and rest threshold.
 */
export function resolveArenaCollision(
  pos: [number, number, number],
  vel: [number, number, number],
  angVel: [number, number, number],
  dt: number,
  bounds: ArenaBounds = GYM_ARENA_BOUNDS
): CollisionResult {
  let [px, py, pz] = pos;
  let [vx, vy, vz] = vel;
  let [wx, wy, wz] = angVel;
  let hasCollided = false;
  let isLanded = false;

  const floorThreshold = bounds.floorY + 0.015;

  // 1. FLOOR COLLISION
  if (py <= floorThreshold) {
    hasCollided = true;
    py = floorThreshold;

    // Upward floor reaction
    if (vy < 0) {
      const restitution = 0.12; // Inelastic paper bounce
      vy = -vy * restitution;
    }

    // Sliding kinetic friction on hardwood floor (mu ~ 0.3)
    const horizSpeed = Math.hypot(vx, vz);
    if (horizSpeed > 0.001) {
      const frictionDecel = 9.81 * 0.35 * dt;
      const newHorizSpeed = Math.max(0, horizSpeed - frictionDecel);
      const ratio = newHorizSpeed / horizSpeed;
      vx *= ratio;
      vz *= ratio;
    }

    // Frame-rate independent angular rotational damping on floor contact
    const angDamp = Math.pow(0.02, Math.max(0, dt));
    wx *= angDamp;
    wy *= angDamp;
    wz *= angDamp;

    // Settle / rest condition: low kinetic energy
    if (Math.hypot(vx, vy, vz) < 0.08) {
      vx = 0;
      vy = 0;
      vz = 0;
      wx = 0;
      wy = 0;
      wz = 0;
      isLanded = true;
    }
  }

  // 2. CEILING COLLISION
  if (py >= bounds.ceilingY) {
    py = bounds.ceilingY;
    if (vy > 0) vy = -vy * 0.2;
    hasCollided = true;
  }

  // 3. SIDEWALL BOUNDARIES
  if (px <= bounds.minX) {
    px = bounds.minX;
    if (vx < 0) vx = -vx * 0.25;
    hasCollided = true;
  } else if (px >= bounds.maxX) {
    px = bounds.maxX;
    if (vx > 0) vx = -vx * 0.25;
    hasCollided = true;
  }

  // 4. ENDWALL BOUNDARIES
  if (pz <= bounds.minZ) {
    pz = bounds.minZ;
    if (vz < 0) vz = -vz * 0.25;
    hasCollided = true;
  } else if (pz >= bounds.maxZ) {
    pz = bounds.maxZ;
    if (vz > 0) vz = -vz * 0.25;
    hasCollided = true;
  }

  return {
    hasCollided,
    isLanded,
    newPosition: [px, py, pz],
    newVelocity: [vx, vy, vz],
    newAngularVelocity: [wx, wy, wz],
  };
}

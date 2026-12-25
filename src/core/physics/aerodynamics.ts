import { Facet3D } from '../folding/foldTypes';

export interface AerodynamicForcesResult {
  totalForce: [number, number, number];   // [Fx, Fy, Fz] in world coordinates (Newtons)
  totalTorque: [number, number, number];  // [Tx, Ty, Tz] about CG in aircraft body coordinates (N * m)
  totalLift: number;                      // Newtons
  totalDrag: number;                      // Newtons
  liftToDrag: number;                     // L / D ratio
}

const AIR_DENSITY = 1.225; // kg / m^3 (standard sea-level air)
const STALL_ANGLE_RAD = (14.0 * Math.PI) / 180.0; // ~14 deg stall onset for sharp flat plates

/**
 * Computes aerodynamic forces and moments acting on the airplane
 * using Discrete-Facet Blade Element Theory.
 *
 * @param facets Airplane geometry facets in aircraft body frame
 * @param rCG Center of Mass offset in body frame
 * @param worldPos Aircraft position in world coordinates [x, y, z]
 * @param worldVel Aircraft velocity vector in world coordinates [vx, vy, vz]
 * @param quat Aircraft orientation quaternion [qx, qy, qz, qw]
 * @param angVel Angular velocity vector in body frame [wx, wy, wz] (rad/s)
 * @param groundAlt Ground level Y coordinate (m)
 * @param wingspan Aircraft wingspan (m)
 */
export function computeDiscreteFacetAerodynamics(
  facets: Facet3D[],
  rCG: [number, number, number],
  worldPos: [number, number, number],
  worldVel: [number, number, number],
  quat: [number, number, number, number],
  angVel: [number, number, number],
  groundAlt: number = 0,
  wingspan: number = 0.2
): AerodynamicForcesResult {
  const speed = Math.hypot(worldVel[0], worldVel[1], worldVel[2]);
  if (speed < 0.05) {
    return {
      totalForce: [0, 0, 0],
      totalTorque: [0, 0, 0],
      totalLift: 0,
      totalDrag: 0,
      liftToDrag: 0,
    };
  }

  // Ground effect factor: when aircraft height above ground is less than span / 2
  const heightAboveFloor = Math.max(0.01, worldPos[1] - groundAlt);
  let groundEffectBoost = 1.0;
  let groundEffectDragReduction = 1.0;
  if (heightAboveFloor < wingspan) {
    const ratio = heightAboveFloor / wingspan;
    groundEffectBoost = 1.0 + 0.25 * (1.0 - ratio);
    groundEffectDragReduction = Math.max(0.7, 0.7 + 0.3 * ratio);
  }

  let totalFx = 0, totalFy = 0, totalFz = 0;
  let totalTx = 0, totalTy = 0, totalTz = 0;
  let totalLiftSum = 0;
  let totalDragSum = 0;

  // Transform world velocity to body frame: v_body = q_conj * v_world * q
  const vBody = transformVectorByQuaternionInverse(worldVel, quat);

  for (const facet of facets) {
    // 1. Facet centroid relative to CG in body frame
    const rx = facet.centroid[0] - rCG[0];
    const ry = facet.centroid[1] - rCG[1];
    const rz = facet.centroid[2] - rCG[2];

    // 2. Local relative airflow in body frame:
    // v_rel = v_body + omega x (centroid - r_CG)
    const vRelX = vBody[0] + (angVel[1] * rz - angVel[2] * ry);
    const vRelY = vBody[1] + (angVel[2] * rx - angVel[0] * rz);
    const vRelZ = vBody[2] + (angVel[0] * ry - angVel[1] * rx);

    const vRelMag = Math.hypot(vRelX, vRelY, vRelZ);
    if (vRelMag < 0.01) continue;

    // Unit relative wind
    const uVx = vRelX / vRelMag;
    const uVy = vRelY / vRelMag;
    const uVz = vRelZ / vRelMag;

    // 3. Angle of attack:
    // For flat plate with outward normal n = [nx, ny, nz]
    const nx = facet.normal[0];
    const ny = facet.normal[1];
    const nz = facet.normal[2];

    // Dot product with normal: sin(alpha)
    // When airflow hits bottom surface (positive angle of attack), dot product (n . -uV) > 0
    const sinAlpha = -(nx * uVx + ny * uVy + nz * uVz);
    const alpha = Math.asin(Math.max(-1.0, Math.min(1.0, sinAlpha)));

    // 4. Low-Reynolds Flat Plate Aerodynamic Coefficients
    // Attached flow factor: transitions to stalled separated flow past ~14 degrees
    const fAttached = Math.exp(-Math.pow(alpha / STALL_ANGLE_RAD, 2));

    // Normal force coefficient CN
    // Pre-stall: 2 * sin(alpha) * cos(alpha) (linear thin airfoil lift)
    // Post-stall: 2 * sin(alpha)^2 * sgn(alpha) (flat plate cross-flow drag)
    const cnAttached = 2.0 * Math.sin(alpha) * Math.cos(alpha);
    const cnStalled = 2.0 * Math.sign(alpha) * Math.pow(Math.sin(alpha), 2);
    const CN = (cnAttached * fAttached + cnStalled * (1.0 - fAttached)) * groundEffectBoost;

    // Tangential skin friction, profile drag & finite-span vortex drag
    // (Flat-plate pressure drag -CN * sin(alpha) is already included in the normal force vector fn)
    const CD0 = (0.018 + 0.003 * Math.min(6, facet.layerCount)) * groundEffectDragReduction;
    const CD_vortex = 0.12 * CN * CN;
    const CD = CD0 + CD_vortex;

    // Dynamic pressure: q = 0.5 * rho * v^2
    const qAero = 0.5 * AIR_DENSITY * vRelMag * vRelMag * facet.area;

    // Normal force vector in body frame (acts along facet normal toward low-pressure side)
    const fnX = CN * qAero * nx;
    const fnY = CN * qAero * ny;
    const fnZ = CN * qAero * nz;

    // Parasitic + vortex drag force vector opposes relative airflow (-uV)
    const fdX = -CD * qAero * uVx;
    const fdY = -CD * qAero * uVy;
    const fdZ = -CD * qAero * uVz;

    // Combined facet aerodynamic force in body frame
    const fBodyX = fnX + fdX;
    const fBodyY = fnY + fdY;
    const fBodyZ = fnZ + fdZ;

    // True flow-relative drag and perpendicular lift components
    const flowProj = fBodyX * uVx + fBodyY * uVy + fBodyZ * uVz;
    const facetDrag = Math.max(0, -flowProj);
    const fLiftY = fBodyY - flowProj * uVy;
    const facetLift = Math.max(0, fLiftY);
    totalLiftSum += facetLift;
    totalDragSum += facetDrag;

    // Aerodynamic torque about CG in body frame: tau = r x F
    const tauBodyX = ry * fBodyZ - rz * fBodyY;
    const tauBodyY = rz * fBodyX - rx * fBodyZ;
    const tauBodyZ = rx * fBodyY - ry * fBodyX;

    // Transform forces to world frame; keep torques in body frame for Euler's equations
    const fWorld = transformVectorByQuaternion(
      [fBodyX, fBodyY, fBodyZ],
      quat
    );

    totalFx += fWorld[0];
    totalFy += fWorld[1];
    totalFz += fWorld[2];

    totalTx += tauBodyX;
    totalTy += tauBodyY;
    totalTz += tauBodyZ;
  }

  // Viscous / rotational aerodynamic angular damping in body frame: tau_damp = -k_damp * omega
  // High aspect ratio paper planes experience roll, pitch, and yaw damping
  const dampFactor = 0.00015 * speed;
  totalTx += -angVel[0] * dampFactor;
  totalTy += -angVel[1] * dampFactor * 1.5;
  totalTz += -angVel[2] * dampFactor;

  const lOverD = totalDragSum > 1e-6 ? totalLiftSum / totalDragSum : 0;

  return {
    totalForce: [totalFx, totalFy, totalFz],
    totalTorque: [totalTx, totalTy, totalTz],
    totalLift: totalLiftSum,
    totalDrag: totalDragSum,
    liftToDrag: lOverD,
  };
}

/**
 * Quaternion vector rotation: v' = q * v * q^-1
 */
export function transformVectorByQuaternion(
  v: [number, number, number],
  q: [number, number, number, number]
): [number, number, number] {
  const [vx, vy, vz] = v;
  const [qx, qy, qz, qw] = q;

  // t = 2 * cross(q.xyz, v)
  const tx = 2 * (qy * vz - qz * vy);
  const ty = 2 * (qz * vx - qx * vz);
  const tz = 2 * (qx * vy - qy * vx);

  // v' = v + qw * t + cross(q.xyz, t)
  return [
    vx + qw * tx + (qy * tz - qz * ty),
    vy + qw * ty + (qz * tx - qx * tz),
    vz + qw * tz + (qx * ty - qy * tx),
  ];
}

/**
 * Quaternion vector inverse rotation: v' = q^-1 * v * q
 */
export function transformVectorByQuaternionInverse(
  v: [number, number, number],
  q: [number, number, number, number]
): [number, number, number] {
  // Conjugate quaternion for unit quaternion: [-qx, -qy, -qz, qw]
  return transformVectorByQuaternion(v, [-q[0], -q[1], -q[2], q[3]]);
}

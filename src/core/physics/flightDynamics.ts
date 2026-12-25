import { AircraftState, Facet3D } from '../folding/foldTypes';
import { MassProperties } from '../paper/massCalculator';
import { computeDiscreteFacetAerodynamics } from './aerodynamics';
import { resolveArenaCollision } from './arenaCollision';

const GRAVITY = -9.80665; // m/s^2 along Y

export interface SimulationStepResult {
  state: AircraftState;
  liftToDrag: number;
  instantGForce: number;
}

/**
 * Inverts a 3x3 inertia matrix using Cramer's rule.
 */
function invert3x3(m: [[number, number, number], [number, number, number], [number, number, number]]): [[number, number, number], [number, number, number], [number, number, number]] {
  const [
    [a, b, c],
    [d, e, f],
    [g, h, i]
  ] = m;

  const det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  if (Math.abs(det) < 1e-12) {
    const invDiag = 1.0 / Math.max(1e-6, a);
    return [
      [invDiag, 0, 0],
      [0, invDiag, 0],
      [0, 0, invDiag],
    ];
  }

  const invDet = 1.0 / det;
  return [
    [(e * i - f * h) * invDet, (c * h - b * i) * invDet, (b * f - c * e) * invDet],
    [(f * g - d * i) * invDet, (a * i - c * g) * invDet, (c * d - a * f) * invDet],
    [(d * h - e * g) * invDet, (b * g - a * h) * invDet, (a * e - b * d) * invDet],
  ];
}

/**
 * Multiplies a 3x3 matrix by a 3D vector.
 */
function mat3Vec3(
  m: [[number, number, number], [number, number, number], [number, number, number]],
  v: [number, number, number]
): [number, number, number] {
  return [
    m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
    m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
    m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
  ];
}

/**
 * 3D vector cross product: a x b
 */
function cross3(a: [number, number, number], b: [number, number, number]): [number, number, number] {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

/**
 * Advances the aircraft dynamic state by dt (seconds)
 * using sub-stepped numerical integration of 6-DOF low-Reynolds equations of motion.
 */
export function stepAircraftDynamics(
  state: AircraftState,
  facets: Facet3D[],
  massProps: MassProperties,
  dt: number,
  substeps: number = 4
): SimulationStepResult {
  if (!state.isAirborne || state.isLanded || dt <= 0 || !Number.isFinite(dt)) {
    return {
      state,
      liftToDrag: state.lastLiftToDrag,
      instantGForce: 1.0,
    };
  }

  const safeSubsteps = Math.max(1, Math.floor(substeps));
  const subDt = dt / safeSubsteps;
  const mass = Math.max(0.001, massProps.mass);
  const invI = invert3x3(massProps.inertiaTensor);

  let [px, py, pz] = state.position;
  let [vx, vy, vz] = state.velocity;
  let [qx, qy, qz, qw] = state.quaternion;
  let [wx, wy, wz] = state.angularVelocity;
  let flightTime = state.flightTime;
  let distanceFlown = state.distanceFlown;
  let maxAltitude = state.maxAltitude;
  let maxSpeed = state.maxSpeed;
  let isAirborne: boolean = state.isAirborne;
  let isLanded: boolean = state.isLanded;
  let lastL_D = state.lastLiftToDrag;
  let lastG = state.currentGForce;

  const startX = px;
  const startZ = pz;

  for (let s = 0; s < safeSubsteps; s++) {
    // 1. Aerodynamic computation
    const aero = computeDiscreteFacetAerodynamics(
      facets,
      massProps.centerOfMass,
      [px, py, pz],
      [vx, vy, vz],
      [qx, qy, qz, qw],
      [wx, wy, wz],
      0.0,
      massProps.wingspan
    );
    lastL_D = aero.liftToDrag;

    // 2. Translational Forces: F_total = F_aero + F_gravity
    const fx = aero.totalForce[0];
    const fy = aero.totalForce[1] + mass * GRAVITY;
    const fz = aero.totalForce[2];

    const ax = fx / mass;
    const ay = fy / mass;
    const az = fz / mass;

    // G-Force estimation: magnitude of non-gravitational acceleration divided by 9.81
    lastG = Math.hypot(fx, aero.totalForce[1], fz) / (mass * 9.81);

    // Integrate linear velocity: v += a * dt
    vx += ax * subDt;
    vy += ay * subDt;
    vz += az * subDt;

    // Speed damping ceiling for stability
    const currentSpeed = Math.hypot(vx, vy, vz);
    if (currentSpeed > 35) {
      const scale = 35 / currentSpeed;
      vx *= scale;
      vy *= scale;
      vz *= scale;
    }

    // Integrate position: p += v * dt
    px += vx * subDt;
    py += vy * subDt;
    pz += vz * subDt;

    // 3. Rotational Dynamics (Euler equations):
    // I * d_omega/dt = tau - omega x (I * omega)
    const I_omega = mat3Vec3(massProps.inertiaTensor, [wx, wy, wz]);
    const gyroscopicTorque = cross3([wx, wy, wz], I_omega);

    const netTorque: [number, number, number] = [
      aero.totalTorque[0] - gyroscopicTorque[0],
      aero.totalTorque[1] - gyroscopicTorque[1],
      aero.totalTorque[2] - gyroscopicTorque[2],
    ];

    const angAccel = mat3Vec3(invI, netTorque);

    // Angular velocity integration
    wx += angAccel[0] * subDt;
    wy += angAccel[1] * subDt;
    wz += angAccel[2] * subDt;

    // Dampen excessive spins for simulation smoothness
    const spinRate = Math.hypot(wx, wy, wz);
    if (spinRate > 40) {
      const scale = 40 / spinRate;
      wx *= scale;
      wy *= scale;
      wz *= scale;
    }

    // 4. Quaternion Orientation Integration:
    // dq/dt = 0.5 * q (x) [wx, wy, wz, 0]
    const halfDt = 0.5 * subDt;
    const dqx = halfDt * (qw * wx + qy * wz - qz * wy);
    const dqy = halfDt * (qw * wy + qz * wx - qx * wz);
    const dqz = halfDt * (qw * wz + qx * wy - qy * wx);
    const dqw = halfDt * (-qx * wx - qy * wy - qz * wz);

    qx += dqx;
    qy += dqy;
    qz += dqz;
    qw += dqw;

    // Normalize quaternion
    const qLen = Math.hypot(qx, qy, qz, qw);
    if (qLen > 1e-9) {
      qx /= qLen;
      qy /= qLen;
      qz /= qLen;
      qw /= qLen;
    }

    // 5. Arena Ground & Boundaries Collision
    const collision = resolveArenaCollision([px, py, pz], [vx, vy, vz], [wx, wy, wz], subDt);
    px = collision.newPosition[0];
    py = collision.newPosition[1];
    pz = collision.newPosition[2];

    vx = collision.newVelocity[0];
    vy = collision.newVelocity[1];
    vz = collision.newVelocity[2];

    wx = collision.newAngularVelocity[0];
    wy = collision.newAngularVelocity[1];
    wz = collision.newAngularVelocity[2];

    if (collision.isLanded) {
      isAirborne = false;
      isLanded = true;
      break;
    }
  }

  // Numerical NaN safety guard
  const valuesFinite =
    Number.isFinite(px) && Number.isFinite(py) && Number.isFinite(pz) &&
    Number.isFinite(vx) && Number.isFinite(vy) && Number.isFinite(vz) &&
    Number.isFinite(qx) && Number.isFinite(qy) && Number.isFinite(qz) && Number.isFinite(qw) &&
    Number.isFinite(wx) && Number.isFinite(wy) && Number.isFinite(wz) &&
    Number.isFinite(lastL_D) && Number.isFinite(lastG);

  if (!valuesFinite) {
    return {
      state,
      liftToDrag: Number.isFinite(state.lastLiftToDrag) ? state.lastLiftToDrag : 0,
      instantGForce: 1.0,
    };
  }

  // Update telemetry metrics
  flightTime += dt;
  const frameTravel = Math.hypot(px - startX, pz - startZ);
  distanceFlown += frameTravel;
  if (py > maxAltitude) maxAltitude = py;
  const currentSpeed = Math.hypot(vx, vy, vz);
  if (currentSpeed > maxSpeed) maxSpeed = currentSpeed;

  const newState: AircraftState = {
    position: [px, py, pz],
    velocity: [vx, vy, vz],
    quaternion: [qx, qy, qz, qw],
    angularVelocity: [wx, wy, wz],
    mass,
    centerOfMass: massProps.centerOfMass,
    neutralPoint: massProps.neutralPoint,
    staticMargin: massProps.staticMargin,
    isAirborne,
    isLanded,
    flightTime,
    distanceFlown,
    maxAltitude,
    maxSpeed,
    lastLiftToDrag: lastL_D,
    currentGForce: lastG,
  };

  return {
    state: newState,
    liftToDrag: lastL_D,
    instantGForce: lastG,
  };
}

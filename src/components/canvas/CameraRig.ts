import * as THREE from 'three';
import { CameraMode } from '../../state/useAirplaneStore';

export const updateCameraRig = (
  camera: THREE.PerspectiveCamera,
  cameraMode: CameraMode,
  pos: [number, number, number],
  quat: [number, number, number, number],
  _vel: [number, number, number],
  isStudio: boolean,
  orbit: { yaw: number; pitch: number; distance: number },
  dt: number
) => {
  const targetVec = new THREE.Vector3(...pos);
  const targetQ = new THREE.Quaternion(...quat);
  const safeDt = Math.max(0.001, dt);

  if (isStudio || cameraMode === 'orbit') {
    // Studio or Orbit Mode: Spherical orbit around target with level horizon
    const cosPitch = Math.cos(orbit.pitch);
    const sinPitch = Math.sin(orbit.pitch);
    const sinYaw = Math.sin(orbit.yaw);
    const cosYaw = Math.cos(orbit.yaw);

    const cx = targetVec.x + orbit.distance * cosPitch * sinYaw;
    const cy = targetVec.y + orbit.distance * sinPitch;
    const cz = targetVec.z + orbit.distance * cosPitch * cosYaw;

    const alpha = 1 - Math.exp(-8.0 * safeDt);
    camera.up.set(0, 1, 0);
    camera.position.lerp(new THREE.Vector3(cx, cy, cz), alpha);
    camera.lookAt(targetVec);
    return;
  }

  if (cameraMode === 'cockpit') {
    // Cockpit First-Person: Placed slightly above aircraft nose, looking forward
    const cockpitOffset = new THREE.Vector3(0, 0.015, -0.06).applyQuaternion(targetQ);
    const eyePos = targetVec.clone().add(cockpitOffset);

    // Look target forward along nose (-Z in body frame)
    const forwardVec = new THREE.Vector3(0, 0, -5).applyQuaternion(targetQ);
    const lookTarget = eyePos.clone().add(forwardVec);

    camera.position.copy(eyePos);
    camera.up.set(0, 1, 0).applyQuaternion(targetQ);
    camera.lookAt(lookTarget);
    return;
  }

  if (cameraMode === 'spotter') {
    // Ground Spotter: Fixed camera near throw line tracking aircraft
    const spotterPos = new THREE.Vector3(2.5, 1.6, 2.0);
    const alpha = 1 - Math.exp(-3.2 * safeDt);
    camera.position.lerp(spotterPos, alpha);
    camera.up.set(0, 1, 0);
    camera.lookAt(targetVec);
    return;
  }

  // Smooth Chase Cam (Default flight mode)
  // Positioned 0.85m behind (+Z in body) and 0.28m above (+Y in body)
  const chaseDist = 0.85;
  const chaseHeight = 0.28;
  const chaseOffset = new THREE.Vector3(0, chaseHeight, chaseDist).applyQuaternion(targetQ);
  const desiredCamPos = targetVec.clone().add(chaseOffset);

  // Avoid clipping through gymnasium floor
  if (desiredCamPos.y < 0.15) desiredCamPos.y = 0.15;

  const alpha = 1 - Math.exp(-9.0 * safeDt);
  camera.position.lerp(desiredCamPos, alpha);
  camera.up.set(0, 1, 0);

  // Look ahead in the direction of flight
  const lookAheadDist = 1.5;
  const forwardDir = new THREE.Vector3(0, 0, -lookAheadDist).applyQuaternion(targetQ);
  const lookTarget = targetVec.clone().add(forwardDir);
  camera.lookAt(lookTarget);
};

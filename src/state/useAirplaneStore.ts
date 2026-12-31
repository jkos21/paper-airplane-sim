import { useState, useEffect, useCallback, useMemo } from 'react';
import { PaperSpec, DEFAULT_PAPER, PAPER_PRESETS } from '../core/paper/paperTypes';
import {
  TweakableParams,
  AircraftState,
  FoldedAirplaneGeometry,
  CreaseLine,
  FoldStep,
} from '../core/folding/foldTypes';
import { DEFAULT_PRESET, getPresetById } from '../core/folding/presets';
import { applyCustomFoldSteps, blendFromFlatSheet } from '../core/folding/customFoldEngine';
import { calculateMassAndAerodynamics, MassProperties } from '../core/paper/massCalculator';
import { pingFeature } from '../utils/featurePing';

export type AppMode = 'studio' | 'flight';
export type CameraMode = 'chase' | 'cockpit' | 'spotter' | 'orbit';

export interface VisualToggles {
  showCG: boolean;
  showNeutralPoint: boolean;
  showCreases: boolean;
  showRibbon: boolean;
  showAeroVectors: boolean;
}

export interface LaunchParams {
  velocity: number;     // m/s (2 to 15)
  pitch: number;        // degrees (-20 to +30)
  roll: number;         // degrees (-30 to +30)
  yaw: number;          // degrees (-45 to +45)
  height: number;       // meters (1.0 to 3.0)
}

export interface TrajectoryPoint {
  position: [number, number, number];
  speed: number;
}

export interface AirplaneStoreState {
  mode: AppMode;
  presetId: string;
  paper: PaperSpec;
  params: TweakableParams;
  foldProgress: number; // 0 (unfolded sheet) -> 1 (fully folded)
  cameraMode: CameraMode;
  visualToggles: VisualToggles;
  launchParams: LaunchParams;
  aircraftState: AircraftState;
  trajectory: TrajectoryPoint[];
  customCreases: CreaseLine[];
  customFoldSteps: FoldStep[];
  activeStepIndex: number;
}

function mulQuat(
  a: [number, number, number, number],
  b: [number, number, number, number]
): [number, number, number, number] {
  const [ax, ay, az, aw] = a;
  const [bx, by, bz, bw] = b;
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
}

/**
 * Computes initial world position, velocity vector, and body quaternion
 * using intrinsic Euler composition q = qYaw * qPitch * qRoll so the velocity
 * vector always aligns strictly with the aircraft forward axis (-Z).
 */
export function computeLaunchTransform(lp: LaunchParams): {
  position: [number, number, number];
  velocity: [number, number, number];
  quaternion: [number, number, number, number];
} {
  const pitchRad = (lp.pitch * Math.PI) / 180.0;
  const rollRad = (lp.roll * Math.PI) / 180.0;
  const yawRad = (lp.yaw * Math.PI) / 180.0;

  // Yaw about +Y by -yawRad (+yaw aims starboard / +X)
  const qYaw: [number, number, number, number] = [0, Math.sin(-yawRad / 2), 0, Math.cos(-yawRad / 2)];
  // Pitch about local +X by +pitchRad (+pitch lifts nose -Z toward +Y)
  const qPitch: [number, number, number, number] = [Math.sin(pitchRad / 2), 0, 0, Math.cos(pitchRad / 2)];
  // Bank/roll about local forward -Z by +rollRad (i.e. local +Z by -rollRad; +roll banks right wing down)
  const qRoll: [number, number, number, number] = [0, 0, Math.sin(-rollRad / 2), Math.cos(-rollRad / 2)];

  const rawQ = mulQuat(mulQuat(qYaw, qPitch), qRoll);
  const qLen = Math.hypot(rawQ[0], rawQ[1], rawQ[2], rawQ[3]) || 1;
  const quaternion: [number, number, number, number] = [
    rawQ[0] / qLen,
    rawQ[1] / qLen,
    rawQ[2] / qLen,
    rawQ[3] / qLen,
  ];

  const vInit = lp.velocity;
  const velocity: [number, number, number] = [
    Math.sin(yawRad) * Math.cos(pitchRad) * vInit,
    Math.sin(pitchRad) * vInit,
    -Math.cos(yawRad) * Math.cos(pitchRad) * vInit,
  ];

  return {
    position: [0, lp.height, 0],
    velocity,
    quaternion,
  };
}

// Global state container for cross-component subscription
let storeState: AirplaneStoreState = {
  mode: 'studio',
  presetId: DEFAULT_PRESET.id,
  paper: { ...DEFAULT_PAPER },
  params: { ...DEFAULT_PRESET.defaultParams },
  foldProgress: 1.0,
  cameraMode: 'chase',
  visualToggles: {
    showCG: true,
    showNeutralPoint: true,
    showCreases: true,
    showRibbon: true,
    showAeroVectors: false,
  },
  launchParams: {
    velocity: 8.0,
    pitch: 5.0,
    roll: 0.0,
    yaw: 0.0,
    height: 1.7,
  },
  aircraftState: {
    position: [0, 1.7, 0],
    velocity: [0, 0, -8.0],
    quaternion: [0, 0, 0, 1],
    angularVelocity: [0, 0, 0],
    mass: 0.005,
    centerOfMass: [0, 0, 0],
    neutralPoint: [0, 0, 0.02],
    staticMargin: 0.02,
    isAirborne: false,
    isLanded: false,
    flightTime: 0,
    distanceFlown: 0,
    maxAltitude: 1.7,
    maxSpeed: 8.0,
    lastLiftToDrag: 0,
    currentGForce: 1.0,
  },
  trajectory: [],
  customCreases: [],
  customFoldSteps: [],
  activeStepIndex: DEFAULT_PRESET.foldSteps.length - 1,
};

const listeners = new Set<() => void>();

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

export function useAirplaneStore() {
  const [state, setState] = useState<AirplaneStoreState>(storeState);

  useEffect(() => {
    const handleChange = () => {
      setState({ ...storeState });
    };
    listeners.add(handleChange);
    return () => {
      listeners.delete(handleChange);
    };
  }, []);

  const activePreset = useMemo(() => {
    return getPresetById(state.presetId);
  }, [state.presetId]);

  // Generate folded geometry from active preset, flat-sheet blend, and custom 2D fold steps
  const geometry: FoldedAirplaneGeometry = useMemo(() => {
    const presetGeom = activePreset.generateGeometry(state.paper, state.params, state.foldProgress);
    const blendedGeom = blendFromFlatSheet(presetGeom, state.paper, state.foldProgress);
    return applyCustomFoldSteps(blendedGeom, state.paper, state.customFoldSteps, state.foldProgress);
  }, [activePreset, state.paper, state.params, state.foldProgress, state.customFoldSteps]);

  // Mass, CG, NP calculations
  const massProps: MassProperties = useMemo(() => {
    return calculateMassAndAerodynamics(state.paper, geometry.facets);
  }, [state.paper, geometry.facets]);

  // Action: Reset Flight
  const resetFlight = useCallback(() => {
    const lp = storeState.launchParams;
    const { position: startPos, velocity, quaternion } = computeLaunchTransform(lp);

    storeState.aircraftState = {
      position: startPos,
      velocity,
      quaternion,
      angularVelocity: [0, 0, 0],
      mass: massProps.mass,
      centerOfMass: massProps.centerOfMass,
      neutralPoint: massProps.neutralPoint,
      staticMargin: massProps.staticMargin,
      isAirborne: false,
      isLanded: false,
      flightTime: 0,
      distanceFlown: 0,
      maxAltitude: lp.height,
      maxSpeed: lp.velocity,
      lastLiftToDrag: 0,
      currentGForce: 1.0,
    };

    storeState.trajectory = [{ position: startPos, speed: lp.velocity }];
    emitChange();
  }, [massProps]);

  // Action: Set Mode
  const setMode = useCallback((mode: AppMode) => {
    pingFeature(mode === 'flight' ? 'flight-arena' : 'studio');
    storeState.mode = mode;
    if (mode === 'flight' && !storeState.aircraftState.isAirborne) {
      // Setup ready position
      resetFlight();
      return;
    }
    emitChange();
  }, [resetFlight]);

  // Action: Select Preset
  const setPreset = useCallback((presetId: string) => {
    pingFeature('preset-select');
    const p = getPresetById(presetId);
    storeState.presetId = presetId;
    storeState.params = { ...p.defaultParams };
    storeState.activeStepIndex = p.foldSteps.length - 1;
    storeState.foldProgress = 1.0;
    emitChange();
  }, []);

  // Action: Update Paper
  const setPaper = useCallback((paper: PaperSpec) => {
    storeState.paper = paper;
    emitChange();
  }, []);

  // Action: Select Standard Paper Preset
  const selectPaperPreset = useCallback((key: string) => {
    const preset = PAPER_PRESETS[key];
    if (preset) {
      storeState.paper = { ...preset };
      emitChange();
    }
  }, []);

  // Action: Update Parametric Sliders
  const updateParams = useCallback((partial: Partial<TweakableParams>) => {
    storeState.params = { ...storeState.params, ...partial };
    emitChange();
  }, []);

  // Action: Scrub Fold Progress (keeps activeStepIndex synced)
  const setFoldProgress = useCallback((progress: number) => {
    const clamped = Math.max(0, Math.min(1, progress));
    const steps = activePreset.foldSteps;
    storeState.foldProgress = clamped;
    storeState.activeStepIndex = clamped <= 0
      ? 0
      : Math.min(steps.length - 1, Math.floor(clamped * steps.length));
    emitChange();
  }, [activePreset]);

  // Action: Step through fold steps
  const setActiveStepIndex = useCallback((index: number) => {
    const steps = activePreset.foldSteps;
    const clamped = Math.max(0, Math.min(steps.length - 1, index));
    storeState.activeStepIndex = clamped;
    storeState.foldProgress = steps.length > 1 ? clamped / (steps.length - 1) : 1.0;
    emitChange();
  }, [activePreset]);

  // Action: Toggle Visuals
  const toggleVisual = useCallback((key: keyof VisualToggles) => {
    storeState.visualToggles = {
      ...storeState.visualToggles,
      [key]: !storeState.visualToggles[key],
    };
    emitChange();
  }, []);

  // Action: Update Launch Parameters
  const updateLaunchParams = useCallback((partial: Partial<LaunchParams>) => {
    storeState.launchParams = { ...storeState.launchParams, ...partial };
    emitChange();
  }, []);

  // Action: Set Camera Mode
  const setCameraMode = useCallback((cam: CameraMode) => {
    storeState.cameraMode = cam;
    emitChange();
  }, []);

  // Action: Launch Airplane!
  const launchAirplane = useCallback(() => {
    pingFeature('flight-arena');
    resetFlight();
    storeState.aircraftState.isAirborne = true;
    storeState.mode = 'flight';
    emitChange();
  }, [resetFlight]);

  // Action: Step dynamics frame
  const updateDynamics = useCallback((nextState: AircraftState, newPoint?: TrajectoryPoint) => {
    storeState.aircraftState = nextState;
    if (newPoint) {
      // Append point to trajectory (cap at 600 points for high performance)
      if (storeState.trajectory.length > 600) {
        storeState.trajectory.shift();
      }
      storeState.trajectory.push(newPoint);
    }
    emitChange();
  }, []);

  // Action: Add Custom Crease Line (wraps as a default valley fold step)
  const addCustomCrease = useCallback((crease: CreaseLine) => {
    const midX = (crease.x1 + crease.x2) * 0.5;
    const step: FoldStep = {
      id: crease.id,
      name: `Custom Fold ${storeState.customFoldSteps.length + 1}`,
      crease,
      angle: 60,
      isValley: true,
      movingSide: midX < 0.5 ? 'left' : 'right',
    };
    storeState.customFoldSteps = [...storeState.customFoldSteps, step];
    storeState.customCreases = storeState.customFoldSteps.map((s) => s.crease);
    emitChange();
  }, []);

  // Action: Add Custom Fold Step
  const addCustomFoldStep = useCallback((step: FoldStep) => {
    storeState.customFoldSteps = [...storeState.customFoldSteps, step];
    storeState.customCreases = storeState.customFoldSteps.map((s) => s.crease);
    emitChange();
  }, []);

  // Action: Remove Custom Fold Step
  const removeCustomFoldStep = useCallback((id: string) => {
    storeState.customFoldSteps = storeState.customFoldSteps.filter((s) => s.id !== id);
    storeState.customCreases = storeState.customFoldSteps.map((s) => s.crease);
    emitChange();
  }, []);

  // Action: Clear Custom Creases
  const clearCustomCreases = useCallback(() => {
    storeState.customFoldSteps = [];
    storeState.customCreases = [];
    emitChange();
  }, []);

  return {
    ...state,
    activePreset,
    geometry,
    massProps,
    setMode,
    setPreset,
    setPaper,
    selectPaperPreset,
    updateParams,
    setFoldProgress,
    setActiveStepIndex,
    toggleVisual,
    updateLaunchParams,
    setCameraMode,
    resetFlight,
    launchAirplane,
    updateDynamics,
    addCustomCrease,
    addCustomFoldStep,
    removeCustomFoldStep,
    clearCustomCreases,
  };
}

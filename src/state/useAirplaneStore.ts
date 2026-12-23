import { useState, useEffect, useCallback, useMemo } from 'react';
import { PaperSpec, DEFAULT_PAPER, PAPER_PRESETS } from '../core/paper/paperTypes';
import {
  TweakableParams,
  AircraftState,
  FoldedAirplaneGeometry,
  CreaseLine,
} from '../core/folding/foldTypes';
import { ALL_PRESETS, DEFAULT_PRESET, getPresetById } from '../core/folding/presets';
import { calculateMassAndAerodynamics, MassProperties } from '../core/paper/massCalculator';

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
  activeStepIndex: number;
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

  // Generate folded geometry from active preset and params
  const geometry: FoldedAirplaneGeometry = useMemo(() => {
    return activePreset.generateGeometry(state.paper, state.params, state.foldProgress);
  }, [activePreset, state.paper, state.params, state.foldProgress]);

  // Mass, CG, NP calculations
  const massProps: MassProperties = useMemo(() => {
    return calculateMassAndAerodynamics(state.paper, geometry.facets);
  }, [state.paper, geometry.facets]);

  // Action: Set Mode
  const setMode = useCallback((mode: AppMode) => {
    storeState.mode = mode;
    if (mode === 'flight' && !storeState.aircraftState.isAirborne) {
      // Setup ready position
      resetFlight();
    }
    emitChange();
  }, []);

  // Action: Select Preset
  const setPreset = useCallback((presetId: string) => {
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

  // Action: Scrub Fold Progress
  const setFoldProgress = useCallback((progress: number) => {
    storeState.foldProgress = Math.max(0, Math.min(1, progress));
    emitChange();
  }, []);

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

  // Action: Reset Flight
  const resetFlight = useCallback(() => {
    const lp = storeState.launchParams;
    const pitchRad = (lp.pitch * Math.PI) / 180.0;
    const rollRad = (lp.roll * Math.PI) / 180.0;
    const yawRad = (lp.yaw * Math.PI) / 180.0;

    // Convert Euler launch angles to quaternion
    // Note: Aircraft forward is -Z in Three.js
    const qx = Math.sin(pitchRad / 2) * Math.cos(yawRad / 2) * Math.cos(rollRad / 2) - Math.cos(pitchRad / 2) * Math.sin(yawRad / 2) * Math.sin(rollRad / 2);
    const qy = Math.cos(pitchRad / 2) * Math.sin(yawRad / 2) * Math.cos(rollRad / 2) + Math.sin(pitchRad / 2) * Math.cos(yawRad / 2) * Math.sin(rollRad / 2);
    const qz = Math.cos(pitchRad / 2) * Math.cos(yawRad / 2) * Math.sin(rollRad / 2) - Math.sin(pitchRad / 2) * Math.sin(yawRad / 2) * Math.cos(rollRad / 2);
    const qw = Math.cos(pitchRad / 2) * Math.cos(yawRad / 2) * Math.cos(rollRad / 2) + Math.sin(pitchRad / 2) * Math.sin(yawRad / 2) * Math.sin(rollRad / 2);

    // Initial velocity along the aimed direction (pointing predominantly forward -Z and pitched)
    const vInit = lp.velocity;
    const vx = Math.sin(yawRad) * Math.cos(pitchRad) * vInit;
    const vy = Math.sin(pitchRad) * vInit;
    const vz = -Math.cos(yawRad) * Math.cos(pitchRad) * vInit;

    const startPos: [number, number, number] = [0, lp.height, 0];

    storeState.aircraftState = {
      position: startPos,
      velocity: [vx, vy, vz],
      quaternion: [qx, qy, qz, qw],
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
      maxSpeed: vInit,
      lastLiftToDrag: 0,
      currentGForce: 1.0,
    };

    storeState.trajectory = [{ position: startPos, speed: vInit }];
    emitChange();
  }, [massProps]);

  // Action: Launch Airplane!
  const launchAirplane = useCallback(() => {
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

  // Action: Add Custom Crease Line
  const addCustomCrease = useCallback((crease: CreaseLine) => {
    storeState.customCreases = [...storeState.customCreases, crease];
    emitChange();
  }, []);

  // Action: Clear Custom Creases
  const clearCustomCreases = useCallback(() => {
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
    clearCustomCreases,
  };
}

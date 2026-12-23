import { PaperSpec } from '../paper/paperTypes';

export interface CreaseLine {
  id: string;
  x1: number; // 0 to 1 across paper width
  y1: number; // 0 to 1 along paper length (0 is nose/top, 1 is tail/bottom)
  x2: number;
  y2: number;
}

export interface FoldStep {
  id: string;
  name: string;
  description?: string;
  crease: CreaseLine;
  angle: number;       // degrees [0, 180]
  isValley: boolean;   // true = valley fold, false = mountain fold
  movingSide: 'left' | 'right' | 'top' | 'bottom';
  layerMask?: number[];
}

export interface TweakableParams {
  wingDihedral: number;    // degrees (-10 to +35)
  elevonDeflection: number;// degrees (-20 to +20)
  wingFoldPosition: number;// percentage (0.2 to 0.8)
  noseWeightTuck: number;  // percentage (0.05 to 0.35)
}

export interface Facet3D {
  id: string;
  vertices: [number, number, number][]; // 3 vertices forming a triangle
  uvs: [number, number][];             // 2D coordinates on sheet (0..1)
  normal: [number, number, number];
  area: number;                        // m^2
  centroid: [number, number, number];
  layerCount: number;                  // Paper layer thickness stack
  facetRole: 'wing-left' | 'wing-right' | 'fuselage' | 'elevon-left' | 'elevon-right' | 'nose' | 'body';
}

export interface FoldedAirplaneGeometry {
  facets: Facet3D[];
  creaseLines3D: [ [number, number, number], [number, number, number] ][];
  bounds: {
    minX: number; maxX: number;
    minY: number; maxY: number;
    minZ: number; maxZ: number;
    wingspan: number;
    length: number;
  };
}

export interface PlanePreset {
  id: string;
  name: string;
  description: string;
  category: 'dart' | 'glider' | 'aerobatic' | 'distance';
  wingspanDesc: string;
  difficulty: 'Easy' | 'Intermediate' | 'Advanced';
  defaultPaper: PaperSpec;
  foldSteps: FoldStep[];
  defaultParams: TweakableParams;
  // Generator function that turns paper & tweakable params into folded facets
  generateGeometry: (paper: PaperSpec, params: TweakableParams, foldProgress?: number) => FoldedAirplaneGeometry;
}

export interface AircraftState {
  position: [number, number, number];    // x, y, z in meters
  velocity: [number, number, number];    // vx, vy, vz in m/s
  quaternion: [number, number, number, number]; // [x, y, z, w]
  angularVelocity: [number, number, number];    // rad/s (pitch, yaw, roll rates)
  mass: number;                          // kg
  centerOfMass: [number, number, number];// local offset from mesh origin
  neutralPoint: [number, number, number];// local aerodynamic center
  staticMargin: number;                  // meters (x_np - x_cg along chord)
  isAirborne: boolean;
  isLanded: boolean;
  flightTime: number;                    // seconds
  distanceFlown: number;                 // meters
  maxAltitude: number;                   // meters
  maxSpeed: number;                      // m/s
  lastLiftToDrag: number;                // L / D
  currentGForce: number;                 // Gs
}

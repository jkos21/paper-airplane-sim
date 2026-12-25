import { PaperSpec } from '../../paper/paperTypes';
import { PlanePreset, TweakableParams, FoldedAirplaneGeometry, Facet3D } from '../foldTypes';

/**
 * Classic Dart:
 * High-speed delta wing paper airplane.
 * Center fuselage keel, sharp tapered delta wings, rear elevon tabs.
 */
export const classicDartPreset: PlanePreset = {
  id: 'classicDart',
  name: 'Classic Delta Dart',
  description: 'Fast, aerodynamic dart designed for velocity, sharp penetrative flight, and responsive trim tab controls.',
  category: 'dart',
  wingspanDesc: 'Narrow (~12 cm)',
  difficulty: 'Easy',
  defaultPaper: {
    id: 'usLetter',
    name: 'US Letter (Standard Copy)',
    width: 0.2159,
    height: 0.2794,
    gsm: 80,
    thickness: 0.0001,
    color: '#f8fafc',
    accentColor: '#3b82f6',
    description: 'Standard 20lb / 80 GSM office paper.',
  },
  defaultParams: {
    wingDihedral: 12.0,      // +12 deg dihedral for roll stability
    elevonDeflection: 3.5,   // +3.5 deg upward elevon trim to prevent nose-dive
    wingFoldPosition: 0.48,  // wing crease location
    noseWeightTuck: 0.18,    // 18% nose lock fold
  },
  foldSteps: [
    {
      id: 'step1',
      name: 'Center Crease',
      description: 'Fold paper in half lengthwise to create the central keel guide.',
      crease: { id: 'c1', x1: 0.5, y1: 0.0, x2: 0.5, y2: 1.0 },
      angle: 180,
      isValley: true,
      movingSide: 'right',
    },
    {
      id: 'step2',
      name: 'Top Corner Diagonals',
      description: 'Fold top left and right corners inward to meet the center crease.',
      crease: { id: 'c2', x1: 0.0, y1: 0.0, x2: 0.5, y2: 0.38 },
      angle: 180,
      isValley: true,
      movingSide: 'left',
    },
    {
      id: 'step3',
      name: 'Secondary Nose Fold',
      description: 'Fold top diagonal edges inward again towards the centerline.',
      crease: { id: 'c3', x1: 0.0, y1: 0.0, x2: 0.5, y2: 0.72 },
      angle: 180,
      isValley: true,
      movingSide: 'right',
    },
    {
      id: 'step4',
      name: 'Center Keel Fold',
      description: 'Fold the entire plane in half along the center spine.',
      crease: { id: 'c4', x1: 0.5, y1: 0.0, x2: 0.5, y2: 1.0 },
      angle: 180,
      isValley: false,
      movingSide: 'left',
    },
    {
      id: 'step5',
      name: 'Wing Down-Folds & Dihedral',
      description: 'Fold both wings outward to establish the lifting surfaces and dihedral angle.',
      crease: { id: 'c5', x1: 0.25, y1: 0.05, x2: 0.75, y2: 0.05 },
      angle: 85,
      isValley: true,
      movingSide: 'bottom',
    },
  ],
  generateGeometry: (paper: PaperSpec, params: TweakableParams, foldProgress = 1.0): FoldedAirplaneGeometry => {
    const W = paper.width;
    const L = paper.height;

    // Coordinate Frame:
    // X: Starboard (+) / Port (-)
    // Y: Up (+) / Down (-)
    // Z: Forward (-Z, Nose) / Aft (+Z, Tail)

    const noseZ = -L * 0.5;
    const tailZ = L * 0.5;
    const halfW = W * 0.5;

    // Morph factor between 2D flat sheet and 3D folded plane
    const p = Math.max(0.001, Math.min(1.0, foldProgress));

    // Nose tuck effect: moves nose backward slightly, stacks nose layers
    const noseTuck = params.noseWeightTuck;
    const noseThicknessLayers = Math.round(2 + noseTuck * 16 * p);

    // Keel height / fuselage drop
    const keelDrop = -0.022 * p;

    // Wing dihedral angle in radians
    const dihedralRad = (params.wingDihedral * Math.PI) / 180.0 * p;
    // Elevon deflection in radians
    const elevonRad = (params.elevonDeflection * Math.PI) / 180.0 * p;

    // Wing span ratio controlled by wingFoldPosition
    const spanSpan = halfW * (0.2 + params.wingFoldPosition * 0.7) * (0.15 + 0.85 * p);
    const wingY = keelDrop + Math.tan(dihedralRad) * spanSpan;

    // Crease line on keel
    const keelNose: [number, number, number] = [0, keelDrop, noseZ + noseTuck * 0.05 * p];
    const keelTail: [number, number, number] = [0, keelDrop, tailZ];

    // Nose tip
    const noseTip: [number, number, number] = [0, keelDrop * 0.4, noseZ];

    // Wing root (where wing meets fuselage along the fold line)
    const wingRootZ = noseZ + L * 0.12 * p;
    const wingRootLeft: [number, number, number] = [-0.005 * p, keelDrop * 0.3, wingRootZ];
    const wingRootRight: [number, number, number] = [0.005 * p, keelDrop * 0.3, wingRootZ];

    const wingRootTailLeft: [number, number, number] = [-0.006 * p, keelDrop * 0.3, tailZ];
    const wingRootTailRight: [number, number, number] = [0.006 * p, keelDrop * 0.3, tailZ];

    // Wing tips (delta tips)
    const wingTipLeft: [number, number, number] = [-spanSpan, wingY, tailZ];
    const wingTipRight: [number, number, number] = [spanSpan, wingY, tailZ];

    // Elevon trailing flap split (outer 30% of wing span, rear 15% of chord)
    const elevonChord = L * 0.15 * p;
    const elevonZ = tailZ - elevonChord;

    // Elevon hinge points
    const hingeLeftInner: [number, number, number] = [-spanSpan * 0.35, wingY * 0.35, elevonZ];
    const hingeLeftOuter: [number, number, number] = [-spanSpan, wingY, elevonZ];
    const hingeRightInner: [number, number, number] = [spanSpan * 0.35, wingY * 0.35, elevonZ];
    const hingeRightOuter: [number, number, number] = [spanSpan, wingY, elevonZ];

    // Deflected elevon trailing tips (deflected around local hinge)
    const elevonTipLeftInner: [number, number, number] = [
      -spanSpan * 0.35,
      wingY * 0.35 + Math.sin(elevonRad) * elevonChord,
      tailZ - (1 - Math.cos(elevonRad)) * elevonChord,
    ];
    const elevonTipLeftOuter: [number, number, number] = [
      -spanSpan,
      wingY + Math.sin(elevonRad) * elevonChord,
      tailZ - (1 - Math.cos(elevonRad)) * elevonChord,
    ];

    const elevonTipRightInner: [number, number, number] = [
      spanSpan * 0.35,
      wingY * 0.35 + Math.sin(elevonRad) * elevonChord,
      tailZ - (1 - Math.cos(elevonRad)) * elevonChord,
    ];
    const elevonTipRightOuter: [number, number, number] = [
      spanSpan,
      wingY + Math.sin(elevonRad) * elevonChord,
      tailZ - (1 - Math.cos(elevonRad)) * elevonChord,
    ];

    // Construct Triangles / Facets
    const facets: Facet3D[] = [];

    const addFacet = (
      v0: [number, number, number],
      v1: [number, number, number],
      v2: [number, number, number],
      role: Facet3D['facetRole'],
      layerCount: number,
      id: string
    ) => {
      // Centroid
      const c: [number, number, number] = [
        (v0[0] + v1[0] + v2[0]) / 3,
        (v0[1] + v1[1] + v2[1]) / 3,
        (v0[2] + v1[2] + v2[2]) / 3,
      ];
      // Normal: (v1 - v0) x (v2 - v0)
      const e1 = [v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]];
      const e2 = [v2[0] - v0[0], v2[1] - v0[1], v2[2] - v0[2]];
      let nx = e1[1] * e2[2] - e1[2] * e2[1];
      let ny = e1[2] * e2[0] - e1[0] * e2[2];
      let nz = e1[0] * e2[1] - e1[1] * e2[0];
      const area = 0.5 * Math.hypot(nx, ny, nz);
      const len = Math.hypot(nx, ny, nz);
      if (len > 1e-9) {
        nx /= len;
        ny /= len;
        nz /= len;
      } else {
        ny = 1;
      }

      // UV approximations (0..1)
      const uvs: [number, number][] = [
        [0.5 + v0[0] / W, (v0[2] - noseZ) / L],
        [0.5 + v1[0] / W, (v1[2] - noseZ) / L],
        [0.5 + v2[0] / W, (v2[2] - noseZ) / L],
      ];

      facets.push({
        id,
        vertices: [v0, v1, v2],
        uvs,
        normal: [nx, ny, nz],
        area,
        centroid: c,
        layerCount,
        facetRole: role,
      });
    };

    // 1. Nose reinforced layers (stacked weight forward)
    addFacet(noseTip, wingRootRight, keelNose, 'nose', noseThicknessLayers, 'nose-r');
    addFacet(noseTip, keelNose, wingRootLeft, 'nose', noseThicknessLayers, 'nose-l');

    // 2. Center Keel Fuselage (provides vertical fin & grip)
    addFacet(keelNose, wingRootRight, wingRootTailRight, 'fuselage', 4, 'fuse-r1');
    addFacet(keelNose, wingRootTailRight, keelTail, 'fuselage', 4, 'fuse-r2');
    addFacet(keelNose, wingRootTailLeft, wingRootLeft, 'fuselage', 4, 'fuse-l1');
    addFacet(keelNose, keelTail, wingRootTailLeft, 'fuselage', 4, 'fuse-l2');

    // 3. Main Port (Left) Wing - forward section (CCW viewed from +Y => ny > 0)
    addFacet(noseTip, hingeLeftOuter, wingTipLeft, 'wing-left', 2, 'wing-l1');
    addFacet(noseTip, hingeLeftOuter, hingeLeftInner, 'wing-left', 2, 'wing-l2');
    addFacet(noseTip, wingRootLeft, hingeLeftInner, 'wing-left', 2, 'wing-l3');
    addFacet(wingRootLeft, hingeLeftInner, wingRootTailLeft, 'wing-left', 2, 'wing-l4');

    // 4. Main Starboard (Right) Wing - forward section (CCW viewed from +Y => ny > 0)
    addFacet(noseTip, wingTipRight, hingeRightOuter, 'wing-right', 2, 'wing-r1');
    addFacet(noseTip, hingeRightInner, hingeRightOuter, 'wing-right', 2, 'wing-r2');
    addFacet(noseTip, hingeRightInner, wingRootRight, 'wing-right', 2, 'wing-r3');
    addFacet(wingRootRight, wingRootTailRight, hingeRightInner, 'wing-right', 2, 'wing-r4');

    // 5. Port Elevon Trim Flap
    addFacet(hingeLeftInner, hingeLeftOuter, elevonTipLeftOuter, 'elevon-left', 2, 'elevon-l1');
    addFacet(hingeLeftInner, elevonTipLeftOuter, elevonTipLeftInner, 'elevon-left', 2, 'elevon-l2');

    // 6. Starboard Elevon Trim Flap
    addFacet(hingeRightInner, elevonTipRightOuter, hingeRightOuter, 'elevon-right', 2, 'elevon-r1');
    addFacet(hingeRightInner, elevonTipRightInner, elevonTipRightOuter, 'elevon-right', 2, 'elevon-r2');

    // Crease lines in 3D for visual aesthetics
    const creaseLines3D: [[number, number, number], [number, number, number]][] = [
      [keelNose, keelTail],
      [noseTip, wingRootRight],
      [noseTip, wingRootLeft],
      [wingRootRight, wingRootTailRight],
      [wingRootLeft, wingRootTailLeft],
      [noseTip, wingTipLeft],
      [noseTip, wingTipRight],
      [hingeLeftInner, hingeLeftOuter],
      [hingeRightInner, hingeRightOuter],
      [elevonTipLeftInner, elevonTipLeftOuter],
      [elevonTipRightInner, elevonTipRightOuter],
    ];

    return {
      facets,
      creaseLines3D,
      bounds: {
        minX: -spanSpan,
        maxX: spanSpan,
        minY: keelDrop,
        maxY: wingY,
        minZ: noseZ,
        maxZ: tailZ,
        wingspan: spanSpan * 2,
        length: L,
      },
    };
  },
};

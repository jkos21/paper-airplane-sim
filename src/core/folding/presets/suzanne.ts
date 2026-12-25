import { PaperSpec } from '../../paper/paperTypes';
import { PlanePreset, TweakableParams, FoldedAirplaneGeometry, Facet3D } from '../foldTypes';

/**
 * Suzanne (World Record Distance Glider):
 * Designed by John Collins, broke the Guinness World Record for distance (226 ft 10 in / 69.14 m).
 * Features a compound locked nose fold, swept tapered wings, and tuned positive dihedral
 * for maximum glide performance and long-distance flight.
 */
export const suzannePreset: PlanePreset = {
  id: 'suzanne',
  name: 'Suzanne (World Record Glider)',
  description: 'Guinness World Record holding design by John Collins. Aerodynamically optimized wing taper and balanced mass distribution for extreme distance.',
  category: 'distance',
  wingspanDesc: 'Long (~24 cm)',
  difficulty: 'Advanced',
  defaultPaper: {
    id: 'a4',
    name: 'A4 International',
    width: 0.2100,
    height: 0.2970,
    gsm: 80,
    thickness: 0.0001,
    color: '#f8fafc',
    accentColor: '#f59e0b',
    description: 'ISO 216 standard paper.',
  },
  defaultParams: {
    wingDihedral: 16.0,      // Distinct positive dihedral creates pendulum roll stability
    elevonDeflection: 2.2,   // Micro-reflex trim
    wingFoldPosition: 0.38,  // Slender fuselage keel, wide wing area
    noseWeightTuck: 0.26,    // Optimized ballast tuck
  },
  foldSteps: [
    {
      id: 'step1',
      name: 'Diagonal Guide Folds',
      crease: { id: 'c1', x1: 0.0, y1: 0.0, x2: 1.0, y2: 0.707 },
      angle: 180,
      isValley: true,
      movingSide: 'right',
    },
    {
      id: 'step2',
      name: 'Nose Inverted Tuck',
      crease: { id: 'c2', x1: 0.0, y1: 0.24, x2: 1.0, y2: 0.24 },
      angle: 180,
      isValley: true,
      movingSide: 'top',
    },
    {
      id: 'step3',
      name: 'Tapered Wing Fold',
      crease: { id: 'c3', x1: 0.22, y1: 0.08, x2: 0.78, y2: 0.08 },
      angle: 90,
      isValley: true,
      movingSide: 'bottom',
    },
    {
      id: 'step4',
      name: 'Dihedral Flare & Micro-Trim',
      crease: { id: 'c4', x1: 0.0, y1: 0.9, x2: 1.0, y2: 0.9 },
      angle: 15,
      isValley: false,
      movingSide: 'bottom',
    },
  ],
  generateGeometry: (paper: PaperSpec, params: TweakableParams, foldProgress = 1.0): FoldedAirplaneGeometry => {
    const W = paper.width;
    const L = paper.height;

    const p = Math.max(0.001, Math.min(1.0, foldProgress));
    const noseZ = -L * 0.5;
    const tailZ = L * 0.5;
    const halfW = W * 0.5;

    // Wide high-aspect ratio wingspan (clamped so folded span never exceeds sheet width)
    const span = Math.min(halfW * 0.96, halfW * (0.65 + params.wingFoldPosition * 0.45)) * (0.25 + 0.75 * p);
    const keelDrop = -0.015 * p;

    const dihedralRad = (params.wingDihedral * Math.PI) / 180.0 * p;
    const elevonRad = (params.elevonDeflection * Math.PI) / 180.0 * p;
    const wingY = keelDrop + Math.tan(dihedralRad) * span;

    const noseTuck = params.noseWeightTuck;
    const noseLayers = Math.round(5 + noseTuck * 22 * p);

    // Suzanne nose lock geometry
    const noseFrontZ = noseZ + L * 0.06 * p;
    const noseTip: [number, number, number] = [0, keelDrop * 0.35, noseFrontZ];
    const noseLockR: [number, number, number] = [0.012 * p, keelDrop * 0.1, noseFrontZ + 0.02 * p];
    const noseLockL: [number, number, number] = [-0.012 * p, keelDrop * 0.1, noseFrontZ + 0.02 * p];

    const keelNose: [number, number, number] = [0, keelDrop, noseFrontZ + 0.03 * p];
    const keelTail: [number, number, number] = [0, keelDrop, tailZ];

    const wingRootZ = noseFrontZ + L * 0.14 * p;
    const wingRootL: [number, number, number] = [-0.004 * p, keelDrop * 0.15, wingRootZ];
    const wingRootR: [number, number, number] = [0.004 * p, keelDrop * 0.15, wingRootZ];

    const wingRootTailL: [number, number, number] = [-0.005 * p, keelDrop * 0.15, tailZ];
    const wingRootTailR: [number, number, number] = [0.005 * p, keelDrop * 0.15, tailZ];

    // Tapered wing leading edge
    const wingTipFrontL: [number, number, number] = [-span, wingY, noseZ + L * 0.38 * p];
    const wingTipFrontR: [number, number, number] = [span, wingY, noseZ + L * 0.38 * p];

    const elevonChord = L * 0.16 * p;
    const elevonHingeZ = tailZ - elevonChord;

    const hingeTipL: [number, number, number] = [-span, wingY, elevonHingeZ];
    const hingeTipR: [number, number, number] = [span, wingY, elevonHingeZ];

    const hingeMidL: [number, number, number] = [-span * 0.28, wingY * 0.28, elevonHingeZ];
    const hingeMidR: [number, number, number] = [span * 0.28, wingY * 0.28, elevonHingeZ];

    const elevonTipOuterL: [number, number, number] = [
      -span,
      wingY + Math.sin(elevonRad) * elevonChord,
      tailZ - (1 - Math.cos(elevonRad)) * elevonChord,
    ];
    const elevonTipInnerL: [number, number, number] = [
      -span * 0.28,
      wingY * 0.28 + Math.sin(elevonRad) * elevonChord,
      tailZ - (1 - Math.cos(elevonRad)) * elevonChord,
    ];

    const elevonTipOuterR: [number, number, number] = [
      span,
      wingY + Math.sin(elevonRad) * elevonChord,
      tailZ - (1 - Math.cos(elevonRad)) * elevonChord,
    ];
    const elevonTipInnerR: [number, number, number] = [
      span * 0.28,
      wingY * 0.28 + Math.sin(elevonRad) * elevonChord,
      tailZ - (1 - Math.cos(elevonRad)) * elevonChord,
    ];

    const facets: Facet3D[] = [];

    const addFacet = (
      v0: [number, number, number],
      v1: [number, number, number],
      v2: [number, number, number],
      role: Facet3D['facetRole'],
      layerCount: number,
      id: string
    ) => {
      const c: [number, number, number] = [
        (v0[0] + v1[0] + v2[0]) / 3,
        (v0[1] + v1[1] + v2[1]) / 3,
        (v0[2] + v1[2] + v2[2]) / 3,
      ];
      const e1 = [v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]];
      const e2 = [v2[0] - v0[0], v2[1] - v0[1], v2[2] - v0[2]];
      let nx = e1[1] * e2[2] - e1[2] * e2[1];
      let ny = e1[2] * e2[0] - e1[0] * e2[2];
      let nz = e1[0] * e2[1] - e1[1] * e2[0];
      const area = 0.5 * Math.hypot(nx, ny, nz);
      const len = Math.hypot(nx, ny, nz);
      if (len > 1e-9) {
        nx /= len; ny /= len; nz /= len;
      } else {
        ny = 1;
      }
      facets.push({
        id,
        vertices: [v0, v1, v2],
        uvs: [
          [0.5 + v0[0] / W, (v0[2] - noseZ) / L],
          [0.5 + v1[0] / W, (v1[2] - noseZ) / L],
          [0.5 + v2[0] / W, (v2[2] - noseZ) / L],
        ],
        normal: [nx, ny, nz],
        area,
        centroid: c,
        layerCount,
        facetRole: role,
      });
    };

    // Nose
    addFacet(noseTip, noseLockR, keelNose, 'nose', noseLayers, 'sz-n-r');
    addFacet(noseTip, keelNose, noseLockL, 'nose', noseLayers, 'sz-n-l');
    addFacet(noseTip, wingRootR, noseLockR, 'nose', noseLayers, 'sz-nt-r');
    addFacet(noseTip, noseLockL, wingRootL, 'nose', noseLayers, 'sz-nt-l');

    // Fuselage
    addFacet(keelNose, wingRootR, wingRootTailR, 'fuselage', 3, 'sz-f-r1');
    addFacet(keelNose, wingRootTailR, keelTail, 'fuselage', 3, 'sz-f-r2');
    addFacet(keelNose, wingRootTailL, wingRootL, 'fuselage', 3, 'sz-f-l1');
    addFacet(keelNose, keelTail, wingRootTailL, 'fuselage', 3, 'sz-f-l2');

    // Wings
    addFacet(noseTip, wingTipFrontL, wingRootL, 'wing-left', 2, 'sz-w-l1');
    addFacet(wingRootL, wingTipFrontL, hingeTipL, 'wing-left', 2, 'sz-w-l2');
    addFacet(wingRootL, hingeTipL, hingeMidL, 'wing-left', 2, 'sz-w-l3');
    addFacet(wingRootL, hingeMidL, wingRootTailL, 'wing-left', 2, 'sz-w-l4');

    addFacet(noseTip, wingRootR, wingTipFrontR, 'wing-right', 2, 'sz-w-r1');
    addFacet(wingRootR, hingeTipR, wingTipFrontR, 'wing-right', 2, 'sz-w-r2');
    addFacet(wingRootR, hingeMidR, hingeTipR, 'wing-right', 2, 'sz-w-r3');
    addFacet(wingRootR, wingRootTailR, hingeMidR, 'wing-right', 2, 'sz-w-r4');

    // Elevon Flaps
    addFacet(hingeMidL, hingeTipL, elevonTipOuterL, 'elevon-left', 2, 'sz-el-l1');
    addFacet(hingeMidL, elevonTipOuterL, elevonTipInnerL, 'elevon-left', 2, 'sz-el-l2');

    addFacet(hingeMidR, elevonTipOuterR, hingeTipR, 'elevon-right', 2, 'sz-el-r1');
    addFacet(hingeMidR, elevonTipInnerR, elevonTipOuterR, 'elevon-right', 2, 'sz-el-r2');

    const creaseLines3D: [[number, number, number], [number, number, number]][] = [
      [keelNose, keelTail],
      [noseTip, wingTipFrontL],
      [noseTip, wingTipFrontR],
      [wingTipFrontL, hingeTipL],
      [wingTipFrontR, hingeTipR],
      [hingeTipL, elevonTipOuterL],
      [hingeTipR, elevonTipOuterR],
      [hingeMidL, hingeTipL],
      [hingeMidR, hingeTipR],
    ];

    return {
      facets,
      creaseLines3D,
      bounds: {
        minX: -span, maxX: span,
        minY: keelDrop, maxY: wingY,
        minZ: noseZ, maxZ: tailZ,
        wingspan: span * 2,
        length: L,
      },
    };
  },
};

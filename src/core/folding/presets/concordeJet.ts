import { PaperSpec } from '../../paper/paperTypes';
import { PlanePreset, TweakableParams, FoldedAirplaneGeometry, Facet3D } from '../foldTypes';

/**
 * Concorde Jet:
 * Double-cranked delta wings, slender supersonic needle nose, and low drag profile.
 * High airspeed, razor-sharp turns, and rapid roll rate.
 */
export const concordeJetPreset: PlanePreset = {
  id: 'concordeJet',
  name: 'Concorde Supersonic Jet',
  description: 'Swept ogival delta wing inspired by supersonic passenger flight. Rapid forward velocity with high-speed dive-and-zoom capability.',
  category: 'aerobatic',
  wingspanDesc: 'Narrow Swept (~11 cm)',
  difficulty: 'Advanced',
  defaultPaper: {
    id: 'cardstock',
    name: 'Heavy Cardstock',
    width: 0.2159,
    height: 0.2794,
    gsm: 160,
    thickness: 0.00022,
    color: '#f1f5f9',
    accentColor: '#ef4444',
    description: '160 GSM rigid craft board.',
  },
  defaultParams: {
    wingDihedral: 6.0,       // Low dihedral for high roll agility
    elevonDeflection: 4.0,   // Up elevons for high-speed pitch control
    wingFoldPosition: 0.52,  // Slender wings, high sweep angle
    noseWeightTuck: 0.20,    // Needle nose ballast
  },
  foldSteps: [
    {
      id: 'step1',
      name: 'Center Crease',
      crease: { id: 'c1', x1: 0.5, y1: 0.0, x2: 0.5, y2: 1.0 },
      angle: 180,
      isValley: true,
      movingSide: 'right',
    },
    {
      id: 'step2',
      name: 'Initial Delta Sweep',
      crease: { id: 'c2', x1: 0.0, y1: 0.0, x2: 0.5, y2: 0.45 },
      angle: 180,
      isValley: true,
      movingSide: 'left',
    },
    {
      id: 'step3',
      name: 'Secondary Ogival Taper',
      crease: { id: 'c3', x1: 0.0, y1: 0.0, x2: 0.5, y2: 0.8 },
      angle: 180,
      isValley: true,
      movingSide: 'right',
    },
    {
      id: 'step4',
      name: 'Needle Nose Lock',
      crease: { id: 'c4', x1: 0.2, y1: 0.15, x2: 0.8, y2: 0.15 },
      angle: 180,
      isValley: false,
      movingSide: 'top',
    },
    {
      id: 'step5',
      name: 'Concorde Wing Droop',
      crease: { id: 'c5', x1: 0.15, y1: 0.05, x2: 0.85, y2: 0.05 },
      angle: 80,
      isValley: true,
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

    // Slender swept span
    const span = halfW * (0.25 + params.wingFoldPosition * 0.5) * (0.15 + 0.85 * p);
    const keelDrop = -0.025 * p;

    const dihedralRad = (params.wingDihedral * Math.PI) / 180.0 * p;
    const elevonRad = (params.elevonDeflection * Math.PI) / 180.0 * p;
    const wingY = keelDrop + Math.tan(dihedralRad) * span;

    const noseTuck = params.noseWeightTuck;
    const noseLayers = Math.round(4 + noseTuck * 20 * p);

    // Needle nose
    const noseTip: [number, number, number] = [0, keelDrop * 0.2, noseZ - 0.015 * p];
    const keelNose: [number, number, number] = [0, keelDrop, noseZ + 0.03 * p];
    const keelTail: [number, number, number] = [0, keelDrop, tailZ];

    // Double sweep crank break
    const crankZ = noseZ + L * 0.45 * p;
    const crankSpan = span * 0.45;
    const crankY = keelDrop + Math.tan(dihedralRad) * crankSpan;

    const crankL: [number, number, number] = [-crankSpan, crankY, crankZ];
    const crankR: [number, number, number] = [crankSpan, crankY, crankZ];

    const wingRootZ = noseZ + L * 0.15 * p;
    const wingRootL: [number, number, number] = [-0.005 * p, keelDrop * 0.2, wingRootZ];
    const wingRootR: [number, number, number] = [0.005 * p, keelDrop * 0.2, wingRootZ];

    const wingRootTailL: [number, number, number] = [-0.005 * p, keelDrop * 0.2, tailZ];
    const wingRootTailR: [number, number, number] = [0.005 * p, keelDrop * 0.2, tailZ];

    // Wing tips (trailing edge)
    const wingTipL: [number, number, number] = [-span, wingY, tailZ - L * 0.05 * p];
    const wingTipR: [number, number, number] = [span, wingY, tailZ - L * 0.05 * p];

    // Elevons
    const elevonChord = L * 0.14 * p;
    const elevonHingeZ = tailZ - elevonChord;

    const hingeTipL: [number, number, number] = [-span, wingY, elevonHingeZ];
    const hingeTipR: [number, number, number] = [span, wingY, elevonHingeZ];

    const hingeMidL: [number, number, number] = [-span * 0.35, wingY * 0.35, elevonHingeZ];
    const hingeMidR: [number, number, number] = [span * 0.35, wingY * 0.35, elevonHingeZ];

    const elevonTipOuterL: [number, number, number] = [
      -span,
      wingY + Math.sin(elevonRad) * elevonChord,
      tailZ - (1 - Math.cos(elevonRad)) * elevonChord,
    ];
    const elevonTipInnerL: [number, number, number] = [
      -span * 0.35,
      wingY * 0.35 + Math.sin(elevonRad) * elevonChord,
      tailZ - (1 - Math.cos(elevonRad)) * elevonChord,
    ];

    const elevonTipOuterR: [number, number, number] = [
      span,
      wingY + Math.sin(elevonRad) * elevonChord,
      tailZ - (1 - Math.cos(elevonRad)) * elevonChord,
    ];
    const elevonTipInnerR: [number, number, number] = [
      span * 0.35,
      wingY * 0.35 + Math.sin(elevonRad) * elevonChord,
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

    // Needle Nose
    addFacet(noseTip, wingRootR, keelNose, 'nose', noseLayers, 'cj-n-r');
    addFacet(noseTip, keelNose, wingRootL, 'nose', noseLayers, 'cj-n-l');

    // Fuselage
    addFacet(keelNose, wingRootR, wingRootTailR, 'fuselage', 4, 'cj-f-r1');
    addFacet(keelNose, wingRootTailR, keelTail, 'fuselage', 4, 'cj-f-r2');
    addFacet(keelNose, wingRootTailL, wingRootL, 'fuselage', 4, 'cj-f-l1');
    addFacet(keelNose, keelTail, wingRootTailL, 'fuselage', 4, 'cj-f-l2');

    // Double Swept Port Wing
    addFacet(noseTip, crankL, wingRootL, 'wing-left', 2, 'cj-w-l1');
    addFacet(wingRootL, crankL, hingeTipL, 'wing-left', 2, 'cj-w-l2');
    addFacet(wingRootL, hingeTipL, hingeMidL, 'wing-left', 2, 'cj-w-l3');
    addFacet(wingRootL, hingeMidL, wingRootTailL, 'wing-left', 2, 'cj-w-l4');

    // Double Swept Starboard Wing
    addFacet(noseTip, wingRootR, crankR, 'wing-right', 2, 'cj-w-r1');
    addFacet(wingRootR, crankR, hingeTipR, 'wing-right', 2, 'cj-w-r2');
    addFacet(wingRootR, hingeTipR, hingeMidR, 'wing-right', 2, 'cj-w-r3');
    addFacet(wingRootR, hingeMidR, wingRootTailR, 'wing-right', 2, 'cj-w-r4');

    // Elevons
    addFacet(hingeMidL, hingeTipL, elevonTipOuterL, 'elevon-left', 2, 'cj-el-l1');
    addFacet(hingeMidL, elevonTipOuterL, elevonTipInnerL, 'elevon-left', 2, 'cj-el-l2');

    addFacet(hingeMidR, elevonTipOuterR, hingeTipR, 'elevon-right', 2, 'cj-el-r1');
    addFacet(hingeMidR, elevonTipInnerR, elevonTipOuterR, 'elevon-right', 2, 'cj-el-r2');

    const creaseLines3D: [[number, number, number], [number, number, number]][] = [
      [keelNose, keelTail],
      [noseTip, crankL],
      [noseTip, crankR],
      [crankL, hingeTipL],
      [crankR, hingeTipR],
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

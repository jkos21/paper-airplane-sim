import { PaperSpec } from '../../paper/paperTypes';
import { PlanePreset, TweakableParams, FoldedAirplaneGeometry, Facet3D } from '../foldTypes';

/**
 * Basic Glider:
 * Broad rectangular wings, high aspect ratio, large surface area.
 * Remarkable glide ratio (L/D ~ 7-10), gentle floating descent.
 */
export const basicGliderPreset: PlanePreset = {
  id: 'basicGlider',
  name: 'Standard High-Lift Glider',
  description: 'Wide wingspan glider with high lift and gentle descent rates. Excellent for low-speed indoor cruising.',
  category: 'glider',
  wingspanDesc: 'Wide (~20 cm)',
  difficulty: 'Easy',
  defaultPaper: {
    id: 'a4',
    name: 'A4 International',
    width: 0.2100,
    height: 0.2970,
    gsm: 80,
    thickness: 0.0001,
    color: '#f8fafc',
    accentColor: '#10b981',
    description: 'ISO 216 standard paper.',
  },
  defaultParams: {
    wingDihedral: 8.0,       // Gentle positive dihedral
    elevonDeflection: 2.0,   // Slight reflex trim
    wingFoldPosition: 0.35,  // Shallow keel, very wide wings
    noseWeightTuck: 0.22,    // Forward weight lock for stall prevention
  },
  foldSteps: [
    {
      id: 'step1',
      name: 'Half Fold',
      crease: { id: 'c1', x1: 0.5, y1: 0.0, x2: 0.5, y2: 1.0 },
      angle: 180,
      isValley: true,
      movingSide: 'right',
    },
    {
      id: 'step2',
      name: 'Nose Triangle Fold',
      crease: { id: 'c2', x1: 0.0, y1: 0.0, x2: 0.5, y2: 0.3 },
      angle: 180,
      isValley: true,
      movingSide: 'left',
    },
    {
      id: 'step3',
      name: 'Blunt Nose Tuck',
      crease: { id: 'c3', x1: 0.0, y1: 0.22, x2: 1.0, y2: 0.22 },
      angle: 180,
      isValley: false,
      movingSide: 'top',
    },
    {
      id: 'step4',
      name: 'Main Wing Spread',
      crease: { id: 'c4', x1: 0.35, y1: 0.2, x2: 0.65, y2: 0.2 },
      angle: 90,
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

    const span = halfW * (0.6 + params.wingFoldPosition * 0.4) * (0.3 + 0.7 * p);
    const keelDrop = -0.016 * p;

    const dihedralRad = (params.wingDihedral * Math.PI) / 180.0 * p;
    const elevonRad = (params.elevonDeflection * Math.PI) / 180.0 * p;
    const wingY = keelDrop + Math.tan(dihedralRad) * span;

    const noseTuck = params.noseWeightTuck;
    const noseLayers = Math.round(4 + noseTuck * 18 * p);

    // Geometry points
    const noseTip: [number, number, number] = [0, keelDrop * 0.3, noseZ + noseTuck * 0.04 * p];
    const keelNose: [number, number, number] = [0, keelDrop, noseZ + noseTuck * 0.06 * p];
    const keelTail: [number, number, number] = [0, keelDrop, tailZ];

    const wingRootZ = noseZ + L * 0.18 * p;
    const wingRootL: [number, number, number] = [-0.006 * p, keelDrop * 0.2, wingRootZ];
    const wingRootR: [number, number, number] = [0.006 * p, keelDrop * 0.2, wingRootZ];

    const wingRootTailL: [number, number, number] = [-0.006 * p, keelDrop * 0.2, tailZ];
    const wingRootTailR: [number, number, number] = [0.006 * p, keelDrop * 0.2, tailZ];

    // Wide wing tips
    const wingTipFrontL: [number, number, number] = [-span, wingY, noseZ + L * 0.35 * p];
    const wingTipFrontR: [number, number, number] = [span, wingY, noseZ + L * 0.35 * p];

    const elevonChord = L * 0.18 * p;
    const elevonHingeZ = tailZ - elevonChord;

    const wingTipHingeL: [number, number, number] = [-span, wingY, elevonHingeZ];
    const wingTipHingeR: [number, number, number] = [span, wingY, elevonHingeZ];

    const wingHingeMidL: [number, number, number] = [-span * 0.25, wingY * 0.25, elevonHingeZ];
    const wingHingeMidR: [number, number, number] = [span * 0.25, wingY * 0.25, elevonHingeZ];

    // Elevon flap tips
    const elevonTipOuterL: [number, number, number] = [
      -span,
      wingY + Math.sin(elevonRad) * elevonChord,
      tailZ - (1 - Math.cos(elevonRad)) * elevonChord,
    ];
    const elevonTipInnerL: [number, number, number] = [
      -span * 0.25,
      wingY * 0.25 + Math.sin(elevonRad) * elevonChord,
      tailZ - (1 - Math.cos(elevonRad)) * elevonChord,
    ];

    const elevonTipOuterR: [number, number, number] = [
      span,
      wingY + Math.sin(elevonRad) * elevonChord,
      tailZ - (1 - Math.cos(elevonRad)) * elevonChord,
    ];
    const elevonTipInnerR: [number, number, number] = [
      span * 0.25,
      wingY * 0.25 + Math.sin(elevonRad) * elevonChord,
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
    addFacet(noseTip, wingRootR, keelNose, 'nose', noseLayers, 'g-nose-r');
    addFacet(noseTip, keelNose, wingRootL, 'nose', noseLayers, 'g-nose-l');

    // Fuselage
    addFacet(keelNose, wingRootR, wingRootTailR, 'fuselage', 3, 'g-fuse-r1');
    addFacet(keelNose, wingRootTailR, keelTail, 'fuselage', 3, 'g-fuse-r2');
    addFacet(keelNose, wingRootTailL, wingRootL, 'fuselage', 3, 'g-fuse-l1');
    addFacet(keelNose, keelTail, wingRootTailL, 'fuselage', 3, 'g-fuse-l2');

    // Left Wing
    addFacet(noseTip, wingTipFrontL, wingRootL, 'wing-left', 1, 'g-wing-l1');
    addFacet(wingRootL, wingTipFrontL, wingTipHingeL, 'wing-left', 1, 'g-wing-l2');
    addFacet(wingRootL, wingTipHingeL, wingHingeMidL, 'wing-left', 1, 'g-wing-l3');
    addFacet(wingRootL, wingHingeMidL, wingRootTailL, 'wing-left', 1, 'g-wing-l4');

    // Right Wing
    addFacet(noseTip, wingRootR, wingTipFrontR, 'wing-right', 1, 'g-wing-r1');
    addFacet(wingRootR, wingTipHingeR, wingTipFrontR, 'wing-right', 1, 'g-wing-r2');
    addFacet(wingRootR, wingHingeMidR, wingTipHingeR, 'wing-right', 1, 'g-wing-r3');
    addFacet(wingRootR, wingRootTailR, wingHingeMidR, 'wing-right', 1, 'g-wing-r4');

    // Elevons
    addFacet(wingHingeMidL, wingTipHingeL, elevonTipOuterL, 'elevon-left', 1, 'g-el-l1');
    addFacet(wingHingeMidL, elevonTipOuterL, elevonTipInnerL, 'elevon-left', 1, 'g-el-l2');

    addFacet(wingHingeMidR, elevonTipOuterR, wingTipHingeR, 'elevon-right', 1, 'g-el-r1');
    addFacet(wingHingeMidR, elevonTipInnerR, elevonTipOuterR, 'elevon-right', 1, 'g-el-r2');

    const creaseLines3D: [[number, number, number], [number, number, number]][] = [
      [keelNose, keelTail],
      [noseTip, wingTipFrontL],
      [noseTip, wingTipFrontR],
      [wingTipFrontL, wingTipHingeL],
      [wingTipFrontR, wingTipHingeR],
      [wingTipHingeL, elevonTipOuterL],
      [wingTipHingeR, elevonTipOuterR],
      [wingHingeMidL, wingTipHingeL],
      [wingHingeMidR, wingTipHingeR],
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

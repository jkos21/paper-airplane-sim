import { PaperSpec } from '../../paper/paperTypes';
import { PlanePreset, TweakableParams, FoldedAirplaneGeometry, Facet3D } from '../foldTypes';

/**
 * Nakamura Lock:
 * The gold standard in paper aviation stability.
 * Features an inverted origami nose lock tab that concentrates mass at the front,
 * preventing stalls and giving rock-solid trajectory stability.
 */
export const nakamuraLockPreset: PlanePreset = {
  id: 'nakamuraLock',
  name: 'Nakamura Lock',
  description: 'Legendary origami design with an inverted nose-locking tab. Dense forward ballast produces rock-solid trajectory stability.',
  category: 'glider',
  wingspanDesc: 'Medium (~16 cm)',
  difficulty: 'Intermediate',
  defaultPaper: {
    id: 'usLetter',
    name: 'US Letter (Standard Copy)',
    width: 0.2159,
    height: 0.2794,
    gsm: 80,
    thickness: 0.0001,
    color: '#f8fafc',
    accentColor: '#8b5cf6',
    description: 'Standard 20lb / 80 GSM office paper.',
  },
  defaultParams: {
    wingDihedral: 14.0,      // Distinct positive dihedral
    elevonDeflection: 1.5,   // Very slight up-trim
    wingFoldPosition: 0.42,  // Medium keel
    noseWeightTuck: 0.28,    // Prominent locked nose tuck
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
      name: 'Corner Inward Folds',
      crease: { id: 'c2', x1: 0.0, y1: 0.0, x2: 0.5, y2: 0.35 },
      angle: 180,
      isValley: true,
      movingSide: 'left',
    },
    {
      id: 'step3',
      name: 'Nose Downward Envelope Fold',
      crease: { id: 'c3', x1: 0.0, y1: 0.28, x2: 1.0, y2: 0.28 },
      angle: 180,
      isValley: true,
      movingSide: 'top',
    },
    {
      id: 'step4',
      name: 'Nose Lock Tab',
      crease: { id: 'c4', x1: 0.4, y1: 0.32, x2: 0.6, y2: 0.32 },
      angle: 180,
      isValley: false,
      movingSide: 'bottom',
    },
    {
      id: 'step5',
      name: 'Wing Creases',
      crease: { id: 'c5', x1: 0.2, y1: 0.1, x2: 0.8, y2: 0.1 },
      angle: 85,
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

    const span = halfW * (0.35 + params.wingFoldPosition * 0.55) * (0.2 + 0.8 * p);
    const keelDrop = -0.018 * p;

    const dihedralRad = (params.wingDihedral * Math.PI) / 180.0 * p;
    const elevonRad = (params.elevonDeflection * Math.PI) / 180.0 * p;
    const wingY = keelDrop + Math.tan(dihedralRad) * span;

    const noseTuck = params.noseWeightTuck;
    // Nakamura lock has 6-8 layers of paper at the nose
    const noseLayers = Math.round(6 + noseTuck * 24 * p);

    // Geometry points
    // Nose lock creates a trapezoidal blunt nose
    const lockZ = noseZ + L * 0.09 * p;
    const noseFrontL: [number, number, number] = [-0.018 * p, keelDrop * 0.2, noseZ + 0.008 * p];
    const noseFrontR: [number, number, number] = [0.018 * p, keelDrop * 0.2, noseZ + 0.008 * p];
    const noseLockTip: [number, number, number] = [0, keelDrop * 0.5, lockZ];

    const keelNose: [number, number, number] = [0, keelDrop, lockZ + 0.01 * p];
    const keelTail: [number, number, number] = [0, keelDrop, tailZ];

    const wingRootZ = lockZ + L * 0.08 * p;
    const wingRootL: [number, number, number] = [-0.005 * p, keelDrop * 0.2, wingRootZ];
    const wingRootR: [number, number, number] = [0.005 * p, keelDrop * 0.2, wingRootZ];

    const wingRootTailL: [number, number, number] = [-0.005 * p, keelDrop * 0.2, tailZ];
    const wingRootTailR: [number, number, number] = [0.005 * p, keelDrop * 0.2, tailZ];

    // Wing tips (swept delta-taper)
    const wingTipL: [number, number, number] = [-span, wingY, tailZ - L * 0.04 * p];
    const wingTipR: [number, number, number] = [span, wingY, tailZ - L * 0.04 * p];

    // Elevons
    const elevonChord = L * 0.14 * p;
    const elevonHingeZ = tailZ - elevonChord;

    const hingeTipL: [number, number, number] = [-span, wingY, elevonHingeZ];
    const hingeTipR: [number, number, number] = [span, wingY, elevonHingeZ];

    const hingeMidL: [number, number, number] = [-span * 0.3, wingY * 0.3, elevonHingeZ];
    const hingeMidR: [number, number, number] = [span * 0.3, wingY * 0.3, elevonHingeZ];

    const elevonTipOuterL: [number, number, number] = [
      -span,
      wingY + Math.sin(elevonRad) * elevonChord,
      tailZ - (1 - Math.cos(elevonRad)) * elevonChord,
    ];
    const elevonTipInnerL: [number, number, number] = [
      -span * 0.3,
      wingY * 0.3 + Math.sin(elevonRad) * elevonChord,
      tailZ - (1 - Math.cos(elevonRad)) * elevonChord,
    ];

    const elevonTipOuterR: [number, number, number] = [
      span,
      wingY + Math.sin(elevonRad) * elevonChord,
      tailZ - (1 - Math.cos(elevonRad)) * elevonChord,
    ];
    const elevonTipInnerR: [number, number, number] = [
      span * 0.3,
      wingY * 0.3 + Math.sin(elevonRad) * elevonChord,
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

    // Nakamura Lock Triangles (Dense front ballasting)
    addFacet(noseFrontL, noseFrontR, noseLockTip, 'nose', noseLayers, 'nak-lock-top');
    addFacet(noseFrontL, noseLockTip, keelNose, 'nose', noseLayers, 'nak-lock-l');
    addFacet(noseFrontR, keelNose, noseLockTip, 'nose', noseLayers, 'nak-lock-r');

    // Fuselage
    addFacet(keelNose, wingRootR, wingRootTailR, 'fuselage', 4, 'nak-fuse-r1');
    addFacet(keelNose, wingRootTailR, keelTail, 'fuselage', 4, 'nak-fuse-r2');
    addFacet(keelNose, wingRootTailL, wingRootL, 'fuselage', 4, 'nak-fuse-l1');
    addFacet(keelNose, keelTail, wingRootTailL, 'fuselage', 4, 'nak-fuse-l2');

    // Wings
    addFacet(noseFrontL, hingeTipL, wingRootL, 'wing-left', 2, 'nak-w-l1');
    addFacet(wingRootL, hingeTipL, hingeMidL, 'wing-left', 2, 'nak-w-l2');
    addFacet(wingRootL, hingeMidL, wingRootTailL, 'wing-left', 2, 'nak-w-l3');

    addFacet(noseFrontR, wingRootR, hingeTipR, 'wing-right', 2, 'nak-w-r1');
    addFacet(wingRootR, hingeMidR, hingeTipR, 'wing-right', 2, 'nak-w-r2');
    addFacet(wingRootR, wingRootTailR, hingeMidR, 'wing-right', 2, 'nak-w-r3');

    // Elevons
    addFacet(hingeMidL, hingeTipL, elevonTipOuterL, 'elevon-left', 2, 'nak-el-l1');
    addFacet(hingeMidL, elevonTipOuterL, elevonTipInnerL, 'elevon-left', 2, 'nak-el-l2');

    addFacet(hingeMidR, elevonTipOuterR, hingeTipR, 'elevon-right', 2, 'nak-el-r1');
    addFacet(hingeMidR, elevonTipInnerR, elevonTipOuterR, 'elevon-right', 2, 'nak-el-r2');

    const creaseLines3D: [[number, number, number], [number, number, number]][] = [
      [noseFrontL, noseFrontR],
      [noseFrontL, noseLockTip],
      [noseFrontR, noseLockTip],
      [noseFrontL, hingeTipL],
      [noseFrontR, hingeTipR],
      [keelNose, keelTail],
      [hingeMidL, hingeTipL],
      [hingeMidR, hingeTipR],
      [elevonTipInnerL, elevonTipOuterL],
      [elevonTipInnerR, elevonTipOuterR],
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

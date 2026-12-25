import { PaperSpec } from '../../paper/paperTypes';
import { PlanePreset, TweakableParams, FoldedAirplaneGeometry, Facet3D } from '../foldTypes';
import { buildFlatSheetGeometry, computeGeometryBounds } from '../customFoldEngine';

/**
 * Custom Flat Sheet:
 * Clean flat W x L sheet ideal for authoring custom 2D crease folds
 * in the 2D Crease Pattern Editor.
 */
export const flatSheetPreset: PlanePreset = {
  id: 'flatSheet',
  name: 'Custom Flat Sheet',
  description: 'Start from an unfolded sheet and sculpt custom winglets, flaps, and folds in the 2D Crease Pattern Editor.',
  category: 'glider',
  wingspanDesc: 'Full Sheet (~21 cm)',
  difficulty: 'Easy',
  defaultPaper: {
    id: 'usLetter',
    name: 'US Letter (Standard Copy)',
    width: 0.2159,
    height: 0.2794,
    gsm: 80,
    thickness: 0.0001,
    color: '#f8fafc',
    accentColor: '#06b6d4',
    description: 'Standard 20lb / 80 GSM office paper.',
  },
  defaultParams: {
    wingDihedral: 4.0,
    elevonDeflection: 0.0,
    wingFoldPosition: 0.5,
    noseWeightTuck: 0.12,
  },
  foldSteps: [
    {
      id: 'step1',
      name: 'Flat Blank Sheet',
      description: 'Begin with a flat rectangular sheet of paper.',
      crease: { id: 'c1', x1: 0.5, y1: 0.0, x2: 0.5, y2: 1.0 },
      angle: 0,
      isValley: true,
      movingSide: 'right',
    },
    {
      id: 'step2',
      name: 'Center Spine Crease',
      description: 'Lightly crease the centerline and apply slight dihedral or custom 2D folds.',
      crease: { id: 'c2', x1: 0.5, y1: 0.0, x2: 0.5, y2: 1.0 },
      angle: 12,
      isValley: true,
      movingSide: 'right',
    },
  ],
  generateGeometry: (paper: PaperSpec, params: TweakableParams, foldProgress = 1.0): FoldedAirplaneGeometry => {
    const p = Math.max(0, Math.min(1, foldProgress));
    if (p <= 1e-4) {
      return buildFlatSheetGeometry(paper);
    }

    const halfW = paper.width * 0.5;
    const halfL = paper.height * 0.5;
    const span = halfW * (1 - 0.12 * params.wingFoldPosition * p);
    const dihedralRad = ((params.wingDihedral * Math.PI) / 180.0) * p;
    const elevonRad = ((params.elevonDeflection * Math.PI) / 180.0) * p;
    const wingY = Math.tan(dihedralRad) * span;
    const elevonChord = paper.height * 0.16 * p;
    const hingeZ = halfL - elevonChord;
    const tipZ = hingeZ + Math.cos(elevonRad) * elevonChord;
    const tipY = wingY + Math.sin(elevonRad) * elevonChord;
    const noseLayers = Math.max(1, Math.round(1 + params.noseWeightTuck * 8 * p));

    const facets: Facet3D[] = [];
    const addFacet = (
      id: string,
      v0: [number, number, number],
      v1: [number, number, number],
      v2: [number, number, number],
      role: Facet3D['facetRole'],
      layerCount: number
    ) => {
      const e1 = [v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]];
      const e2 = [v2[0] - v0[0], v2[1] - v0[1], v2[2] - v0[2]];
      let nx = e1[1] * e2[2] - e1[2] * e2[1];
      let ny = e1[2] * e2[0] - e1[0] * e2[2];
      let nz = e1[0] * e2[1] - e1[1] * e2[0];
      const len = Math.hypot(nx, ny, nz);
      const area = 0.5 * len;
      if (len > 1e-9) {
        nx /= len;
        ny /= len;
        nz /= len;
      } else {
        nx = 0;
        ny = 1;
        nz = 0;
      }
      facets.push({
        id,
        vertices: [v0, v1, v2],
        uvs: [
          [0.5 + v0[0] / paper.width, 0.5 + v0[2] / paper.height],
          [0.5 + v1[0] / paper.width, 0.5 + v1[2] / paper.height],
          [0.5 + v2[0] / paper.width, 0.5 + v2[2] / paper.height],
        ],
        normal: [nx, ny, nz],
        area,
        centroid: [
          (v0[0] + v1[0] + v2[0]) / 3,
          (v0[1] + v1[1] + v2[1]) / 3,
          (v0[2] + v1[2] + v2[2]) / 3,
        ],
        layerCount,
        facetRole: role,
      });
    };

    const noseZ = -halfL;
    const midZ = -halfL + paper.height * 0.25;
    const nl: [number, number, number] = [-span, wingY, noseZ];
    const nm: [number, number, number] = [0, 0, noseZ];
    const nr: [number, number, number] = [span, wingY, noseZ];
    const ml: [number, number, number] = [-span, wingY, midZ];
    const mm: [number, number, number] = [0, 0, midZ];
    const mr: [number, number, number] = [span, wingY, midZ];
    const hl: [number, number, number] = [-span, wingY, hingeZ];
    const hm: [number, number, number] = [0, 0, hingeZ];
    const hr: [number, number, number] = [span, wingY, hingeZ];
    const tl: [number, number, number] = [-span, tipY, tipZ];
    const tm: [number, number, number] = [0, Math.sin(elevonRad) * elevonChord, tipZ];
    const tr: [number, number, number] = [span, tipY, tipZ];

    // Nose band (weighted by noseWeightTuck)
    addFacet('fs-n-l1', nl, ml, mm, 'nose', noseLayers);
    addFacet('fs-n-l2', nl, mm, nm, 'nose', noseLayers);
    addFacet('fs-n-r1', nm, mm, mr, 'nose', noseLayers);
    addFacet('fs-n-r2', nm, mr, nr, 'nose', noseLayers);

    // Main wing panels
    addFacet('fs-w-l1', ml, hl, hm, 'wing-left', 1);
    addFacet('fs-w-l2', ml, hm, mm, 'wing-left', 1);
    addFacet('fs-w-r1', mm, hm, hr, 'wing-right', 1);
    addFacet('fs-w-r2', mm, hr, mr, 'wing-right', 1);

    // Trailing elevon band
    addFacet('fs-e-l1', hl, tl, tm, 'elevon-left', 1);
    addFacet('fs-e-l2', hl, tm, hm, 'elevon-left', 1);
    addFacet('fs-e-r1', hm, tm, tr, 'elevon-right', 1);
    addFacet('fs-e-r2', hm, tr, hr, 'elevon-right', 1);

    return {
      facets,
      creaseLines3D: [
        [nm, tm],
        [hl, hr],
      ],
      bounds: computeGeometryBounds(facets, paper),
    };
  },
};

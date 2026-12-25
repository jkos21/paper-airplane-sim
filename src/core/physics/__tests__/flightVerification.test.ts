import { describe, it, expect } from 'vitest';
import { ALL_PRESETS } from '../../folding/presets';
import { DEFAULT_PAPER, PAPER_PRESETS } from '../../paper/paperTypes';
import { calculateMassAndAerodynamics } from '../../paper/massCalculator';
import { computeDiscreteFacetAerodynamics, transformVectorByQuaternion } from '../aerodynamics';
import { stepAircraftDynamics } from '../flightDynamics';
import { GYM_ARENA_BOUNDS, resolveArenaCollision } from '../arenaCollision';
import { AircraftState, FoldStep } from '../../folding/foldTypes';
import { applyCustomFoldSteps, blendFromFlatSheet } from '../../folding/customFoldEngine';
import { rotatePointAroundAxis, slicePolygon2D } from '../../folding/polygonSlicer';
import { computeLaunchTransform } from '../../../state/useAirplaneStore';

function makeInitialState(
  massProps: ReturnType<typeof calculateMassAndAerodynamics>,
  overrides: Partial<AircraftState> = {}
): AircraftState {
  return {
    position: [0, 1.7, 0],
    velocity: [0, 0, -7.5],
    quaternion: [0, 0, 0, 1],
    angularVelocity: [0, 0, 0],
    mass: massProps.mass,
    centerOfMass: massProps.centerOfMass,
    neutralPoint: massProps.neutralPoint,
    staticMargin: massProps.staticMargin,
    isAirborne: true,
    isLanded: false,
    flightTime: 0,
    distanceFlown: 0,
    maxAltitude: 1.7,
    maxSpeed: 7.5,
    lastLiftToDrag: 0,
    currentGForce: 1.0,
    ...overrides,
  };
}

describe('Paper Airplane Simulator Architecture Verification', () => {
  // TEST 1: Preset Load, Wing Winding & Mass Conservation
  describe('1. Preset Load, Geometry & Mass Conservation Tests', () => {
    const presetIds = ['classicDart', 'basicGlider', 'nakamuraLock', 'suzanne', 'concordeJet', 'flatSheet'];

    it('should define all 5 iconic presets plus Custom Flat Sheet', () => {
      for (const id of presetIds) {
        expect(ALL_PRESETS[id]).toBeDefined();
        expect(ALL_PRESETS[id].name).toBeTruthy();
        expect(ALL_PRESETS[id].foldSteps.length).toBeGreaterThanOrEqual(2);
      }
    });

    it('should generate valid 3D facets with upward wing normals and conserved sheet mass', () => {
      for (const id of presetIds) {
        const preset = ALL_PRESETS[id];
        const expectedMass =
          (preset.defaultPaper.gsm / 1000) * preset.defaultPaper.width * preset.defaultPaper.height;

        for (const progress of [0, 0.5, 1.0]) {
          const rawGeom = preset.generateGeometry(preset.defaultPaper, preset.defaultParams, progress);
          const geom = blendFromFlatSheet(rawGeom, preset.defaultPaper, progress);
          expect(geom.facets.length).toBeGreaterThanOrEqual(4);

          const massProps = calculateMassAndAerodynamics(preset.defaultPaper, geom.facets);
          expect(massProps.mass).toBeCloseTo(expectedMass, 8);
          expect(massProps.wingspan).toBeGreaterThan(progress === 1.0 ? 0.08 : 0.04);
          expect(massProps.wingspan).toBeLessThanOrEqual(preset.defaultPaper.width * 1.05);

          for (const facet of geom.facets) {
            expect(Number.isFinite(facet.area)).toBe(true);
            expect(facet.area).toBeGreaterThanOrEqual(0);
            expect(facet.normal.every(Number.isFinite)).toBe(true);
            if (facet.facetRole === 'wing-left' || facet.facetRole === 'wing-right' || facet.facetRole.startsWith('elevon')) {
              expect(facet.normal[1], `${id} ${facet.id} p=${progress}`).toBeGreaterThan(0);
            }
          }
        }
      }
    });

    it('should scale conserved mass linearly with GSM and custom sheet dimensions', () => {
      const dart = ALL_PRESETS.classicDart;
      const geomLight = dart.generateGeometry(PAPER_PRESETS.lightweight, dart.defaultParams, 1.0);
      const geomCard = dart.generateGeometry(PAPER_PRESETS.cardstock, dart.defaultParams, 1.0);
      const mLight = calculateMassAndAerodynamics(PAPER_PRESETS.lightweight, geomLight.facets).mass;
      const mCard = calculateMassAndAerodynamics(PAPER_PRESETS.cardstock, geomCard.facets).mass;

      expect(mCard / mLight).toBeCloseTo(160 / 60, 6);

      const customPaper = { ...DEFAULT_PAPER, id: 'custom', width: 0.3, height: 0.4, gsm: 100 };
      const geomCustom = dart.generateGeometry(customPaper, dart.defaultParams, 1.0);
      const mCustom = calculateMassAndAerodynamics(customPaper, geomCustom.facets).mass;
      expect(mCustom).toBeCloseTo(0.3 * 0.4 * 0.1, 8);
    });
  });

  // TEST 2: Center of Mass & Order-Independent Neutral Point
  describe('2. Center of Mass, Neutral Point & Static Stability Tests', () => {
    it('increasing nose ballast tuck should shift CG forward and increase static stability margin', () => {
      const dart = ALL_PRESETS.classicDart;
      const geomLow = dart.generateGeometry(DEFAULT_PAPER, { ...dart.defaultParams, noseWeightTuck: 0.08 }, 1.0);
      const propsLow = calculateMassAndAerodynamics(DEFAULT_PAPER, geomLow.facets);

      const geomHigh = dart.generateGeometry(DEFAULT_PAPER, { ...dart.defaultParams, noseWeightTuck: 0.32 }, 1.0);
      const propsHigh = calculateMassAndAerodynamics(DEFAULT_PAPER, geomHigh.facets);

      expect(propsHigh.centerOfMass[2]).toBeLessThan(propsLow.centerOfMass[2]);
      expect(propsHigh.staticMargin).toBeGreaterThan(propsLow.staticMargin);
    });

    it('should compute identical Neutral Point regardless of facet array order', () => {
      const dart = ALL_PRESETS.classicDart;
      const geom = dart.generateGeometry(DEFAULT_PAPER, dart.defaultParams, 1.0);
      const forward = calculateMassAndAerodynamics(DEFAULT_PAPER, geom.facets);
      const reversed = calculateMassAndAerodynamics(DEFAULT_PAPER, [...geom.facets].reverse());

      expect(reversed.neutralPoint[0]).toBeCloseTo(forward.neutralPoint[0], 10);
      expect(reversed.neutralPoint[1]).toBeCloseTo(forward.neutralPoint[1], 10);
      expect(reversed.neutralPoint[2]).toBeCloseTo(forward.neutralPoint[2], 10);
      expect(reversed.staticMargin).toBeCloseTo(forward.staticMargin, 10);
    });

    it('classifies all 5 folded iconic presets as Stable and an unfolded flat sheet as Unstable', () => {
      const iconicIds = ['classicDart', 'basicGlider', 'nakamuraLock', 'suzanne', 'concordeJet'];
      for (const id of iconicIds) {
        const preset = ALL_PRESETS[id];
        const geom = preset.generateGeometry(preset.defaultPaper, preset.defaultParams, 1.0);
        const props = calculateMassAndAerodynamics(preset.defaultPaper, geom.facets);
        expect(props.stabilityClass, `${id} (margin=${props.staticMargin.toFixed(4)}m)`).toBe('Stable');
      }

      const flatRaw = ALL_PRESETS.flatSheet.generateGeometry(DEFAULT_PAPER, ALL_PRESETS.flatSheet.defaultParams, 0);
      const flat = blendFromFlatSheet(flatRaw, DEFAULT_PAPER, 0);
      const flatProps = calculateMassAndAerodynamics(DEFAULT_PAPER, flat.facets);
      expect(flatProps.stabilityClass).toBe('Unstable');
    });
  });

  // TEST 3: Symmetrical Flight & Body-Frame Torque / Launch Alignment
  describe('3. Symmetry, Launch Alignment & Body-Frame Torque Tests', () => {
    it('symmetrical fold straight glide should maintain zero roll and zero yaw drift', () => {
      const dart = ALL_PRESETS.classicDart;
      const geom = dart.generateGeometry(DEFAULT_PAPER, dart.defaultParams, 1.0);
      const massProps = calculateMassAndAerodynamics(DEFAULT_PAPER, geom.facets);
      let state = makeInitialState(massProps, { velocity: [0, 0, -8.0] });

      for (let i = 0; i < 60; i++) {
        state = stepAircraftDynamics(state, geom.facets, massProps, 1 / 60).state;
      }

      expect(Math.abs(state.position[0])).toBeLessThan(1e-9);
      expect(Math.abs(state.angularVelocity[1])).toBeLessThan(1e-9);
      expect(Math.abs(state.angularVelocity[2])).toBeLessThan(1e-9);
    });

    it('computeLaunchTransform should align velocity with rotated nose (-Z) for arbitrary yaw, pitch, and roll', () => {
      const cases = [
        { velocity: 8, pitch: 0, roll: 0, yaw: 30, height: 1.7 },
        { velocity: 12, pitch: 15, roll: -20, yaw: -35, height: 2.0 },
        { velocity: 6, pitch: -10, roll: 25, yaw: 42, height: 1.5 },
      ];

      for (const lp of cases) {
        const { velocity, quaternion } = computeLaunchTransform(lp);
        const noseDir = transformVectorByQuaternion([0, 0, -1], quaternion);
        const vMag = Math.hypot(...velocity);
        const vDir = [velocity[0] / vMag, velocity[1] / vMag, velocity[2] / vMag];
        const dot = noseDir[0] * vDir[0] + noseDir[1] * vDir[1] + noseDir[2] * vDir[2];
        expect(dot).toBeGreaterThan(0.999999);
      }
    });

    it('yawed flight (+30 deg) should match straight flight distance and altitude (body-frame torque invariance)', () => {
      const glider = ALL_PRESETS.basicGlider;
      const geom = glider.generateGeometry(DEFAULT_PAPER, glider.defaultParams, 1.0);
      const massProps = calculateMassAndAerodynamics(DEFAULT_PAPER, geom.facets);

      const straightLaunch = computeLaunchTransform({ velocity: 8, pitch: 5, roll: 0, yaw: 0, height: 1.7 });
      const yawedLaunch = computeLaunchTransform({ velocity: 8, pitch: 5, roll: 0, yaw: 30, height: 1.7 });

      let stateStraight = makeInitialState(massProps, straightLaunch);
      let stateYawed = makeInitialState(massProps, yawedLaunch);

      for (let i = 0; i < 90; i++) {
        stateStraight = stepAircraftDynamics(stateStraight, geom.facets, massProps, 1 / 60).state;
        stateYawed = stepAircraftDynamics(stateYawed, geom.facets, massProps, 1 / 60).state;
      }

      expect(stateYawed.position[1]).toBeCloseTo(stateStraight.position[1], 4);
      expect(stateYawed.distanceFlown).toBeCloseTo(stateStraight.distanceFlown, 3);
    });
  });

  // TEST 4: Elevon Trim Aerodynamic Authority
  describe('4. Elevon Trim Aerodynamic Tests', () => {
    it('downward elevon trim (-10 deg) should produce nose-down moment vs upward trim (+4 deg)', () => {
      const dart = ALL_PRESETS.classicDart;
      const geomTrimmed = dart.generateGeometry(DEFAULT_PAPER, { ...dart.defaultParams, elevonDeflection: 4.0 }, 1.0);
      const geomDown = dart.generateGeometry(DEFAULT_PAPER, { ...dart.defaultParams, elevonDeflection: -10.0 }, 1.0);

      const propsTrimmed = calculateMassAndAerodynamics(DEFAULT_PAPER, geomTrimmed.facets);
      const propsDown = calculateMassAndAerodynamics(DEFAULT_PAPER, geomDown.facets);

      const aeroTrimmed = computeDiscreteFacetAerodynamics(
        geomTrimmed.facets,
        propsTrimmed.centerOfMass,
        [0, 1.7, 0],
        [0, 0, -8.0],
        [0, 0, 0, 1],
        [0, 0, 0]
      );

      const aeroDown = computeDiscreteFacetAerodynamics(
        geomDown.facets,
        propsDown.centerOfMass,
        [0, 1.7, 0],
        [0, 0, -8.0],
        [0, 0, 0, 1],
        [0, 0, 0]
      );

      expect(aeroTrimmed.totalTorque[0]).toBeGreaterThan(aeroDown.totalTorque[0]);
    });

    it('down-elevon should dive faster than trimmed glider, and +20 deg trim remains finite', () => {
      const glider = ALL_PRESETS.basicGlider;
      const geomDown = glider.generateGeometry(DEFAULT_PAPER, { ...glider.defaultParams, elevonDeflection: -12.0 }, 1.0);
      const geomGood = glider.generateGeometry(DEFAULT_PAPER, { ...glider.defaultParams, elevonDeflection: 2.5 }, 1.0);
      const geomStall = glider.generateGeometry(DEFAULT_PAPER, { ...glider.defaultParams, elevonDeflection: 20.0 }, 1.0);

      const propsDown = calculateMassAndAerodynamics(DEFAULT_PAPER, geomDown.facets);
      const propsGood = calculateMassAndAerodynamics(DEFAULT_PAPER, geomGood.facets);
      const propsStall = calculateMassAndAerodynamics(DEFAULT_PAPER, geomStall.facets);

      let stateDown = makeInitialState(propsDown);
      let stateGood = makeInitialState(propsGood);
      let stateStall = makeInitialState(propsStall, { velocity: [0, 0.5, -10] });

      for (let i = 0; i < 90; i++) {
        stateDown = stepAircraftDynamics(stateDown, geomDown.facets, propsDown, 1 / 60).state;
        stateGood = stepAircraftDynamics(stateGood, geomGood.facets, propsGood, 1 / 60).state;
        stateStall = stepAircraftDynamics(stateStall, geomStall.facets, propsStall, 1 / 60).state;
      }

      expect(stateDown.position[1]).toBeLessThan(stateGood.position[1]);
      expect(stateGood.position[2]).toBeLessThan(stateDown.position[2]);
      expect(stateStall.position.every(Number.isFinite)).toBe(true);
      expect(stateStall.velocity.every(Number.isFinite)).toBe(true);
    });
  });

  // TEST 5: Dihedral Roll Stability
  describe('5. Dihedral Roll Stability Tests', () => {
    it('positive dihedral (+18 deg) generates stronger restoring roll moment than anhedral (-10 deg)', () => {
      const dart = ALL_PRESETS.classicDart;
      const geomDihedral = dart.generateGeometry(DEFAULT_PAPER, { ...dart.defaultParams, wingDihedral: 18.0 }, 1.0);
      const geomAnhedral = dart.generateGeometry(DEFAULT_PAPER, { ...dart.defaultParams, wingDihedral: -10.0 }, 1.0);

      const propsDihedral = calculateMassAndAerodynamics(DEFAULT_PAPER, geomDihedral.facets);
      const propsAnhedral = calculateMassAndAerodynamics(DEFAULT_PAPER, geomAnhedral.facets);

      // Slipping right (+X) while flying forward (-Z) and descending slightly
      const aeroDihedral = computeDiscreteFacetAerodynamics(
        geomDihedral.facets,
        propsDihedral.centerOfMass,
        [0, 1.7, 0],
        [0.6, -0.3, -7.0],
        [0, 0, 0, 1],
        [0, 0, 0]
      );
      const aeroAnhedral = computeDiscreteFacetAerodynamics(
        geomAnhedral.facets,
        propsAnhedral.centerOfMass,
        [0, 1.7, 0],
        [0.6, -0.3, -7.0],
        [0, 0, 0, 1],
        [0, 0, 0]
      );

      // Positive dihedral rolls left wing down / restores right-bank (+Z moment) more positively than anhedral
      expect(aeroDihedral.totalTorque[2]).toBeGreaterThan(aeroAnhedral.totalTorque[2]);
      expect(aeroDihedral.liftToDrag).toBeGreaterThan(0.5);
    });
  });

  // TEST 6: High/Zero Velocity NaN Safety & Arena Collision
  describe('6. Numerical Boundedness & Arena Collision Tests', () => {
    it('handles high velocity (15 m/s) and zero velocity (0 m/s) without NaN blowups and settles on floor', () => {
      const dart = ALL_PRESETS.classicDart;
      const geom = dart.generateGeometry(DEFAULT_PAPER, dart.defaultParams, 1.0);
      const massProps = calculateMassAndAerodynamics(DEFAULT_PAPER, geom.facets);

      let fast = makeInitialState(massProps, { velocity: [0, 2, -15] });
      let zero = makeInitialState(massProps, { velocity: [0, 0, 0], position: [0, 0.5, 0] });

      for (let i = 0; i < 360; i++) {
        fast = stepAircraftDynamics(fast, geom.facets, massProps, 1 / 60).state;
        zero = stepAircraftDynamics(zero, geom.facets, massProps, 1 / 60).state;
        expect(fast.position.every(Number.isFinite)).toBe(true);
        expect(fast.velocity.every(Number.isFinite)).toBe(true);
        expect(fast.quaternion.every(Number.isFinite)).toBe(true);
        expect(Math.hypot(...fast.velocity)).toBeLessThanOrEqual(35.01);
        expect(fast.position[1]).toBeLessThanOrEqual(GYM_ARENA_BOUNDS.ceilingY);
        expect(fast.position[0]).toBeGreaterThanOrEqual(GYM_ARENA_BOUNDS.minX);
        expect(fast.position[0]).toBeLessThanOrEqual(GYM_ARENA_BOUNDS.maxX);
        expect(fast.position[2]).toBeGreaterThanOrEqual(GYM_ARENA_BOUNDS.minZ);
        expect(fast.position[2]).toBeLessThanOrEqual(GYM_ARENA_BOUNDS.maxZ);
      }

      expect(zero.isLanded).toBe(true);

      const wallHit = resolveArenaCollision([15, 2, -40], [5, 0, -5], [0, 0, 0], 1 / 60);
      expect(wallHit.hasCollided).toBe(true);
      expect(wallHit.newPosition[0]).toBe(GYM_ARENA_BOUNDS.maxX);
      expect(wallHit.newPosition[2]).toBe(GYM_ARENA_BOUNDS.minZ);
    });
  });

  // TEST 7: Polygon Slicer & Custom 2D Crease Folding Engine
  describe('7. Polygon Slicer & Custom 3D Crease Folding Tests', () => {
    it('slices a unit square cleanly while conserving total area', () => {
      const square = {
        id: 'sq',
        layerCount: 1,
        points: [
          { x: 0, y: 0 },
          { x: 1, y: 0 },
          { x: 1, y: 1 },
          { x: 0, y: 1 },
        ],
      };
      const sliced = slicePolygon2D(square, { x: 0.25, y: 0 }, { x: 0.25, y: 1 });
      expect(sliced.left).not.toBeNull();
      expect(sliced.right).not.toBeNull();

      const areaOf = (pts: { x: number; y: number }[]) => {
        let sum = 0;
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i];
          const b = pts[(i + 1) % pts.length];
          sum += a.x * b.y - b.x * a.y;
        }
        return Math.abs(sum) * 0.5;
      };

      expect(areaOf(sliced.left!.points) + areaOf(sliced.right!.points)).toBeCloseTo(1.0, 6);
    });

    it('rotates a 3D point 90 degrees via Rodrigues axis rotation', () => {
      const rotated = rotatePointAroundAxis([1, 0, 0], [0, 0, 0], [0, 0, 1], Math.PI / 2);
      expect(rotated[0]).toBeCloseTo(0, 8);
      expect(rotated[1]).toBeCloseTo(1, 8);
      expect(rotated[2]).toBeCloseTo(0, 8);
    });

    it('applies custom winglet fold steps onto flatSheet geometry and raises wingtip Y', () => {
      const sheet = ALL_PRESETS.flatSheet.generateGeometry(DEFAULT_PAPER, ALL_PRESETS.flatSheet.defaultParams, 0);
      const customSteps: FoldStep[] = [
        {
          id: 'winglet-l',
          name: 'Left Winglet',
          crease: { id: 'wl', x1: 0.15, y1: 0.0, x2: 0.15, y2: 1.0 },
          angle: 75,
          isValley: true,
          movingSide: 'left',
        },
        {
          id: 'winglet-r',
          name: 'Right Winglet',
          crease: { id: 'wr', x1: 0.85, y1: 0.0, x2: 0.85, y2: 1.0 },
          angle: 75,
          isValley: true,
          movingSide: 'right',
        },
      ];

      const folded = applyCustomFoldSteps(sheet, DEFAULT_PAPER, customSteps, 1.0);
      expect(folded.facets.length).toBeGreaterThan(sheet.facets.length);
      expect(folded.bounds.maxY).toBeGreaterThan(0.02);

      const propsSheet = calculateMassAndAerodynamics(DEFAULT_PAPER, sheet.facets);
      const propsFolded = calculateMassAndAerodynamics(DEFAULT_PAPER, folded.facets);
      expect(propsFolded.centerOfMass[1]).toBeGreaterThan(propsSheet.centerOfMass[1]);
      expect(propsFolded.mass).toBeCloseTo(propsSheet.mass, 8);
    });
  });
});

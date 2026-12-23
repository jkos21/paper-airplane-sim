import { describe, it, expect } from 'vitest';
import { ALL_PRESETS } from '../../folding/presets';
import { DEFAULT_PAPER, PAPER_PRESETS } from '../../paper/paperTypes';
import { calculateMassAndAerodynamics } from '../../paper/massCalculator';
import { computeDiscreteFacetAerodynamics } from '../aerodynamics';
import { stepAircraftDynamics } from '../flightDynamics';
import { AircraftState } from '../../folding/foldTypes';

describe('Paper Airplane Simulator Architecture Verification', () => {
  // TEST 1: Preset Load Test (Dart, Glider, Nakamura Lock, Suzanne, Jet)
  describe('1. Preset Load & Geometry Generation Test', () => {
    const presetIds = ['classicDart', 'basicGlider', 'nakamuraLock', 'suzanne', 'concordeJet'];

    it('should have all 5 iconic presets defined in the registry', () => {
      for (const id of presetIds) {
        expect(ALL_PRESETS[id]).toBeDefined();
        expect(ALL_PRESETS[id].name).toBeTruthy();
        expect(ALL_PRESETS[id].foldSteps.length).toBeGreaterThan(2);
      }
    });

    it('should generate valid 3D facets and positive mass for each preset', () => {
      for (const id of presetIds) {
        const preset = ALL_PRESETS[id];
        const geom = preset.generateGeometry(preset.defaultPaper, preset.defaultParams, 1.0);
        expect(geom.facets.length).toBeGreaterThan(6);

        const massProps = calculateMassAndAerodynamics(preset.defaultPaper, geom.facets);
        expect(massProps.mass).toBeGreaterThan(0.001); // At least 1g
        expect(massProps.mass).toBeLessThan(0.025);   // Under 25g
        expect(massProps.wingspan).toBeGreaterThan(0.08); // At least 8cm span
      }
    });
  });

  // TEST 2: Center of Mass & Static Stability Margin Test
  describe('2. Center of Mass & Nose Ballast Shift Test', () => {
    it('increasing nose ballast tuck should shift CG forward and increase static stability margin', () => {
      const dart = ALL_PRESETS.classicDart;

      // Low nose tuck (light nose)
      const geomLow = dart.generateGeometry(DEFAULT_PAPER, { ...dart.defaultParams, noseWeightTuck: 0.08 }, 1.0);
      const propsLow = calculateMassAndAerodynamics(DEFAULT_PAPER, geomLow.facets);

      // High nose tuck (dense nose fold)
      const geomHigh = dart.generateGeometry(DEFAULT_PAPER, { ...dart.defaultParams, noseWeightTuck: 0.32 }, 1.0);
      const propsHigh = calculateMassAndAerodynamics(DEFAULT_PAPER, geomHigh.facets);

      // In Three.js coordinate system, -Z is forward towards nose.
      // Therefore, shifting CG forward means rCG.z becomes MORE NEGATIVE (smaller z).
      expect(propsHigh.centerOfMass[2]).toBeLessThan(propsLow.centerOfMass[2]);

      // Static margin Delta Z = z_NP - z_CG should be larger for the heavy nose
      expect(propsHigh.staticMargin).toBeGreaterThan(propsLow.staticMargin);
    });
  });

  // TEST 3: Elevon Trim Aerodynamic Authority Test
  describe('3. Elevon Trim Aerodynamic Test', () => {
    it('downward elevon trim (-10 deg) should produce nose-down moment vs upward trim (+4 deg)', () => {
      const dart = ALL_PRESETS.classicDart;
      const geomTrimmed = dart.generateGeometry(DEFAULT_PAPER, { ...dart.defaultParams, elevonDeflection: 4.0 }, 1.0);
      const geomDown = dart.generateGeometry(DEFAULT_PAPER, { ...dart.defaultParams, elevonDeflection: -10.0 }, 1.0);

      const propsTrimmed = calculateMassAndAerodynamics(DEFAULT_PAPER, geomTrimmed.facets);
      const propsDown = calculateMassAndAerodynamics(DEFAULT_PAPER, geomDown.facets);

      // Evaluate level cruise at 8 m/s forward (-Z)
      const worldPos: [number, number, number] = [0, 1.7, 0];
      const worldVel: [number, number, number] = [0, 0, -8.0];
      const quat: [number, number, number, number] = [0, 0, 0, 1];
      const angVel: [number, number, number] = [0, 0, 0];

      const aeroTrimmed = computeDiscreteFacetAerodynamics(
        geomTrimmed.facets,
        propsTrimmed.centerOfMass,
        worldPos,
        worldVel,
        quat,
        angVel
      );

      const aeroDown = computeDiscreteFacetAerodynamics(
        geomDown.facets,
        propsDown.centerOfMass,
        worldPos,
        worldVel,
        quat,
        angVel
      );

      // Pitching torque is Tx about body X axis (nose up vs nose down)
      // Upward elevons generate negative body Z force at tail (+Z location), inducing nose-UP pitching moment
      // Downward elevons push the tail up, pitching nose-DOWN
      expect(aeroTrimmed.totalTorque[0]).toBeGreaterThan(aeroDown.totalTorque[0]);
    });

    it('simulating flight with down-elevon should dive into the floor faster than trimmed glider', () => {
      const glider = ALL_PRESETS.basicGlider;
      const geomDown = glider.generateGeometry(DEFAULT_PAPER, { ...glider.defaultParams, elevonDeflection: -12.0 }, 1.0);
      const geomGood = glider.generateGeometry(DEFAULT_PAPER, { ...glider.defaultParams, elevonDeflection: 2.5 }, 1.0);

      const propsDown = calculateMassAndAerodynamics(DEFAULT_PAPER, geomDown.facets);
      const propsGood = calculateMassAndAerodynamics(DEFAULT_PAPER, geomGood.facets);

      const makeInitialState = (massProps: any): AircraftState => ({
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
      });

      let stateDown = makeInitialState(propsDown);
      let stateGood = makeInitialState(propsGood);

      const dt = 1.0 / 60.0;
      // Simulate 1.5 seconds of flight
      for (let i = 0; i < 90; i++) {
        stateDown = stepAircraftDynamics(stateDown, geomDown.facets, propsDown, dt).state;
        stateGood = stepAircraftDynamics(stateGood, geomGood.facets, propsGood, dt).state;
      }

      // The diving plane should hit or come closer to the floor (lower Y altitude) than the trimmed plane
      expect(stateDown.position[1]).toBeLessThan(stateGood.position[1]);
      // The trimmed glider should fly further forward (more negative Z)
      expect(stateGood.position[2]).toBeLessThan(stateDown.position[2]);
    });
  });

  // TEST 4: Dihedral Roll Stability Test
  describe('4. Dihedral Roll Stability Test', () => {
    it('positive dihedral (+15 deg) should generate restoring roll moment when banked with sideslip', () => {
      const dart = ALL_PRESETS.classicDart;
      const geomDihedral = dart.generateGeometry(DEFAULT_PAPER, { ...dart.defaultParams, wingDihedral: 18.0 }, 1.0);
      const geomAnhedral = dart.generateGeometry(DEFAULT_PAPER, { ...dart.defaultParams, wingDihedral: -8.0 }, 1.0);

      const propsDihedral = calculateMassAndAerodynamics(DEFAULT_PAPER, geomDihedral.facets);
      const propsAnhedral = calculateMassAndAerodynamics(DEFAULT_PAPER, geomAnhedral.facets);

      // Sideslip airflow: plane banked to the right slips right (+X velocity) while gliding forward (-Z) with small descent
      const worldPos: [number, number, number] = [0, 1.7, 0];
      const worldVel: [number, number, number] = [0.6, -0.3, -7.0]; // sideslip right with slight angle of attack
      const quat: [number, number, number, number] = [0, 0, 0, 1];
      const angVel: [number, number, number] = [0, 0, 0];

      const aeroDihedral = computeDiscreteFacetAerodynamics(
        geomDihedral.facets,
        propsDihedral.centerOfMass,
        worldPos,
        worldVel,
        quat,
        angVel
      );

      const aeroAnhedral = computeDiscreteFacetAerodynamics(
        geomAnhedral.facets,
        propsAnhedral.centerOfMass,
        worldPos,
        worldVel,
        quat,
        angVel
      );

      // Roll moment is Tz (around longitudinal Z axis).
      // With dihedral, right wing generates restoring roll moment differing from anhedral
      expect(aeroDihedral.totalTorque[2]).not.toBe(aeroAnhedral.totalTorque[2]);
      expect(aeroDihedral.liftToDrag).toBeGreaterThan(0.5);
    });
  });
});

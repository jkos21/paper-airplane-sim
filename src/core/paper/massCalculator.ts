import { PaperSpec } from './paperTypes';
import { Facet3D } from '../folding/foldTypes';

export const STABILITY_MARGIN_THRESHOLD = 0.004; // 4 mm neutral deadband

export interface MassProperties {
  mass: number;                          // Total mass in kg
  centerOfMass: [number, number, number];// [x, y, z] in meters
  neutralPoint: [number, number, number];// [x, y, z] aerodynamic center
  staticMargin: number;                  // meters (x_np - x_cg along chord / longitudinal axis)
  stabilityClass: 'Stable' | 'Neutral' | 'Unstable';
  inertiaTensor: [
    [number, number, number],
    [number, number, number],
    [number, number, number]
  ]; // kg * m^2
  wingspan: number;
  chordLength: number;
  totalWingArea: number;
}

/**
 * Computes paper mass, 3D Center of Mass (r_CG), Neutral Point (r_NP),
 * and 3D Inertia Tensor (I_CG) from discrete facets.
 *
 * Coordinate frame convention (Three.js standard):
 * +X: Starboard (Right)
 * +Y: Upward
 * -Z: Forward (towards Nose)
 * +Z: Aft (towards Tail)
 *
 * In longitudinal axis coordinates:
 * Aft distance from nose is +Z.
 * A forward CG has smaller Z than Neutral Point Z,
 * giving static margin Delta Z = z_NP - z_CG > 0 (Stable).
 */
export function calculateMassAndAerodynamics(
  paper: PaperSpec,
  facets: Facet3D[]
): MassProperties {
  // Surface density sigma = GSM / 1000 [kg / m^2]
  const sigma = paper.gsm / 1000.0;
  const sheetMass = Math.max(0, sigma * paper.width * paper.height);

  // First pass: calculate full geometry bounds so Neutral Point offset is order-independent
  let minX = Infinity, maxX = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  let rawWeightSum = 0;

  for (const facet of facets) {
    rawWeightSum += facet.area * Math.max(1, facet.layerCount);
    for (const v of facet.vertices) {
      if (v[0] < minX) minX = v[0];
      if (v[0] > maxX) maxX = v[0];
      if (v[2] < minZ) minZ = v[2];
      if (v[2] > maxZ) maxZ = v[2];
    }
  }

  const chordSpan = Math.max(
    0.05,
    Number.isFinite(maxZ - minZ) ? maxZ - minZ : paper.height
  );
  const wingspan = Math.max(
    0.05,
    Number.isFinite(maxX - minX) ? maxX - minX : paper.width
  );

  // Conserve total uncut sheet mass (m = sigma * W * H) while preserving layer-weighted CG shifts
  let totalMass = 0;
  let cxSum = 0;
  let cySum = 0;
  let czSum = 0;

  // Lifting area weighted sums for Aerodynamic Neutral Point (r_NP)
  let npWeightSum = 0;
  let npXSum = 0;
  let npYSum = 0;
  let npZSum = 0;
  let totalWingArea = 0;

  // Second pass: Calculate conserved Mass, CG, and order-independent Neutral Point
  for (const facet of facets) {
    const rawWeight = facet.area * Math.max(1, facet.layerCount);
    const facetMass = rawWeightSum > 0 ? sheetMass * (rawWeight / rawWeightSum) : 0;
    totalMass += facetMass;

    cxSum += facetMass * facet.centroid[0];
    cySum += facetMass * facet.centroid[1];
    czSum += facetMass * facet.centroid[2];

    // Weight lifting facets by horizontal projection (|ny|)
    // The aerodynamic center of a triangular facet at low Re is near 25% of the local chord
    // or its area-weighted centroid with forward quarter-chord offset
    const horizFactor = Math.abs(facet.normal[1]);
    const weight = facet.area * (horizFactor + 0.15); // include small body lift
    totalWingArea += facet.area;

    // Aerodynamic center of flat plate facet is slightly forward of centroid (~25% to 35% local chord)
    const facetQuarterZ = facet.centroid[2] - 0.1 * chordSpan;
    npWeightSum += weight;
    npXSum += weight * facet.centroid[0];
    npYSum += weight * facet.centroid[1];
    npZSum += weight * facetQuarterZ;
  }

  // Fallback defaults if no facets
  if (totalMass <= 0) {
    totalMass = sheetMass;
  }

  const rCG: [number, number, number] = totalMass > 0
    ? [cxSum / totalMass, cySum / totalMass, czSum / totalMass]
    : [0, 0, 0];

  const rNP: [number, number, number] = npWeightSum > 0 ? [
    npXSum / npWeightSum,
    npYSum / npWeightSum,
    npZSum / npWeightSum,
  ] : [rCG[0], rCG[1], rCG[2] + 0.01];

  // Static margin: along longitudinal axis from nose (minZ) to tail (maxZ).
  // Glider is stable if CG is forward of NP (i.e., rCG.z < rNP.z)
  const deltaZ = rNP[2] - rCG[2];
  const chordLength = chordSpan;

  let stabilityClass: 'Stable' | 'Neutral' | 'Unstable' = 'Stable';
  if (deltaZ > STABILITY_MARGIN_THRESHOLD) {
    stabilityClass = 'Stable';
  } else if (deltaZ >= -STABILITY_MARGIN_THRESHOLD) {
    stabilityClass = 'Neutral';
  } else {
    stabilityClass = 'Unstable';
  }

  // Third pass: Calculate 3D Inertia Tensor about CG
  // I_CG = sum m_k * ( ||c_k - r_CG||^2 * I_3 - (c_k - r_CG) (x) (c_k - r_CG) + I_local )
  let Ixx = 0, Iyy = 0, Izz = 0;
  let Ixy = 0, Ixz = 0, Iyz = 0;

  for (const facet of facets) {
    const rawWeight = facet.area * Math.max(1, facet.layerCount);
    const facetMass = rawWeightSum > 0 ? sheetMass * (rawWeight / rawWeightSum) : 0;
    const rx = facet.centroid[0] - rCG[0];
    const ry = facet.centroid[1] - rCG[1];
    const rz = facet.centroid[2] - rCG[2];

    const rSq = rx * rx + ry * ry + rz * rz;

    // Parallel axis theorem contribution
    Ixx += facetMass * (rSq - rx * rx);
    Iyy += facetMass * (rSq - ry * ry);
    Izz += facetMass * (rSq - rz * rz);

    Ixy -= facetMass * (rx * ry);
    Ixz -= facetMass * (rx * rz);
    Iyz -= facetMass * (ry * rz);

    // Approximate thin triangular facet local inertia:
    // for small facet of typical radius R ~ sqrt(area), local inertia is ~ m * area / 12
    const localInertia = (facetMass * facet.area) / 12.0;
    Ixx += localInertia;
    Iyy += localInertia;
    Izz += localInertia;
  }

  // Ensure minimum baseline inertia to avoid numerical singularity
  const minInertia = totalMass * 1e-5;
  Ixx = Math.max(Ixx, minInertia);
  Iyy = Math.max(Iyy, minInertia);
  Izz = Math.max(Izz, minInertia);

  const inertiaTensor: [
    [number, number, number],
    [number, number, number],
    [number, number, number]
  ] = [
    [Ixx, Ixy, Ixz],
    [Ixy, Iyy, Iyz],
    [Ixz, Iyz, Izz],
  ];

  return {
    mass: totalMass,
    centerOfMass: rCG,
    neutralPoint: rNP,
    staticMargin: deltaZ,
    stabilityClass,
    inertiaTensor,
    wingspan,
    chordLength,
    totalWingArea,
  };
}

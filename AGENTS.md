# Paper Airplane Simulator & Fold Studio — Agent Instructions

## 1. Architecture & Local Commands
Browser-based 3D Paper Airplane Fold Studio and 6-DOF discrete-facet indoor aerodynamics simulator (React 19 + TypeScript + Three.js + Vite + Vitest), aligned with [solution_architecture.md](./solution_architecture.md) and [ROADMAP.md](./ROADMAP.md).

- `npm run dev` — Start Vite dev server.
- `npm run typecheck` — Run strict TypeScript checking (`tsc --noEmit`).
- `npm test` — Run Vitest physics and public-hygiene suites (`vitest run`).
- `npm run build` — Typecheck and produce `dist/` production bundle.
- `npm run preview` — Serve `dist/` locally with Zero-API static security headers.
- `npm run verify` — Full local gate (`tsc --noEmit && vitest run && vite build`).

## 2. Module Ownership

| Path | Responsibility |
| :--- | :--- |
| `index.html`, `public/favicon.svg` | HTML shell, viewport metadata, and app icon (zero external URLs). |
| `src/core/paper/` | Sheet presets, GSM density, conserved mass, CG, Neutral Point, and inertia tensor. |
| `src/core/folding/` | `polygonSlicer.ts`, `customFoldEngine.ts`, `meshGenerator.ts`, and aircraft presets. |
| `src/core/physics/` | Discrete-facet aerodynamics, 6-DOF dynamics integrator, arena bounds & collision. |
| `src/state/useAirplaneStore.ts` | Shared state store, intrinsic Euler launch transform, fold/custom-step actions. |
| `src/components/canvas/` | Three.js scene, indoor gym, airplane mesh, CG/NP gizmo, trajectory ribbon, camera rig. |
| `src/components/ui/` | Header, Studio sidebar, native `<dialog>` 2D Crease Editor, slingshot launch dock, telemetry HUD. |
| `src/styles/main.css` | Self-contained CSS variables, responsive layouts, touch target sizing, dialog styles. |
| `tests/publicHygiene.test.ts` | License, CSP, CI/deploy workflow, and identifier-free repository hygiene checks. |

## 3. Physics, CSP & UX Invariants
- **Coordinate Frame:** `+X` right (starboard), `+Y` up, `-Z` forward (nose), `+Z` aft (tail). Static margin is `z_NP - z_CG` (`> 0.004 m` Stable, `[-0.004, 0.004]` Neutral, `< -0.004` Unstable).
- **Frame Consistency:** `computeDiscreteFacetAerodynamics` returns `totalForce` in **world** frame and `totalTorque` in **body** frame to match Euler's rotational equations in `stepAircraftDynamics`.
- **Mass Conservation:** `calculateMassAndAerodynamics` conserves uncut sheet mass `sigma * W * H` while weighting facet mass by `area * layerCount`.
- **Zero-API Static CSP:** Keep all scripts, styles, fonts, and assets self-hosted with zero external `http://` or `https://` runtime requests (`default-src 'self'; connect-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:;`).
- **Required Verification:** Run `npm run verify` before committing and confirm zero TypeScript, Vitest, or Vite build warnings.

## 4. Deployment & Secrets Policy
- Pushes to `main` run `.github/workflows/ci.yml` (`test-and-syntax` + full-history `gitleaks` scan) and `.github/workflows/deploy.yml` (keyless OIDC static deploy when repository secrets are configured).
- Deploy configuration lives strictly in GitHub Actions secrets.
- **Never commit AWS account IDs, role ARNs, bucket names or prefixes, distribution IDs, response-header policy names or IDs, Route 53 zone IDs, personal emails, or local absolute home paths** in repository files, commit messages, or PR text.
- **Do not rename or transfer this repository** — the OIDC trust policy is pinned to the current repository.

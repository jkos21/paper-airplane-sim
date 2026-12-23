# Paper Airplane Simulator & Fold Studio — Agent Roadmap

> **Visibility Track:** Currently `PRIVATE` → Promote to **`PUBLIC`** after Phase 0 & Phase 1 verification.
> **Target Domain:** `https://airplanes.kosterman.com` (static CDN hosting).
> **Architecture Spec:** [`solution_architecture.md`](./solution_architecture.md) is the canonical mathematical, geometric, and aerodynamic specification.

---

## Agent Mission Brief

This repository implements a browser-based 3D Paper Airplane Fold Studio and 6-DOF discrete-facet indoor aerodynamics simulator (React 19 + TypeScript + Three.js + Vite + Vitest). Your objective is to verify implementation completeness against [`solution_architecture.md`](./solution_architecture.md), harden automated physics/build CI, deploy to `https://airplanes.kosterman.com`, and publish the repository openly.

---

## Phase 0: Implementation Audit, Testing & Repo Hygiene

- [x] **0.1 Spec-to-Code Completeness Audit**
  - Walk every component in [`solution_architecture.md`](./solution_architecture.md) (Paper presets & GSM density, Custom sheet dimensions, Parametric Sliders + live-sliced 2D Crease Line Editor, Fold Sequence scrub slider, independent CG $\mathbf{r}_{\text{CG}}$ & Neutral Point $\mathbf{r}_{\text{NP}}$ stability badge/gizmos, 6-DOF gymnasium flight arena, body-frame torque & aligned launch yaw quaternion, slingshot aim pad, camera rigs, and telemetry HUD).
  - Document and close P0 physics, geometry, and usability gaps so every exposed control works deterministically.
- [x] **0.2 Physics & Build Verification Gate**
  - Expand Vitest coverage alongside `flightVerification.test.ts` (mass conservation, order-independent NP, wing normal winding, symmetrical fold zero-roll/zero-yaw invariance, yawed launch alignment & body-frame torque consistency, dihedral self-righting vs. anhedral divergence, elevon trim & stall boundedness, arena bounds, `polygonSlicer` + `customFoldEngine`, and `tsc --noEmit && vitest run && vite build`).
  - Add `README.md`, `LICENSE` (`MIT`), `AGENTS.md`, `.github/workflows/ci.yml`, `.github/dependabot.yml`, and `tests/publicHygiene.test.ts`.
- [x] **0.3 Pre-Public Security & PII Check**
  - Run `gitleaks detect --source . -v` across full git history and verify zero infrastructure/PII identifiers remain in files or commits; ensure `.gitignore` excludes `node_modules/`, `dist/`, `build/`, `coverage/`, `.env*`, `.worktrees/`, and `.DS_Store`.

---

## Phase 1: Static Edge Hosting & Public Launch (`airplanes.kosterman.com`)

- [x] **1.1 Responsive / Touch Viewport Check & CSP Compliance**
  - Verify Three.js canvas resize, touch pointer orbit/pinch-zoom and slingshot launch controls on mobile/tablet, native `<dialog>` crease editor, and production bundle compatibility with the Zero-API static CSP header profile (`default-src 'self'`).
- [ ] **1.2 Keyless OIDC Deployment**
  - Create `.github/workflows/deploy.yml` running `npm ci && npm run verify`, uploading `dist/` static assets (immutable cache on `assets/**`, `must-revalidate` on `index.html`), and invalidating the CDN cache. *(Workflow added; awaiting hosting secrets & live deploy verification.)*
- [ ] **1.3 Flip Repository to `PUBLIC`**
  - Once `https://airplanes.kosterman.com` is live and verified:
    - Flip `jkos21/paper-airplane-sim` to `PUBLIC` with repository description, homepage `https://airplanes.kosterman.com`, and topics.
    - Apply strict read-only public lockdown, branch protection (`test-and-syntax`), Secret Scanning, and Push Protection.

---

## Phase 2: Studio & Community Polish

- [ ] **2.1 Curated Aircraft Presets & Shareable Fold URLs**
  - Ship well-trimmed reference presets (Classic Dart, Nakamura Lock, Wide Glider, Canard/Stunt) with deterministic URL hash serialization of paper spec + crease steps so users can share custom designs via link.
- [ ] **2.2 Printable 1:1 Crease Pattern Export**
  - Add one-click SVG/PDF flat crease-pattern export (dashed valley / dot-dash mountain lines scaled to US Letter / A4 / Square) so users can fold and fly their simulated plane in the real world.

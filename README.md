# Paper Airplane Simulator & Fold Studio

Interactive 3D Paper Airplane Fold Studio and real-time 6-DOF discrete-facet indoor aerodynamics simulator built with React 19, TypeScript, Three.js, and Vite.

**Live app:** https://airplanes.kosterman.com

## Highlights

- **Paper & Mass Modeling:** Standard sheets (US Letter, A4, Airmail Lightweight 60 GSM, Heavy Cardstock 160 GSM, Origami Square) plus custom width/length sliders, GSM density (`50–220 g/m²`), conserved uncut sheet mass ($m = \sigma W H$), layer-weighted Center of Mass ($\mathbf{r}_{\text{CG}}$), order-independent Neutral Point ($\mathbf{r}_{\text{NP}}$), and full 3D inertia tensor ($\mathbf{I}_{\text{CG}}$).
- **Dual Fold Studio:**
  - **6 Built-in Presets:** Classic Delta Dart, Standard High-Lift Glider, Nakamura Lock, Suzanne (World Record Glider), Concorde Supersonic Jet, and Custom Flat Sheet.
  - **Parametric Tuning:** Live wing dihedral angle (`-10°..+35°`), elevon trim deflection (`-20°..+20°`), wing fold span ratio, and nose ballast tuck.
  - **2D Crease Pattern Editor:** Interactive native modal editor with aspect-matched sheet canvas, valley/mountain fold direction, angle (`0°–180°`), moving flap selection, optional L/R symmetry mirroring, and Sutherland-Hodgman polygon slicing into real 3D geometry.
  - **Fold Sequence Inspector:** Step buttons and `0–100%` scrub slider animating from a flat sheet to the folded aircraft.
- **Stability Visualization:** Independent Center of Mass (yellow/black quadrant sphere), Neutral Point (cyan octahedron), and static margin axis gizmos synced to the longitudinal stability badge (`Stable`, `Neutral`, `Unstable`).
- **6-DOF Indoor Flight Arena:** Sub-stepped discrete-facet Blade Element Theory simulator inside a zero-wind gymnasium (`40 m × 25 m × 12 m`) with ground effect, stall transition, body-frame rotational dynamics, slingshot pull-pad + launch angle sliders, 4 camera modes (`Chase`, `Cockpit FP`, `Spotter`, `Free Orbit` with mouse & touch pinch-zoom), speed-colored trajectory ribbon, and live telemetry HUD (`Airspeed`, `Altitude`, `Distance`, `L/D`, `G-Force`).
- **Zero-API Static Security:** Runs 100% client-side with zero external API calls, zero external font/script requests, and strict Content Security Policy compatibility (`default-src 'self'`).

## Local Development

```bash
npm install
npm run dev
```

## Verification Gate

```bash
npm run verify
```

Runs strict TypeScript checking (`tsc --noEmit`), Vitest physics and repository hygiene tests (`vitest run`), and the production Vite build (`vite build`). To preview the production bundle locally with the same strict security headers used in hosting:

```bash
npm run preview
```

## Architecture & Docs

- [solution_architecture.md](./solution_architecture.md) — Mathematical, geometric, and aerodynamic specification
- [ROADMAP.md](./ROADMAP.md) — Implementation and launch milestones
- [AGENTS.md](./AGENTS.md) — Repository conventions and module map

## Agentic Development & Disclaimer

This project is built through **human-directed agentic software engineering**:

- **Planner/Executor Orchestration:** Frontier planning models pair with fast execution agents under human product direction, visual review, and repository-level specs ([`solution_architecture.md`](./solution_architecture.md), [`AGENTS.md`](./AGENTS.md), and [`ROADMAP.md`](./ROADMAP.md)).
- **Spec- & Contract-First Isolation:** Coordinate-frame conventions, mass-conservation invariants, and module ownership across folding geometry, 6-DOF aerodynamics, and Three.js UI components are locked upfront so work can advance safely in isolated Git worktrees without cross-module drift.
- **Automated Verification & Hygiene Gates:** Every change is gated by `npm run verify` (strict `tsc --noEmit`, Vitest physics and public-hygiene suites, and Vite production build), headless browser inspection, and strict static-CSP/secret-scanning CI checks.

> **Domain Expertise & Verification Note:** I am not an expert in either mathematics or physics, and the geometric folding, inertia-tensor, and 6-DOF aerodynamic formulas and algorithms shown or used in this project have not been independently verified by domain experts. Treat this simulator as an interactive educational exploration rather than an authoritative scientific or engineering reference.

See [Architecture & Engineering Notes](https://kosterman.com/architecture.html) for the portfolio-wide cloud, security, and agentic engineering blueprint.

This simulator is provided for educational and informational purposes using simplified low-Reynolds discrete-facet approximations and does not guarantee exact real-world flight trajectories. Provided **without warranty of any kind**.

## License

Released under the [MIT License](./LICENSE). Copyright (c) 2026 James Kosterman.

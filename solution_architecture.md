# Paper Airplane Simulator & Fold Studio: Technical Architecture & Specification

## 1. Project Overview & Scope

A high-performance, browser-based 3D Paper Airplane Simulator and Fold Studio. The system enables users to select and customize paper dimensions and density, fold planes using either parametric sliders or custom 2D crease lines, inspect Center of Mass (CG) and aerodynamic stability, and launch the crafted airplane into a 3D indoor flight arena governed by real-time 6-DOF low-Reynolds aerodynamics.

### Core Features
1. **Paper & Preset Management:**
   - Standard presets: US Letter ($215.9 \times 279.4\,\text{mm}$), A4 ($210 \times 297\,\text{mm}$), Origami Square ($200 \times 200\,\text{mm}$), Heavy Cardstock ($160\,\text{GSM}$), and Custom dimensions.
   - Paper density / weight modeling: Standard copy paper ($75\text{--}80\,\text{GSM}$), lightweight ($60\,\text{GSM}$), heavy cardstock ($160\,\text{GSM}$).
2. **Dual Fold Editing System:**
   - **Parametric Sliders:** Real-time adjustments for wing dihedral angle, elevon trim tab deflection, wing fold span ratio, and nose lock fold tightness.
   - **2D Crease Line Editor:** Interactive 2D sheet view allowing users to define crease lines, fold directions (valley/mountain), angles ($0^\circ \to 180^\circ$), and active folding flaps.
   - **Fold Sequence Inspector:** Step-by-step scrub slider animating the folding process from flat 2D sheet to complete 3D aircraft.
3. **Aerodynamic & Mass Telemetry:**
   - **Center of Mass (CG) Toggle:** 3D gimbal sphere indicating calculated Center of Mass $\mathbf{r}_{\text{CG}}$, derived from paper layer stacking.
   - **Aerodynamic Center (Neutral Point) Indicator:** Visual marker showing center of lift/pressure $\mathbf{r}_{\text{NP}}$.
   - **Static Stability Margin Indicator:** Longitudinal stability badge ($\Delta x = x_{\text{NP}} - x_{\text{CG}}$) classifying trim as Stable, Neutral, or Unstable (tail-heavy / stall-prone).
4. **3D Flight Simulation Environment:**
   - **Setting:** Indoor Gymnasium / Basketball Arena ($40\,\text{m} \times 25\,\text{m} \times 12\,\text{m}$) with zero ambient wind for deterministic aerodynamic evaluation.
   - **Throw Mechanic:** Slingshot launch control (velocity $2\text{--}15\,\text{m/s}$, pitch $-20^\circ \to +30^\circ$, bank $\pm 30^\circ$, yaw $\pm 45^\circ$).
   - **6-DOF Discrete-Facet Aerodynamics:** Blade Element Theory applied to folded planar facets; emergent behaviors include dihedral roll stability, elevon pitch authority, phugoid stall cycles, and ground effect.
   - **Camera Modes:** Smooth Chase Cam, Cockpit First-Person Cam, Ground Spotter Cam, and Free Orbit Cam.
   - **Telemetry HUD:** Airspeed, altitude, glide ratio ($L/D$), distance flown, flight time, and 3D colored flight trajectory ribbon.

---

## 2. Technology Stack & Dependencies

- **Runtime / Framework:** React 19, TypeScript (strict mode)
- **Bundler:** Vite
- **3D Graphics Engine:** Three.js (`three`, `@types/three`)
- **Icons:** `lucide-react`
- **UI Styling:** Clean CSS variables, Flexbox/Grid, backdrop filters (glassmorphism), responsive layout (zero build friction)
- **Math & Physics:** Custom vector/quaternion math engine + 6-DOF Semi-Implicit Euler / RK4 integrator

---

## 3. System Architecture & Component Diagram

```mermaid
flowchart TD
    subgraph UI ["User Interface Layer (React)"]
        Header["Header & Mode Switch (Studio / Flight)"]
        Sidebar["Editor Sidebar\n• Paper Spec & Presets\n• Parametric Sliders\n• Crease Step Editor"]
        HUD["Flight Telemetry HUD\n• Speed, Alt, L/D, Distance\n• Replay & Launch Controls"]
        ViewToggles["Viewport Overlays\n• Center of Mass (CG) Toggle\n• Neutral Point Marker\n• Crease Overlay"]
    end

    subgraph StateManagement ["State Management"]
        Store["AirplaneStore\n• paperSpec: PaperSpec\n• activePreset: string\n• foldSteps: FoldStep[]\n• flightState: FlightState\n• visualToggles: { showCG: boolean, ... }"]
    end

    subgraph GeometryEngine ["Folding & Mesh Engine"]
        PolySlicer["2D/3D Polygon Slicer\n• Sutherland-Hodgman Line Clipping\n• Hinge Axis Rotation Matrix"]
        MassInertia["Mass & CG Calculator\n• Layer Stacking Count\n• Center of Gravity $\\mathbf{r}_{CG}$\n• 3D Inertia Tensor $\\mathbf{I}_{CG}$"]
        MeshBuilder["Three.js BufferGeometry Builder\n• Vertex Normals & Face Areas\n• Crease Edge Lines"]
    end

    subgraph PhysicsEngine ["6-DOF Aerodynamic Physics Engine"]
        FacetAero["Discrete-Facet Aerodynamics\n• Local Airflow $\\mathbf{v}_{rel, i}$\n• Angle of Attack $\\alpha_i$\n• Lift, Drag, Moment per Facet"]
        Integrator["6-DOF Numerical Integrator\n• Linear Dynamics ($\\mathbf{F} = m\\mathbf{a}$)\n• Rotational Dynamics ($\\boldsymbol{\\tau} = \\mathbf{I}\\dot{\\boldsymbol{\\omega}} + \\boldsymbol{\\omega} \\times \\mathbf{I}\\boldsymbol{\\omega}$)"]
        GroundContact["Ground Collision & Skid Resolver"]
    end

    subgraph Viewport3D ["Three.js 3D Viewport"]
        Scene3D["Three.js Scene\n• Hardwood Gym Floor & Lighting\n• Double-Sided Paper Mesh\n• CG & Neutral Point Gizmos\n• Trajectory Ribbon\n• Smooth Camera Rig"]
    end

    UI --> Store
    Store --> GeometryEngine
    GeometryEngine --> PhysicsEngine
    GeometryEngine --> Viewport3D
    PhysicsEngine --> Viewport3D
    PhysicsEngine --> HUD
```

---

## 4. Mathematical & Physics Specifications

### 4.1 Paper Mass and Center of Gravity Model
Given paper dimensions $W \times H$ (in meters) and density $\text{GSM}$ ($\text{g/m}^2$), the surface mass density is:

$$\sigma = \frac{\text{GSM}}{1000} \quad \left[\frac{\text{kg}}{\text{m}^2}\right]$$

When folded, the plane consists of $M$ planar triangular or quadrilateral facets. Each facet $k$ has area $A_k$, centroid $\mathbf{c}_k = \frac{1}{3}\sum_{j=1}^3 \mathbf{v}_{k,j}$, and paper layer thickness count $N_k \ge 1$.

1. **Total Aircraft Mass:**
   $$m = \sum_{k=1}^M \sigma \cdot A_k \cdot N_k$$

2. **Center of Mass ($\mathbf{r}_{\text{CG}}$):**
   $$\mathbf{r}_{\text{CG}} = \frac{1}{m} \sum_{k=1}^M (\sigma \cdot A_k \cdot N_k) \mathbf{c}_k$$

3. **Inertia Tensor about CG ($\mathbf{I}_{\text{CG}}$):**
   $$\mathbf{I}_{\text{CG}} = \sum_{k=1}^M m_k \left[ \|\mathbf{c}_k - \mathbf{r}_{\text{CG}}\|^2 \mathbf{E} - (\mathbf{c}_k - \mathbf{r}_{\text{CG}}) \otimes (\mathbf{c}_k - \mathbf{r}_{\text{CG}}) + \mathbf{I}_{k,\text{local}} \right]$$

### 4.2 Center of Mass Visualizer Specification
When `showCG` is enabled:
- Render a 3D sphere ($r = 0.008\,\text{m}$) at $\mathbf{r}_{\text{CG}}$ with an aviation yellow-and-black quadrant pattern.
- Render a cyan diamond ($r = 0.006\,\text{m}$) at the Aerodynamic Center / Neutral Point $\mathbf{r}_{\text{NP}}$.
- Draw a connecting axis indicating the static margin:
  $$\Delta x = x_{\text{NP}} - x_{\text{CG}}$$
  - $\Delta x > 0$: **Statically Stable** (Glider returns to trim upon pitch disturbance).
  - $\Delta x < 0$: **Unstable** (Glider stalls, tumbles, or oscillates uncontrollably).

### 4.3 Discrete-Facet Aerodynamic Equations
For each facet $i$ with surface area $A_i$ and outward unit normal $\mathbf{n}_i$:

1. **Local Wind Vector:**
   $$\mathbf{v}_{rel, i} = \mathbf{v}_{\text{CG}} + \boldsymbol{\omega} \times (\mathbf{c}_i - \mathbf{r}_{\text{CG}}) - \mathbf{v}_{\text{ambient}}$$

2. **Effective Angle of Attack ($\alpha_i$):**
   $$\sin(\alpha_i) = \mathbf{n}_i \cdot \hat{\mathbf{v}}_{rel, i}$$

3. **Low-Reynolds Flat-Plate Coefficients ($Re \sim 10^4$):**
   - Normal force coefficient:
     $$C_N(\alpha_i) = 2 \sin(\alpha_i) \cos(\alpha_i) \cdot f_{\text{attached}}(\alpha_i) + 2 \text{sgn}(\alpha_i) \sin^2(\alpha_i) \cdot (1 - f_{\text{attached}}(\alpha_i))$$
     where $f_{\text{attached}}(\alpha) = \exp(-(\alpha / \alpha_{\text{stall}})^2)$, with $\alpha_{\text{stall}} \approx 14^\circ$.
   - Skin friction & profile drag coefficient:
     $$C_{D,0} \approx 0.02 + 0.05 \cdot \frac{N_i}{\text{layers}}$$
   - Total Lift Vector $\mathbf{L}_i$ and Drag Vector $\mathbf{D}_i$:
     $$q_i = \frac{1}{2} \rho \|\mathbf{v}_{rel, i}\|^2$$
     $$\mathbf{F}_{aero, i} = q_i A_i \left[ C_L(\alpha_i) \hat{\mathbf{L}}_i - C_D(\alpha_i) \hat{\mathbf{v}}_{rel, i} \right]$$

4. **Total Torque:**
   $$\boldsymbol{\tau}_{\text{aero}} = \sum_{i=1}^M (\mathbf{c}_i - \mathbf{r}_{\text{CG}}) \times \mathbf{F}_{aero, i} + \boldsymbol{\tau}_{\text{damping}}$$
   where $\boldsymbol{\tau}_{\text{damping}} = -k_{\text{damp}} \boldsymbol{\omega}$.

---

## 5. Data Models & TypeScript Interfaces

```typescript
// Paper specification
export interface PaperSpec {
  id: string;
  name: string;
  width: number;    // meters (e.g. 0.2159 for US Letter)
  height: number;   // meters (e.g. 0.2794 for US Letter)
  gsm: number;      // grams per square meter (e.g. 80)
  thickness: number;// meters (e.g. 0.0001)
  color: string;    // CSS color or hex
}

// 2D Normalized Crease Definition
export interface CreaseLine {
  id: string;
  x1: number; // 0 to 1 across paper width
  y1: number; // 0 to 1 along paper length
  x2: number;
  y2: number;
}

// Individual Fold Step
export interface FoldStep {
  id: string;
  name: string;
  crease: CreaseLine;
  angle: number;       // degrees [0, 180]
  isValley: boolean;   // true = valley, false = mountain
  movingSide: 'left' | 'right' | 'top' | 'bottom';
  layerMask?: number[];
}

// Aerodynamic Tuning Parameters
export interface TweakableParams {
  wingDihedral: number;    // degrees (-10 to +35)
  elevonDeflection: number;// degrees (-20 to +20)
  wingFoldPosition: number;// percentage (0.2 to 0.8)
  noseWeightTuck: number;  // percentage (0.05 to 0.35)
}

// Plane Preset Definition
export interface PlanePreset {
  id: string;
  name: string;
  description: string;
  category: 'dart' | 'glider' | 'aerobatic' | 'distance';
  defaultPaper: PaperSpec;
  foldSteps: FoldStep[];
  defaultParams: TweakableParams;
}

// 6-DOF Aircraft Dynamic State
export interface AircraftState {
  position: [number, number, number];    // x, y, z in meters
  velocity: [number, number, number];    // vx, vy, vz in m/s
  quaternion: [number, number, number, number]; // orientation
  angularVelocity: [number, number, number];    // rad/s (pitch, yaw, roll rates)
  mass: number;                          // kg
  centerOfMass: [number, number, number];// local offset from mesh origin
  neutralPoint: [number, number, number];// local aero center
  isAirborne: boolean;
  flightTime: number;                    // seconds
  distanceFlown: number;                 // meters
}
```

---

## 6. Directory Structure & File Manifest

```
paper-airplane-sim/
├── public/
│   └── favicon.svg
├── src/
│   ├── core/
│   │   ├── paper/
│   │   │   ├── paperTypes.ts          # Paper dimensions, GSM density, presets
│   │   │   └── massCalculator.ts      # CG, total mass, and 3D inertia tensor
│   │   ├── folding/
│   │   │   ├── foldTypes.ts           # Crease, fold step, and preset interfaces
│   │   │   ├── polygonSlicer.ts       # 2D polygon splitting along crease lines
│   │   │   ├── meshGenerator.ts       # Three.js double-sided BufferGeometry generator
│   │   │   └── presets/
│   │   │       ├── classicDart.ts     # Fast delta dart model
│   │   │       ├── basicGlider.ts     # High-lift gentle glider
│   │   │       ├── nakamuraLock.ts    # Origami nose-locking classic
│   │   │       ├── suzanne.ts         # World-record distance glider model
│   │   │       └── concordeJet.ts     # Swept supersonic jet model
│   │   └── physics/
│   │       ├── aerodynamics.ts        # Discrete-facet lift, drag, and moment engine
│   │       ├── flightDynamics.ts      # 6-DOF equations of motion & RK4 integrator
│   │       └── arenaCollision.ts      # Floor ground effect, landing & skid resolver
│   ├── components/
│   │   ├── canvas/
│   │   │   ├── FlightScene.tsx        # Three.js canvas & requestAnimationFrame loop
│   │   │   ├── AirplaneMesh.tsx       # 3D paper mesh renderer with crease lines
│   │   │   ├── CGGizmo.tsx            # Center of Mass (CG) & Neutral Point 3D marker
│   │   │   ├── IndoorArena.tsx        # Gymnasium floor, court lines, and rafters
│   │   │   ├── TrajectoryRibbon.tsx   # 3D path trail colored by airspeed
│   │   │   └── CameraRig.tsx          # Chase, Cockpit, Spotter, Orbit controller
│   │   └── ui/
│   │       ├── NavigationHeader.tsx   # Mode switch (Editor / Flight) & CG toggle
│   │       ├── EditorPanel.tsx        # Paper selector, preset picker, fold sliders
│   │       ├── CreaseEditor2D.tsx     # 2D paper canvas for custom crease drawing
│   │       ├── LaunchControls.tsx     # Slingshot throw pad and launch parameters
│   │       └── TelemetryHUD.tsx       # Live speed, altitude, L/D, distance HUD
│   ├── state/
│   │   └── useAirplaneStore.ts        # Central state store (Zustand or React Context)
│   ├── styles/
│   │   └── main.css                   # Glassmorphic aviation UI styling
│   ├── App.tsx                        # Root layout component
│   └── main.tsx                       # React application entry point
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## 7. Step-by-Step Implementation Roadmap

When executed by an agent in this project workspace:

### Step 1: Project Initialization & Build Setup
- Verify `package.json` with dependencies: `three`, `@types/three`, `lucide-react`, `canvas-confetti`.
- Configure `vite.config.ts` and `tsconfig.json`.

### Step 2: Paper & Mass Calculation Engine
- Implement `paperTypes.ts` with standard presets (US Letter, A4, Square, Cardstock).
- Implement `massCalculator.ts` to compute facet mass, accurate 3D Center of Mass $\mathbf{r}_{\text{CG}}$, and inertia tensor $\mathbf{I}_{\text{CG}}$.

### Step 3: Folding & Mesh Generation Engine
- Implement `polygonSlicer.ts` with Sutherland-Hodgman polygon clipping along crease lines.
- Implement `meshGenerator.ts` to convert folded facet trees into Three.js `BufferGeometry` with correct double-sided normals.
- Implement the 5 iconic presets (`classicDart`, `basicGlider`, `nakamuraLock`, `suzanne`, `concordeJet`) with tweakable parameters (dihedral, elevon deflection, wing fold ratio).

### Step 4: 6-DOF Aerodynamic Physics Engine
- Implement `aerodynamics.ts`: Discrete-facet Blade Element calculation (angle of attack, lift, drag, pitching/rolling moments).
- Implement `flightDynamics.ts`: Semi-Implicit Euler / RK4 numerical integrator updating 3D position, velocity, orientation quaternion, and angular velocity.
- Implement `arenaCollision.ts`: Ground effect cushion and floor landing/skid response.

### Step 5: 3D Visualization & Three.js Scene
- Implement `IndoorArena.tsx`: Hardwood gymnasium court ($40\,\text{m} \times 25\,\text{m}$), lighting, ceiling rafters, distance markers.
- Implement `AirplaneMesh.tsx` with paper texture, crease outlines, and shadow casting.
- Implement `CGGizmo.tsx`: Yellow/black quadrant sphere for Center of Mass $\mathbf{r}_{\text{CG}}$ with visibility controlled by the UI toggle.
- Implement `CameraRig.tsx`: Chase camera, cockpit camera, spectator spotter, and free orbit mode.

### Step 6: User Interface & Control Studio
- Implement `NavigationHeader.tsx`: Mode switcher (Studio / Flight), Center of Mass toggle button, reset controls.
- Implement `EditorPanel.tsx`: Paper dimension picker, preset selector, and parametric tuning sliders.
- Implement `CreaseEditor2D.tsx`: Interactive 2D paper canvas for drawing custom fold lines.
- Implement `LaunchControls.tsx`: Slingshot throw pad (velocity, pitch, roll, heading).
- Implement `TelemetryHUD.tsx`: Live airspeed, altitude, glide ratio ($L/D$), distance, and flight time.

---

## 8. Verification & Test Criteria

1. **Center of Mass Indicator Test:**
   - Toggle CG button in header.
   - Verify that the 3D yellow/black sphere appears at the aircraft's center of mass.
   - Verify that tuning the nose fold ratio shifts the CG forward in real time.
2. **Elevon Trim Aerodynamic Test:**
   - Launch plane with elevon trim at $-10^\circ$ (down): plane should dive into the floor.
   - Launch plane with elevon trim at $+5^\circ$ (up): plane should establish a stable, flat glide.
   - Launch plane with excessive elevon trim at $+25^\circ$: plane should pull up, stall, and exhibit phugoid oscillations.
3. **Dihedral Roll Stability Test:**
   - Set wing dihedral to $+15^\circ$, launch with a $15^\circ$ roll bank: plane should right itself back to level flight.
   - Set wing dihedral to $-10^\circ$ (anhedral): plane should spiral into a descending turn.
4. **Preset Load Test:**
   - Load each preset (Dart, Glider, Nakamura Lock, Suzanne, Jet) and confirm distinct visual geometry, mass properties, and flight characteristics.

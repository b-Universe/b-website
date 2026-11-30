# 3D Infrastructure & Transit Generator Architecture (`b.infrastructure.v1`)

Open `projects/infrastructure-generator.html` (or launch from `projects/b-remastered-3d-model-generation-tools.html`) to design network-aware procedural urban infrastructure for B Remastered. Source modules live as native ES Modules under `assets/js/projects/infrastructure-generator/`, while `scripts/build-infrastructure-generator.js` compiles the classic browser bundle at `assets/js/projects/infrastructure-generator.js`.

## Directory Layout

  - `config.js`: Schema constants (`INFRA_BLUEPRINT_SCHEMA_VERSION = 'b.infrastructure.v1'`, `INFRA_ASSEMBLY_SCHEMA_VERSION = 'b.infrastructure-assembly.v1'`, `INFRA_B_UNITS_PER_METER = 16.404199475065617`), all 13 infrastructure domains implemented, configurable gameplay defaults (`INFRA_DEFAULTS`), all 4 workspace modes (`component`, `network`, `assembly`, `district`), and coordinate conversion helpers.
  - `utils.js`: Pure math clamps, Mulberry32 PRNG (`infraRng32`, `infraForkRng`), FNV-1a hashing, 2D/3D vector helpers, 2D segment intersection (`infraSegIntersect2D`), and Sutherland-Hodgman polygon clipping (`infraClipPoly2D`).
- `core/` (**DOM-free and Three.js-free — safe in Node.js, servers, and future City Generator**):
  - `registry.js`: Plugin registry (`infraRegisterFamily`, `infraRegisterComponentType`, `infraRegisterProfile`, `infraRegisterPreset`, `infraRegisterValidator`, `infraRegisterModule`).
  - `clearances.js`: Configurable gameplay envelopes (`INFRA_CLEARANCE_ENVELOPES`) covering floor-supported road/rail/tram/monorail/cycle corridors, underground `tunnel_road`/`tunnel_rail` bores, `waterway_canal` shipping envelopes, aerial utility lines, and top-hung `suspended_monorail` envelopes.
  - `ports.js`: Semantic `InfraPort` definitions (`infraCreatePort`, `infraBuildEdgePorts`, `infraCheckPortCompatibility`) enforcing domain, elevation mode, vertical delta, rail gauge compatibility, and suspended drop envelope checks.
  - `seeded-generation.js`: Six independent RNG streams and lock-preserving preset/randomization helpers.
  - `network-graph.js`: Stable-ID graph model (`nodes` including `'switch'` turnout kind, `edges`), atomic Undo/Redo command engine, and non-connecting 3D crossing detector (`grade_separated`, `at_grade_rail_road`, `unconnected_overlap`).
  - `spline.js`: Straight, curved arc, and cubic Bezier paths with smooth Hermite grade transitions and twist-free **gravity-locked RMF frames** (`infraSampleSpline`).
  - `profiles.js`: Composable non-overlapping cross-section strip compiler supporting all 9 families (lanes, medians, curbs, sidewalks, shoulders, verges, barriers, `tram_embedded`, rail beds, elevated/suspended guideways, bridge decks, pedestrian walkways/plazas, tunnel bores, canal channels/towpaths, utility corridors, bikeways, BRT pads, parking stalls, loading docks).
  - `junction-solver.js`: Exact curb-return fillet solver for road intersections (`tramPassThroughs`), multi-domain connector bend splices, and `juncSolveRailSwitch` (3-way turnouts & 4-way diamond crossings).
  - `support-solver.js`: Grounded pier/abutment/pylon solver (`double_pier`, `single_pier`, `straddle_portal`, `a_frame_wuppertal`, `steel_lattice_portal`, `t_pylon`, `y_pylon`, `cantilever_l`), shifting footings clear of lower road corridors while deferring integrated superstructures to dedicated builders.
  - `surface-ownership.js`: Emits explicit `terrainOperations[]` (`replace_terrain`, `excavate_terrain`, `verge_transition`, `elevated_clearance`) and `vegetationZones[]` (`exclude`, `verge_grass`, `median_planter`, `sparse_ballast`, `overgrowth`, `seasonPolicy: 'inherit_world'`).
  - `diagnostics.js`: Domain/structural/clearance/ADA diagnostics plus static Three.js mesh & coplanar z-fighting overlap audit (`infraAuditThreeGeometry`).
  - `solver.js`: Single pure pipeline entry (`infraSolveNetwork`) feeding headless verification and 3D mesh builders.
  - `blueprints.js`: Canonical `b.infrastructure.v1` serialization (`infraGenerateBlueprint`), `b.infrastructure-assembly.v1` external socket export (`infraGenerateAssemblyBlueprint`), strict validation (`infraValidateBlueprint`), and hydration (`infraHydrateDocumentFromBlueprint`).
- `families/`: All **9 implemented infrastructure families (53 curated presets)**:
  - `roads.js` (8 presets), `railways.js` (10 presets), `elevated-transit.js` (8 presets), `bridges.js` (6 presets), `pedestrian.js` (5 presets), `tunnels.js` (4 presets), `waterways.js` (4 presets), `utilities.js` (4 presets), `facilities.js` (4 presets), united by `register-all.js`.
- `presets/reference-scenes.js`: **11 curated editable reference scenes** (`A`–`H` plus single/curved/T component scenes).
- `materials/`: `palettes.js` & `materials.js` (`SoftwareCanvas`-safe procedural textures including water canal specular transparency, ashlar stone masonry, plaza tiles, tunnel concrete, metallic cables, colored pipes, green bikeway striping, and parking stalls).
- `geometry/`: `batcher.js`, `primitives.js`, `sweeper.js`, `rail-mesh.js`, `suspended-mesh.js`, `bridge-mesh.js`, `pedestrian-mesh.js`, `tunnel-mesh.js`, `waterway-mesh.js`, `utility-mesh.js`, `facility-mesh.js`, `junction-mesh.js`, `support-mesh.js`, and `assembler.js`.
- `studio/`: `workspace-modes.js` (`Component`, `Network`, `Assembly`, `District`), `network-editor.js` (10 corridor creation modes), `controls-ui.js` (all-9-family filter pills, 53 presets, contextual inspectors), `preview.js` (`Clearances`, terrain cut masks, station/district framing), and `export.js` (`b.infrastructure.v1`, `b.infrastructure-assembly.v1`, `.glb`, `localStorage` vault).
- `index.js`: Studio bootstrap, Three.js r128 loader, and `window.BInfrastructureGenerator` public API.

## Surface Ownership & Zero Z-Fighting Rules

1. Cross-section profiles compile strictly adjacent, non-overlapping horizontal spans (`verge | sidewalk | curb | shoulder | lanes... | median`).
2. Longitudinal road markings are baked into UV-mapped lane textures rather than floating coplanar quads.
3. Intersections trim incoming edges back by `coreTrim + crosswalkDepth`, render one flush crosswalk apron per leg, and triangulate one trimmed core polygon with continuous curved curb returns.
4. `infraAuditThreeGeometry()` checks every horizontal top-surface triangle pair in a 2 m spatial grid and flags any coplanar overlap > `0.01 m²`.

## Build and Verification

```bash
# Bundle ES modules into assets/js/projects/infrastructure-generator.js
node scripts/build-infrastructure-generator.js

# Run headless Node verification suite (registry, determinism, ports, graph/undo,
# z-fighting audit, unsupported junction fallback, roundtrip JSON, and .GLB export)
node scripts/verify-infrastructure-generator.mjs
```

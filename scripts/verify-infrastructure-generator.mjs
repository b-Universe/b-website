import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SoftwareCanvas } from './lib/software-canvas.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

// Setup headless Three.js r128 + SoftwareCanvas environment
function setupHeadlessThree() {
  globalThis.HTMLCanvasElement = SoftwareCanvas;
  if (typeof globalThis.ImageData === 'undefined') {
    globalThis.ImageData = class ImageData {
      constructor(data, width, height) {
        this.data = data;
        this.width = width;
        this.height = height;
      }
    };
  }
  globalThis.window = globalThis;
  globalThis.self = globalThis;
  globalThis.document = {
    createElement(tag) {
      if (tag === 'canvas') return new SoftwareCanvas(256, 256);
      return {};
    }
  };
  if (typeof globalThis.FileReader === 'undefined') {
    globalThis.FileReader = class FileReader {
      readAsArrayBuffer(blob) {
        blob.arrayBuffer().then((buf) => {
          this.result = buf;
          if (typeof this.onload === 'function') this.onload({ target: this });
          if (typeof this.onloadend === 'function') this.onloadend({ target: this });
        });
      }
      readAsText(blob) {
        blob.text().then((txt) => {
          this.result = txt;
          if (typeof this.onload === 'function') this.onload({ target: this });
          if (typeof this.onloadend === 'function') this.onloadend({ target: this });
        });
      }
    };
  }

  const threePath = path.join(ROOT, 'scripts', 'vendor', 'three.min.js');
  const exporterPath = path.join(ROOT, 'scripts', 'vendor', 'GLTFExporter.js');
  const threeCode = fs.readFileSync(threePath, 'utf8');
  const exporterCode = fs.readFileSync(exporterPath, 'utf8');

  const mod = { exports: {} };
  new Function('exports', 'module', threeCode)(mod.exports, mod);
  globalThis.THREE = globalThis.THREE || mod.exports;
  new Function('THREE', exporterCode)(globalThis.THREE);
}

setupHeadlessThree();

const {
  INFRA_ASSEMBLY_SCHEMA_VERSION,
  INFRA_B_UNITS_PER_METER,
  INFRA_BLUEPRINT_SCHEMA_VERSION,
  infraBoundsToBGameUnits,
  infraVecToBGameUnits
} = await import('../assets/js/projects/infrastructure-generator/config.js');
const { infraHashString } = await import('../assets/js/projects/infrastructure-generator/utils.js');
const {
  infraGetFamily,
  infraGetPreset,
  infraListFamilies,
  infraListPresets,
  infraRegisterFamily,
  infraResetRegistry
} = await import('../assets/js/projects/infrastructure-generator/core/registry.js');
const { infraEnsureRegistry } = await import('../assets/js/projects/infrastructure-generator/families/register-all.js');
const { infraComputeEdgeVerticalEnvelope } = await import('../assets/js/projects/infrastructure-generator/core/clearances.js');
const { infraCheckPortCompatibility, infraCreatePort } = await import('../assets/js/projects/infrastructure-generator/core/ports.js');
const { infraApplyPresetWithLocks, infraRandomizeParams } = await import('../assets/js/projects/infrastructure-generator/core/seeded-generation.js');
const {
  infraCreateNetworkDocument,
  infraExecuteCommand,
  infraFindNode,
  infraRedo,
  infraUndo
} = await import('../assets/js/projects/infrastructure-generator/core/network-graph.js');
const { infraSolveNetwork } = await import('../assets/js/projects/infrastructure-generator/core/solver.js');
const {
  infraGenerateAssemblyBlueprint,
  infraGenerateBlueprint,
  infraHydrateDocumentFromBlueprint,
  infraValidateBlueprint
} = await import('../assets/js/projects/infrastructure-generator/core/blueprints.js');
const { INFRA_REFERENCE_SCENES, infraGetReferenceScene } = await import('../assets/js/projects/infrastructure-generator/presets/reference-scenes.js');
const { infraBuildScene } = await import('../assets/js/projects/infrastructure-generator/geometry/assembler.js');
const { expBuildExportRoot } = await import('../assets/js/projects/infrastructure-generator/studio/export.js');
const { wsSwitchMode } = await import('../assets/js/projects/infrastructure-generator/studio/workspace-modes.js');
const { matClearCache } = await import('../assets/js/projects/infrastructure-generator/materials/materials.js');

function computeGroupVertexChecksum(root) {
  let parts = [];
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry) return;
    if (obj.userData?.layer === 'LayerE_DebugAndContext') return;
    const pos = obj.geometry.attributes?.position;
    if (!pos) return;
    const arr = pos.array;
    let sum = 0;
    for (let i = 0; i < arr.length; i++) {
      sum += Math.round(arr[i] * 1000);
    }
    parts.push(`${obj.name}:${pos.count}:${sum}`);
  });
  return infraHashString(parts.sort().join('|'));
}

async function runTests() {
  let passed = 0;
  const test = async (name, fn) => {
    await fn();
    passed += 1;
    console.log(`PASS [${passed}] ${name}`);
  };

  await test('1. Build & IIFE Bundle Integrity', async () => {
    execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'build-infrastructure-generator.js')], { stdio: 'pipe' });
    const bundlePath = path.join(ROOT, 'assets', 'js', 'projects', 'infrastructure-generator.js');
    const code = fs.readFileSync(bundlePath, 'utf8');
    assert.ok(code.length > 50000, 'Bundle should be non-trivial');
    new Function(code);
  });

  await test('2. Registry Stability & Extensibility Without Core Edits', async () => {
    infraResetRegistry();
    infraEnsureRegistry();
    const families = infraListFamilies();
    const roadFam = infraGetFamily('roads');
    assert.ok(roadFam && roadFam.implemented === true, 'roads family must be implemented');
    assert.ok(families.length >= 9, 'roads plus planned roadmap families should be registered');
    assert.equal(infraListPresets('roads').length, 8, '8 road presets expected');

    // Register a mock future suspended monorail family dynamically
    infraRegisterFamily({
      id: 'test_suspended_monorail',
      domain: 'suspended_rail',
      label: 'Test Suspended Monorail',
      implemented: false,
      plannedMilestone: 'Milestone D'
    });
    assert.ok(infraGetFamily('test_suspended_monorail'), 'Dynamic family registration should succeed');
    infraResetRegistry();
    infraEnsureRegistry();
  });

  await test('3. Deterministic Generation & Lock Preservation', async () => {
    const docA = infraGetReferenceScene('ref_urban_road_network');
    const docB = infraGetReferenceScene('ref_urban_road_network');
    const rootA = infraBuildScene(docA, { auditGeometry: true });
    const rootB = infraBuildScene(docB, { auditGeometry: true });

    assert.equal(rootA.userData.blueprint.templateRevision, rootB.userData.blueprint.templateRevision);
    assert.equal(computeGroupVertexChecksum(rootA), computeGroupVertexChecksum(rootB));

    const fam = infraGetFamily('roads');
    const locks = new Set(['laneCount', 'surfaceMaterial']);
    const startParams = { ...fam.defaults, laneCount: 4, surfaceMaterial: 'cobblestone' };
    const randomized = infraRandomizeParams(fam.schema, startParams, 9999, locks);
    assert.equal(randomized.laneCount, 4, 'Locked laneCount must survive randomization');
    assert.equal(randomized.surfaceMaterial, 'cobblestone', 'Locked surfaceMaterial must survive randomization');

    const presetMerged = infraApplyPresetWithLocks(startParams, infraGetPreset('narrow_alley').params, locks);
    assert.equal(presetMerged.laneCount, 4, 'Locked laneCount must survive preset transition');
    assert.equal(presetMerged.surfaceMaterial, 'cobblestone', 'Locked surfaceMaterial must survive preset transition');
  });

  await test('4. Semantic Ports, Compatibility Rules & Suspended Transit Readiness', async () => {
    const roadA = infraCreatePort({
      ownerId: 'e_1',
      domain: 'road',
      elevationMode: 'grade',
      pose: { position: [0, 0, 0], tangent: [1, 0, 0], elevationMeters: 0 },
      widthMeters: 10.8
    });
    const roadB = infraCreatePort({
      ownerId: 'e_2',
      domain: 'road',
      elevationMode: 'grade',
      pose: { position: [0, 0, 0], tangent: [-1, 0, 0], elevationMeters: 0 },
      widthMeters: 10.8
    });
    const railPort = infraCreatePort({
      ownerId: 'r_1',
      domain: 'rail',
      elevationMode: 'grade',
      pose: { position: [0, 0, 0], tangent: [-1, 0, 0], elevationMeters: 0 },
      channels: [{ channelId: 't0', kind: 'rail_track', offsetFromCenterMeters: 0, widthMeters: 3.4, direction: 'bidirectional', gaugeMeters: 1.435 }]
    });
    const elevPort = infraCreatePort({
      ownerId: 'e_3',
      domain: 'road',
      elevationMode: 'elevated',
      pose: { position: [0, 5.6, 0], tangent: [-1, 0, 0], elevationMeters: 5.6 },
      widthMeters: 7.6
    });

    assert.equal(infraCheckPortCompatibility(roadA, roadB, { requireDirectSpliceAlignment: true }).compatible, true);
    assert.equal(infraCheckPortCompatibility(roadA, railPort).compatible, false, 'Road and rail must not connect');
    assert.equal(infraCheckPortCompatibility(roadA, elevPort).compatible, false, 'Grade and elevated must not directly splice');

    // Verify top-hung suspended monorail vertical envelope math
    const suspEnv = infraComputeEdgeVerticalEnvelope(8.6, { clearanceEnvelopeId: 'suspended_monorail' }, 'suspended', 'suspended_monorail');
    assert.equal(suspEnv.mountMode, 'top_hung');
    assert.equal(suspEnv.clearanceBottomY, 5.0, '8.6m guideway minus 3.6m pod drop = 5.0m bottom clearance (> 4.5m road clearance)');
  });

  await test('5. Graph Mutations, Stable IDs & Undo/Redo Invariance', async () => {
    const doc = infraGetReferenceScene('ref_single_straight_road');
    const initRev = infraGenerateBlueprint(doc, infraSolveNetwork(doc)).templateRevision;

    const addRes = infraExecuteCommand(doc, {
      type: 'CONNECT_NODES',
      startNodeId: 'n_2',
      endPosition: [30, 0, 12],
      elevationMode: 'grade'
    });
    assert.equal(addRes.ok, true);
    assert.equal(doc.edges.length, 2);
    const addedEdgeId = addRes.createdEdgeId;

    const splitRes = infraExecuteCommand(doc, { type: 'SPLIT_EDGE', edgeId: addedEdgeId, t: 0.5 });
    assert.equal(splitRes.ok, true);
    assert.equal(doc.edges.length, 3);
    assert.ok(infraFindNode(doc, 'n_1'), 'Existing node ID n_1 remains stable');

    assert.equal(infraUndo(doc).ok, true);
    assert.equal(doc.edges.length, 2);
    assert.equal(infraUndo(doc).ok, true);
    assert.equal(doc.edges.length, 1);

    const afterUndoRev = infraGenerateBlueprint(doc, infraSolveNetwork(doc)).templateRevision;
    assert.equal(afterUndoRev, initRev, 'Undo must restore exact initial blueprint revision');

    assert.equal(infraRedo(doc).ok, true);
    assert.equal(doc.edges.length, 2);
  });

  await test('6. Reference Scenes & Elevated Non-Connecting Crossing', async () => {
    const doc = infraGetReferenceScene('ref_urban_road_network');
    const root = infraBuildScene(doc, { auditGeometry: true });
    const solved = root.userData.solved;

    assert.equal(doc.nodes.length, 9);
    assert.equal(doc.edges.length, 7);
    assert.equal(solved.junctions.length, 1, 'Expected 4-way intersection at n_1');
    assert.equal(solved.junctions[0].junctionType, 'four_way');
    assert.equal(solved.junctions[0].geometryStatus, 'valid');
    assert.equal(solved.crossings.length, 1, 'Expected 1 non-connecting overpass crossing');
    assert.equal(solved.crossings[0].crossingKind, 'grade_separated');
    assert.equal(solved.crossings[0].valid, true);
    assert.ok(solved.crossings[0].verticalClearanceMeters >= 4.5, 'Overpass must clear 4.5m urban transit height');

    // Verify overpass nodes n_8/n_9 are completely disconnected from ground nodes n_1..n_7
    const overpassConnectedIds = new Set(
      doc.edges.filter((e) => e.id === 'e_7').flatMap((e) => [e.startNodeId, e.endNodeId])
    );
    assert.deepEqual([...overpassConnectedIds].sort(), ['n_8', 'n_9']);
    assert.ok(solved.supports.length >= 2, 'Overpass should generate grounded support piers');
    assert.ok(solved.supports.every((s) => s.clearOfCrossings && s.grounded));
  });

  await test('7. Geometry Validity & Zero Coplanar Z-Fighting Across All Presets & Scenes', async () => {
    for (const sceneId of Object.keys(INFRA_REFERENCE_SCENES)) {
      const doc = infraGetReferenceScene(sceneId);
      const root = infraBuildScene(doc, { auditGeometry: true });
      const audit = root.userData.geoAudit;
      assert.equal(audit.nanCount, 0, `${sceneId} has NaN vertices`);
      assert.equal(audit.degenerateCount, 0, `${sceneId} has degenerate triangles`);
      assert.equal(audit.invertedHorizontalCount, 0, `${sceneId} has inverted horizontal normals`);
      assert.equal(audit.coplanarOverlapCount, 0, `${sceneId} has coplanar z-fighting overlaps: ${JSON.stringify(audit.coplanarSamples)}`);
    }

    for (const preset of infraListPresets('roads')) {
      const doc = infraCreateNetworkDocument({
        id: `test_${preset.id}`,
        eraStyle: preset.eraStyle,
        nodes: [
          { id: 'n_1', domain: 'road', position: [-18, preset.elevationMode === 'elevated' ? 5.6 : 0, 0], elevationMode: preset.elevationMode },
          { id: 'n_2', domain: 'road', position: [18, preset.elevationMode === 'elevated' ? 5.6 : 0, 0], elevationMode: preset.elevationMode }
        ],
        edges: [
          {
            id: 'e_1',
            domain: 'road',
            familyId: 'roads',
            presetId: preset.id,
            startNodeId: 'n_1',
            endNodeId: 'n_2',
            elevationMode: preset.elevationMode,
            curveType: 'arc',
            curveBulge: 4.0,
            params: preset.params
          }
        ]
      });
      const root = infraBuildScene(doc, { auditGeometry: true });
      assert.equal(root.userData.geoAudit.valid, true, `Preset ${preset.id} failed geometry audit`);
    }
  });

  await test('8. Unsupported Intersection Honesty (5-Way / Acute Falls Back Without Overlapping Slabs)', async () => {
    const doc = infraCreateNetworkDocument({
      id: 'test_5way',
      nodes: [
        { id: 'n_1', domain: 'road', position: [0, 0, 0], elevationMode: 'grade' },
        { id: 'n_2', domain: 'road', position: [20, 0, 0], elevationMode: 'grade' },
        { id: 'n_3', domain: 'road', position: [0, 0, 20], elevationMode: 'grade' },
        { id: 'n_4', domain: 'road', position: [-20, 0, 0], elevationMode: 'grade' },
        { id: 'n_5', domain: 'road', position: [0, 0, -20], elevationMode: 'grade' },
        { id: 'n_6', domain: 'road', position: [16, 0, 16], elevationMode: 'grade' }
      ],
      edges: [
        { id: 'e_1', domain: 'road', startNodeId: 'n_1', endNodeId: 'n_2' },
        { id: 'e_2', domain: 'road', startNodeId: 'n_1', endNodeId: 'n_3' },
        { id: 'e_3', domain: 'road', startNodeId: 'n_1', endNodeId: 'n_4' },
        { id: 'e_4', domain: 'road', startNodeId: 'n_1', endNodeId: 'n_5' },
        { id: 'e_5', domain: 'road', startNodeId: 'n_1', endNodeId: 'n_6' }
      ]
    });
    const root = infraBuildScene(doc, { auditGeometry: true });
    const junc = root.userData.solved.junctions[0];
    assert.equal(junc.geometryStatus, 'unsupported_reported');
    assert.ok(junc.statusReason.length > 0);
    assert.equal(root.userData.geoAudit.coplanarOverlapCount, 0, 'Pulled-back unsupported junction must still have 0 overlapping slabs');
    assert.ok(root.userData.diagnostics.issues.some((i) => i.targetId === 'n_1' && i.severity === 'warning'));
  });

  await test('9. Serialization Roundtrip & Strict Blueprint Validation', async () => {
    const doc = infraGetReferenceScene('ref_urban_road_network');
    const root1 = infraBuildScene(doc, { auditGeometry: true });
    const jsonText = JSON.stringify(root1.userData.blueprint);
    const parsed = JSON.parse(jsonText);

    const validation = infraValidateBlueprint(parsed);
    assert.equal(validation.valid, true, `Validation errors: ${validation.errors.join(', ')}`);
    assert.equal(parsed.schemaVersion, INFRA_BLUEPRINT_SCHEMA_VERSION);

    const hydrated = infraHydrateDocumentFromBlueprint(parsed);
    const root2 = infraBuildScene(hydrated, { auditGeometry: true });
    assert.equal(root2.userData.blueprint.templateRevision, root1.userData.blueprint.templateRevision);
    assert.equal(root2.userData.solved.crossings.length, root1.userData.solved.crossings.length);
    assert.deepEqual(
      hydrated.nodes.map((n) => n.id),
      doc.nodes.map((n) => n.id),
      'Node IDs must survive save/reload'
    );

    const bad = infraValidateBlueprint({ schemaVersion: 'wrong.v9', networks: [] });
    assert.equal(bad.valid, false, 'Wrong schemaVersion must be rejected');
  });

  await test('10. Coordinate Conversion & Binary .GLB Export (Y-Up & Z-Up B-Units)', async () => {
    const ptB = infraVecToBGameUnits(1, 2, -3);
    assert.equal(ptB.x, Number((1 * INFRA_B_UNITS_PER_METER).toFixed(3)));
    assert.equal(ptB.y, Number((3 * INFRA_B_UNITS_PER_METER).toFixed(3)));
    assert.equal(ptB.z, Number((2 * INFRA_B_UNITS_PER_METER).toFixed(3)));

    const bnd = infraBoundsToBGameUnits({ x: -10, y: 0, z: -5 }, { x: 10, y: 4, z: 5 });
    assert.equal(bnd.size.x, Number((20 * INFRA_B_UNITS_PER_METER).toFixed(3)));
    assert.equal(bnd.size.y, Number((10 * INFRA_B_UNITS_PER_METER).toFixed(3)));
    assert.equal(bnd.size.z, Number((4 * INFRA_B_UNITS_PER_METER).toFixed(3)));

    const doc = infraGetReferenceScene('ref_urban_road_network');
    const sceneRoot = infraBuildScene(doc, { auditGeometry: true });
    const exporter = new THREE.GLTFExporter();

    for (const opts of [
      { exportUnits: 'meters', exportAxis: 'y_up' },
      { exportUnits: 'b_units', exportAxis: 'z_up' }
    ]) {
      const exportRoot = expBuildExportRoot(sceneRoot, opts);
      const glbBuffer = await new Promise((resolve, reject) => {
        exporter.parse(
          exportRoot,
          (res) => resolve(res),
          { binary: true, onlyVisible: true }
        );
      });
      assert.ok(glbBuffer instanceof ArrayBuffer, 'GLB export must return ArrayBuffer');
      assert.ok(glbBuffer.byteLength > 2000, 'GLB byteLength should contain real meshes');
      const magic = new DataView(glbBuffer).getUint32(0, true);
      assert.equal(magic, 0x46546c67, 'GLB must begin with glTF binary magic 0x46546C67');
    }
  });

  await test('11. Full Suite Registry: 53 Curated Presets, All 9 Implemented Families & 11 Reference Scenes', async () => {
    infraEnsureRegistry();
    const fams = infraListFamilies();
    const implemented = fams.filter((f) => f.implemented).map((f) => f.id).sort();
    const planned = fams.filter((f) => !f.implemented).map((f) => f.id);
    assert.deepEqual(implemented, [
      'bridges',
      'elevated_transit',
      'facilities',
      'pedestrian',
      'railways',
      'roads',
      'tunnels',
      'utilities',
      'waterways'
    ]);
    assert.equal(planned.length, 0, 'All 9 roadmap families should now be implemented');

    assert.equal(infraListPresets('roads').length, 8);
    assert.equal(infraListPresets('railways').length, 10);
    assert.equal(infraListPresets('elevated_transit').length, 11);
    assert.equal(infraListPresets('bridges').length, 6);
    assert.equal(infraListPresets('pedestrian').length, 5);
    assert.equal(infraListPresets('tunnels').length, 4);
    assert.equal(infraListPresets('waterways').length, 4);
    assert.equal(infraListPresets('utilities').length, 4);
    assert.equal(infraListPresets('facilities').length, 4);
    assert.equal(infraListPresets().length, 56);
    assert.equal(Object.keys(INFRA_REFERENCE_SCENES).length, 11);
  });

  await test('12. Ref Scene B: Shared Street-Running Tram Boulevard, 4-Way Cross Rails & Zero Z-Fighting', async () => {
    const doc = infraGetReferenceScene('ref_urban_tram_boulevard');
    const root = infraBuildScene(doc, { auditGeometry: true });
    const solved = root.userData.solved;

    assert.equal(root.userData.diagnostics.errorCount, 0, 'Scene B should have 0 diagnostic errors');
    assert.equal(root.userData.geoAudit.valid, true, 'Scene B geometry must pass audit');
    assert.equal(root.userData.geoAudit.coplanarOverlapCount, 0, 'Scene B must have 0 coplanar z-fighting');

    const p1 = solved.profilesByEdgeId.get('e_1');
    assert.equal(p1.hasEmbeddedTram, true, 'Tram boulevard edge must advertise hasEmbeddedTram');
    assert.equal(p1.tramTrackOffsets.length, 2, 'Center double tram must expose 2 track offsets');

    const j1 = solved.junctions.find((j) => j.nodeId === 'n_1');
    assert.ok(j1 && j1.tramPassThroughs?.length >= 1, '4-way intersection must bridge continuous embedded tram rails');
    assert.ok((solved.platforms?.length || 0) >= 1, 'Tram boulevard should include boarding island/shelter metadata');
  });

  await test('13. Ref Scene C: Rail Switch Branch State, Level Crossing & Buffer Stops', async () => {
    const doc = infraGetReferenceScene('ref_freight_railway_corridor');
    const rootNormal = infraBuildScene(doc, { auditGeometry: true });
    const solvedNormal = rootNormal.userData.solved;

    assert.equal(rootNormal.userData.diagnostics.errorCount, 0, 'Scene C should have 0 errors');
    assert.equal(rootNormal.userData.geoAudit.valid, true, 'Scene C geometry audit failed');
    assert.equal(rootNormal.userData.geoAudit.coplanarOverlapCount, 0, 'Scene C must have 0 coplanar z-fighting');

    const sw = solvedNormal.junctions.find((j) => j.nodeId === 'n_sw');
    assert.ok(sw?.switchMetadata, 'n_sw must solve as a rail switch');
    assert.equal(sw.switchMetadata.activeState, 'normal');

    const levelCross = solvedNormal.crossings.find((c) => c.crossingKind === 'at_grade_rail_road');
    assert.ok(levelCross && levelCross.valid, 'Grade road-rail crossing must be classified valid at_grade_rail_road');

    const dynKinds = new Set((rootNormal.userData.blueprint.gameplayMetadata.dynamicElements || []).map((d) => d.kind));
    assert.ok(dynKinds.has('rail_switch'), 'Blueprint dynamicElements must include rail_switch');
    assert.ok(dynKinds.has('railroad_crossing_gate'), 'Blueprint dynamicElements must include railroad_crossing_gate');

    const checksumNormal = computeGroupVertexChecksum(rootNormal);
    infraExecuteCommand(doc, { type: 'UPDATE_NODE', nodeId: 'n_sw', params: { switchState: 'reverse' } });
    const rootReverse = infraBuildScene(doc, { auditGeometry: true });
    const swRev = rootReverse.userData.solved.junctions.find((j) => j.nodeId === 'n_sw');
    assert.equal(swRev.switchMetadata.activeState, 'reverse');
    assert.equal(rootReverse.userData.geoAudit.coplanarOverlapCount, 0);
    assert.notEqual(computeGroupVertexChecksum(rootReverse), checksumNormal, 'Switch toggle must deterministically change blade geometry');
  });

  await test('14. Ref Scene D: Wuppertal Suspended Monorail, Ground Clearances & B-Compliant Stairs', async () => {
    const doc = infraGetReferenceScene('ref_suspended_monorail');
    const root = infraBuildScene(doc, { auditGeometry: true });
    const solved = root.userData.solved;

    assert.equal(root.userData.diagnostics.errorCount, 0, 'Scene D should have 0 errors');
    assert.equal(root.userData.geoAudit.valid, true, 'Scene D geometry audit failed');
    assert.equal(root.userData.geoAudit.coplanarOverlapCount, 0, 'Scene D must have 0 coplanar z-fighting');

    const crossing = solved.crossings.find((c) => c.crossingKind === 'grade_separated');
    assert.ok(crossing, 'Suspended monorail must cross over lower urban street without connecting');
    assert.equal(crossing.valid, true);
    assert.ok(crossing.verticalClearanceMeters >= 4.5, `Suspended clearance ${crossing.verticalClearanceMeters}m must be >= 4.5m`);

    const aFrames = (solved.supports || []).filter((s) => s.isSuspendedSupport);
    assert.ok(aFrames.length >= 2, 'Suspended guideway must generate grounded A-frame supports');
    assert.ok(aFrames.every((s) => s.clearOfCrossings && s.grounded), 'All suspended supports must clear lower lanes');

    assert.ok((solved.platforms?.length || 0) >= 2, 'Station corridor must generate left & right suspended platforms');
    assert.ok((solved.stairs?.length || 0) >= 1, 'Station corridor must generate switchback street staircase');
    for (const st of solved.stairs) {
      assert.ok(st.stepRiseMeters <= 0.2438, `Step rise ${st.stepRiseMeters}m exceeds B limit 0.2438m`);
      assert.ok(st.headroomMeters >= 2.15, `Stair headroom ${st.headroomMeters}m below 2.15m`);
    }
  });

  await test('15. Railway and elevated transit presets build clean curved geometry', async () => {
    infraEnsureRegistry();
    const newPresets = [...infraListPresets('railways'), ...infraListPresets('elevated_transit')];
    assert.equal(newPresets.length, 21);

    for (const preset of newPresets) {
      const y = preset.elevationMode === 'suspended' ? 9.4 : (preset.elevationMode === 'elevated' ? 5.6 : 0);
      const dom = preset.domain || 'rail';
      const doc = infraCreateNetworkDocument({
        id: `test_${preset.id}`,
        eraStyle: preset.eraStyle,
        nodes: [
          { id: 'n_1', domain: dom, position: [-24, y, 0], elevationMode: preset.elevationMode },
          { id: 'n_2', domain: dom, position: [24, y, 0], elevationMode: preset.elevationMode }
        ],
        edges: [
          {
            id: 'e_1',
            domain: dom,
            familyId: preset.familyId,
            presetId: preset.id,
            startNodeId: 'n_1',
            endNodeId: 'n_2',
            elevationMode: preset.elevationMode,
            curveType: 'arc',
            curveBulge: 4.5,
            params: preset.params
          }
        ]
      });
      const root = infraBuildScene(doc, { auditGeometry: true });
      assert.equal(root.userData.geoAudit.valid, true, `Preset ${preset.id} failed geometry audit`);
      assert.equal(root.userData.geoAudit.coplanarOverlapCount, 0, `Preset ${preset.id} has coplanar z-fighting`);
    }
  });

  await test('16. Negative Diagnostics: Gauge Mismatch & Low Suspended Clearance Violations Flagged', async () => {
    const stdRail = infraGetPreset('freight_single_track');
    const narrowRail = infraGetPreset('narrow_gauge_mining');
    const gaugeDoc = infraCreateNetworkDocument({
      id: 'test_gauge_mismatch',
      nodes: [
        { id: 'n_1', domain: 'rail', position: [-20, 0, 0], elevationMode: 'grade' },
        { id: 'n_2', domain: 'rail', position: [0, 0, 0], elevationMode: 'grade' },
        { id: 'n_3', domain: 'rail', position: [20, 0, 0], elevationMode: 'grade' }
      ],
      edges: [
        { id: 'e_1', domain: 'rail', familyId: 'railways', presetId: stdRail.id, startNodeId: 'n_1', endNodeId: 'n_2', params: stdRail.params },
        { id: 'e_2', domain: 'rail', familyId: 'railways', presetId: narrowRail.id, startNodeId: 'n_2', endNodeId: 'n_3', params: narrowRail.params }
      ]
    });
    const gaugeRoot = infraBuildScene(gaugeDoc, { auditGeometry: true });
    assert.ok(
      gaugeRoot.userData.diagnostics.issues.some((i) => i.severity === 'error' && /gauge mismatch/i.test(i.message)),
      'Direct splice between 1.435m and 1.000m rail gauges must flag an error diagnostic'
    );

    const suspPreset = infraGetPreset('wuppertal_steel_double');
    const lowSuspDoc = infraCreateNetworkDocument({
      id: 'test_low_suspended',
      nodes: [
        { id: 'n_1', domain: 'suspended_rail', position: [-20, 6.2, 0], elevationMode: 'suspended' },
        { id: 'n_2', domain: 'suspended_rail', position: [20, 6.2, 0], elevationMode: 'suspended' }
      ],
      edges: [
        { id: 'e_1', domain: 'suspended_rail', familyId: 'elevated_transit', presetId: suspPreset.id, startNodeId: 'n_1', endNodeId: 'n_2', elevationMode: 'suspended', params: suspPreset.params }
      ]
    });
    const lowRoot = infraBuildScene(lowSuspDoc, { auditGeometry: true });
    assert.ok(
      lowRoot.userData.diagnostics.issues.some((i) => i.severity === 'error' && /clear|headroom|envelope/i.test(i.message)),
      'Suspended monorail with cabin floor only 2.6m above ground must flag clearance error'
    );
  });

  await test('17. Multi-Domain b.infrastructure.v1 JSON Roundtrips (Scenes B, C & D)', async () => {
    for (const sceneId of ['ref_urban_tram_boulevard', 'ref_freight_railway_corridor', 'ref_suspended_monorail']) {
      const doc = infraGetReferenceScene(sceneId);
      const root1 = infraBuildScene(doc, { auditGeometry: true });
      const bp = JSON.parse(JSON.stringify(root1.userData.blueprint));
      const val = infraValidateBlueprint(bp);
      assert.equal(val.valid, true, `${sceneId} blueprint invalid: ${val.errors.join(', ')}`);

      const hydrated = infraHydrateDocumentFromBlueprint(bp);
      const root2 = infraBuildScene(hydrated, { auditGeometry: true });
      assert.equal(root2.userData.blueprint.templateRevision, bp.templateRevision, `${sceneId} revision mismatch after hydration`);
      assert.equal(root2.userData.geoAudit.valid, true);
    }
  });

  await test('18. Multi-Domain Binary .GLB Export (Meters/Y-Up & B-Units/Z-Up) + Telemetry', async () => {
    const exporter = new THREE.GLTFExporter();
    for (const sceneId of ['ref_urban_tram_boulevard', 'ref_freight_railway_corridor', 'ref_suspended_monorail']) {
      const doc = infraGetReferenceScene(sceneId);
      const t0 = performance.now();
      const sceneRoot = infraBuildScene(doc, { auditGeometry: true });
      const buildMs = Math.round(performance.now() - t0);

      for (const opts of [
        { exportUnits: 'meters', exportAxis: 'y_up' },
        { exportUnits: 'b_units', exportAxis: 'z_up' }
      ]) {
        const exportRoot = expBuildExportRoot(sceneRoot, opts);
        const glbBuffer = await new Promise((resolve) => {
          exporter.parse(exportRoot, (res) => resolve(res), { binary: true, onlyVisible: true });
        });
        assert.ok(glbBuffer instanceof ArrayBuffer);
        assert.ok(glbBuffer.byteLength > 4000, `${sceneId} GLB buffer too small`);
        const magic = new DataView(glbBuffer).getUint32(0, true);
        assert.equal(magic, 0x46546c67);
      }
      console.log(`   -> ${sceneId}: ${sceneRoot.userData.stats.triangleCount} tris, ${sceneRoot.userData.stats.meshCount} meshes, ${buildMs}ms build`);
    }
  });

  await test('19. All 27 Roadmap Presets Build Valid Curved Geometry (0 Z-Fight)', async () => {
    infraEnsureRegistry();
    const extraFams = ['bridges', 'pedestrian', 'tunnels', 'waterways', 'utilities', 'facilities'];
    const presets = extraFams.flatMap((fid) => infraListPresets(fid));
    assert.equal(presets.length, 27);

    for (const preset of presets) {
      const dom = preset.domain || 'road';
      const y0 =
        preset.elevationMode === 'suspended'
          ? 9.4
          : preset.elevationMode === 'elevated'
            ? (preset.familyId === 'bridges' ? 6.4 : 5.8)
            : preset.elevationMode === 'underground'
              ? -6.5
              : 0;
      const y1 = preset.id === 'grand_stairway' ? 4.2 : (preset.id === 'ada_accessible_ramp' ? 2.0 : y0);
      const doc = infraCreateNetworkDocument({
        id: `test_${preset.id}`,
        eraStyle: preset.eraStyle,
        nodes: [
          { id: 'n_1', domain: dom, position: [-24, y0, 0], elevationMode: preset.elevationMode },
          { id: 'n_2', domain: dom, position: [24, y1, 0], elevationMode: preset.elevationMode }
        ],
        edges: [
          {
            id: 'e_1',
            domain: dom,
            familyId: preset.familyId,
            presetId: preset.id,
            startNodeId: 'n_1',
            endNodeId: 'n_2',
            elevationMode: preset.elevationMode,
            curveType: 'arc',
            curveBulge: 4.0,
            params: preset.params
          }
        ]
      });
      const root = infraBuildScene(doc, { auditGeometry: true });
      assert.equal(root.userData.geoAudit.valid, true, `Preset ${preset.id} failed geometry audit`);
      assert.equal(root.userData.geoAudit.coplanarOverlapCount, 0, `Preset ${preset.id} has coplanar z-fighting`);
    }
  });

  await test('20. Ref Scene E: Cable-Stayed Bridge Over Excavated Canal & Bikeway', async () => {
    const doc = infraGetReferenceScene('ref_bridge_over_canal');
    const root = infraBuildScene(doc, { auditGeometry: true });
    const solved = root.userData.solved;

    assert.equal(root.userData.diagnostics.errorCount, 0, `Scene E errors: ${JSON.stringify(root.userData.diagnostics.issues)}`);
    assert.equal(root.userData.geoAudit.valid, true, 'Scene E geometry failed audit');
    assert.equal(root.userData.geoAudit.coplanarOverlapCount, 0);

    const canalCrossing = solved.crossings.find((c) => c.lowerEdgeId === 'e_canal' && c.crossingKind === 'grade_separated');
    assert.ok(canalCrossing && canalCrossing.valid, 'Bridge must cleanly cross excavated canal');
    assert.ok(canalCrossing.verticalClearanceMeters >= 4.0);
    assert.ok(solved.surfaceOwnership.terrainOperations.some((t) => t.op === 'excavate_terrain'), 'Canal must emit excavate_terrain op');
  });

  await test('21. Ref Scene F: Real-Volume Tunnels, HV Towers, Pipe Rack & Freight Dock', async () => {
    const doc = infraGetReferenceScene('ref_tunnel_and_utilities');
    const root = infraBuildScene(doc, { auditGeometry: true });
    const solved = root.userData.solved;

    assert.equal(root.userData.diagnostics.errorCount, 0, `Scene F errors: ${JSON.stringify(root.userData.diagnostics.issues)}`);
    assert.equal(root.userData.geoAudit.valid, true);
    assert.equal(root.userData.geoAudit.coplanarOverlapCount, 0);
    assert.ok(solved.surfaceOwnership.terrainOperations.some((t) => t.op === 'excavate_terrain' && t.ownerId === 'e_tun_road'));
    assert.ok(solved.crossings.every((c) => c.crossingKind === 'grade_separated' && c.valid));
  });

  await test('22. Ref Scene G: Skybridge Over Avenue, B-Compliant Stairs, BRT & Facilities', async () => {
    const doc = infraGetReferenceScene('ref_pedestrian_and_facilities');
    const root = infraBuildScene(doc, { auditGeometry: true });
    const solved = root.userData.solved;

    assert.equal(root.userData.diagnostics.errorCount, 0, `Scene G errors: ${JSON.stringify(root.userData.diagnostics.issues)}`);
    assert.equal(root.userData.geoAudit.valid, true);
    assert.equal(root.userData.geoAudit.coplanarOverlapCount, 0);
    assert.ok((solved.stairs?.length || 0) >= 1, 'Grand stairway must emit stairs metadata');
    assert.ok(solved.stairs.every((st) => st.stepRiseMeters <= 0.2438), 'Stair stepRiseMeters must stay <= 0.2438m');
    assert.ok((solved.platforms?.length || 0) >= 1, 'BRT bay must emit boarding platform metadata');
  });

  await test('23. Ref Scene H: Multi-Domain Urban District Showcase & JSON Roundtrip', async () => {
    const doc = infraGetReferenceScene('ref_urban_district_demo');
    const root1 = infraBuildScene(doc, { auditGeometry: true });
    assert.equal(root1.userData.diagnostics.errorCount, 0, `Scene H errors: ${JSON.stringify(root1.userData.diagnostics.issues)}`);
    assert.equal(root1.userData.geoAudit.valid, true);
    assert.equal(root1.userData.geoAudit.coplanarOverlapCount, 0);

    const bp = JSON.parse(JSON.stringify(root1.userData.blueprint));
    const val = infraValidateBlueprint(bp);
    assert.equal(val.valid, true);
    const hydrated = infraHydrateDocumentFromBlueprint(bp);
    const root2 = infraBuildScene(hydrated, { auditGeometry: true });
    assert.equal(root2.userData.blueprint.templateRevision, bp.templateRevision);
  });

  await test('24. Live Assembly & District Workspace Modes + External Assembly Snap Sockets', async () => {
    const doc = infraGetReferenceScene('ref_urban_road_network');
    const swAsm = wsSwitchMode(doc, 'assembly');
    assert.equal(swAsm.switched, true);
    assert.equal(doc.workspaceMode, 'assembly');

    const rootAsm = infraBuildScene(doc, { auditGeometry: true });
    const asmBp = infraGenerateAssemblyBlueprint(doc, rootAsm.userData.solved, rootAsm.userData.stats);
    assert.equal(asmBp.schemaVersion, INFRA_ASSEMBLY_SCHEMA_VERSION);
    assert.equal(asmBp.externalPorts.length, 6, 'Bridge/canal/bikeway assembly must expose 6 external snap ports');

    const swDist = wsSwitchMode(doc, 'district');
    assert.equal(swDist.switched, true);
    assert.equal(doc.workspaceMode, 'district');
    assert.equal(doc.id, 'ref_urban_district_demo');
  });

  await test('25. Negative Diagnostics: Low Bridge Over Canal & Steep ADA Ramp Flag Errors', async () => {
    const brg = infraGetPreset('box_girder_overpass');
    const wat = infraGetPreset('urban_stone_canal');
    const lowBrgDoc = infraCreateNetworkDocument({
      id: 'test_low_canal_bridge',
      nodes: [
        { id: 'n_1', domain: 'waterway', position: [0, 0, -25], elevationMode: 'grade' },
        { id: 'n_2', domain: 'waterway', position: [0, 0, 25], elevationMode: 'grade' },
        { id: 'n_3', domain: 'road', position: [-25, 2.8, 0], elevationMode: 'elevated' },
        { id: 'n_4', domain: 'road', position: [25, 2.8, 0], elevationMode: 'elevated' }
      ],
      edges: [
        { id: 'e_w', domain: 'waterway', familyId: 'waterways', presetId: wat.id, startNodeId: 'n_1', endNodeId: 'n_2', elevationMode: 'grade', params: wat.params },
        { id: 'e_b', domain: 'road', familyId: 'bridges', presetId: brg.id, startNodeId: 'n_3', endNodeId: 'n_4', elevationMode: 'elevated', params: brg.params }
      ]
    });
    const lowRoot = infraBuildScene(lowBrgDoc, { auditGeometry: true });
    assert.ok(lowRoot.userData.diagnostics.issues.some((i) => i.severity === 'error' && /clearance/i.test(i.message)));

    const ada = infraGetPreset('ada_accessible_ramp');
    const steepDoc = infraCreateNetworkDocument({
      id: 'test_steep_ada',
      nodes: [
        { id: 'n_1', domain: 'pedestrian', position: [0, 0, 0], elevationMode: 'grade' },
        { id: 'n_2', domain: 'pedestrian', position: [12, 3.6, 0], elevationMode: 'grade' }
      ],
      edges: [
        { id: 'e_1', domain: 'pedestrian', familyId: 'pedestrian', presetId: ada.id, startNodeId: 'n_1', endNodeId: 'n_2', elevationMode: 'grade', params: ada.params }
      ]
    });
    const steepRoot = infraBuildScene(steepDoc, { auditGeometry: true });
    assert.ok(steepRoot.userData.diagnostics.issues.some((i) => i.severity === 'error' && /grade/i.test(i.message)));
  });

  await test('26. Full Suite Binary .GLB Export (Scenes E, F, G & H) + Telemetry', async () => {
    const exporter = new THREE.GLTFExporter();
    for (const sceneId of ['ref_bridge_over_canal', 'ref_tunnel_and_utilities', 'ref_pedestrian_and_facilities', 'ref_urban_district_demo']) {
      const doc = infraGetReferenceScene(sceneId);
      const t0 = performance.now();
      const sceneRoot = infraBuildScene(doc, { auditGeometry: true });
      const buildMs = Math.round(performance.now() - t0);

      for (const opts of [
        { exportUnits: 'meters', exportAxis: 'y_up' },
        { exportUnits: 'b_units', exportAxis: 'z_up' }
      ]) {
        const exportRoot = expBuildExportRoot(sceneRoot, opts);
        const glbBuffer = await new Promise((resolve) => {
          exporter.parse(exportRoot, (res) => resolve(res), { binary: true, onlyVisible: true });
        });
        assert.ok(glbBuffer instanceof ArrayBuffer);
        assert.ok(glbBuffer.byteLength > 4000, `${sceneId} GLB buffer too small`);
        const magic = new DataView(glbBuffer).getUint32(0, true);
        assert.equal(magic, 0x46546c67);
      }
      console.log(`   -> ${sceneId}: ${sceneRoot.userData.stats.triangleCount} tris, ${sceneRoot.userData.stats.meshCount} meshes, ${buildMs}ms build`);
    }
  });

  matClearCache();
  console.log(`\nALL ${passed} VERIFICATION CHECKS PASSED!`);
}

runTests().catch((err) => {
  console.error('\nVERIFICATION FAILED:', err);
  process.exit(1);
});

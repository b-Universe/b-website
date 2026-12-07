import { $, copy } from '../utils.js';
import {
  BUILDING_CATEGORIES,
  ARCHITECTURAL_ERAS,
  CONDITION_LEVELS,
  LOT_TYPES,
  BASE_BUILDING_CONFIG,
  SHARED_CONTROL_TABS
} from '../config.js';
import { ensureSpecialtyBuildingRegistry } from '../families/register-all.js';
import {
  getAllSpecialtyFamilies,
  getAllSpecialtyPresets,
  getSpecialtyFamily,
  getSpecialtyPreset,
  searchSpecialtyCatalog,
  buildDefaultSpecialtyConfig,
  sanitiseSpecialtyConfig,
  applySpecialtyPresetWithLocks
} from '../core/registry.js';
import {
  createPlacementContext,
  registerBuildingFootprint,
  registerEntranceClearance,
  validateAndReservePlacement
} from '../core/placement-anchors.js';
import { randomizeSettings } from '../core/seeded-generation.js';
import { validateSpecialtyBlueprint } from '../core/blueprints.js';
import { createSpecialtyBuilding } from '../geometry/building-assembler.js';
import { createSpecialtyPreview } from './preview.js';
import { createSpecialtyControls } from './controls.js';
import {
  buildScopedExportRoot,
  exportSpecialtyGLB,
  exportSpecialtyBlueprint,
  exportSpecialtySettings
} from './export.js';

function showToast(msg) {
  const el = $('#spec-toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('is-visible');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => el.classList.remove('is-visible'), 2600);
}

function updateStatsOverlay(buildingGroup) {
  const bp = buildingGroup?.userData?.blueprint;
  if (!bp) return;
  const setText = (sel, text) => {
    const el = $(sel);
    if (el) el.textContent = text;
  };
  const bSize = bp.bounds?.buildingMeters?.size || { x: 0, y: 0, z: 0 };
  const lSize = bp.bounds?.lotMeters?.size || { x: 0, y: 0, z: 0 };
  const lotInfo = bp.layers?.layerB_PropertyLot;
  const gStats = bp.geometryStats || { totalMeshes: 0, totalTriangles: 0 };
  const deps = bp.objectDependencies || [];
  const pgStalls = bp.parkingGarage?.parkingSpaces?.length || 0;
  setText('#stat-dims', `${bSize.x}m x ${bSize.z}m x ${bSize.y}m`);
  setText('#stat-lot', pgStalls > 0 ? `${pgStalls} Deck Stalls | ${lotInfo?.enabled ? `${lSize.x}m x ${lSize.z}m` : 'No Lot'}` : (lotInfo?.enabled ? `${lSize.x}m x ${lSize.z}m (${lotInfo.parkingStalls?.length || 0} Stalls)` : 'No Lot (Building Only)'));
  setText('#stat-stats', `${gStats.totalMeshes} Meshes | ${gStats.totalTriangles} Tris`);
  setText('#stat-objects', `${deps.length} Props Placed | ${bp.entrances.length} Entrances`);
  setText('#spec-blueprint-preview', JSON.stringify({
    schemaVersion: bp.schemaVersion,
    familyId: bp.familyId,
    presetId: bp.presetId,
    seed: bp.seed,
    bounds: bp.bounds,
    entrances: bp.entrances,
    placementAnchorsCount: bp.placementAnchors.length,
    objectDependencies: deps,
    missingObjectDependencies: bp.missingObjectDependencies
  }, null, 2));
}

function specSetFailureStatus(headline = '3d Renderer Unavailable', detail = 'Check Network Or Console') {
  const dimsEl = $('#stat-dims');
  const lotEl = $('#stat-lot');
  if (dimsEl) dimsEl.textContent = headline;
  if (lotEl) lotEl.textContent = detail;
}

function specLoadSingleScript(url, isReady, timeoutMs = 12000) {
  return new Promise((resolve, reject) => {
    if (isReady()) {
      resolve();
      return;
    }

    const existing = Array.from(document.querySelectorAll('script')).find((s) => s.src === url);
    if (existing) {
      let settled = false;
      let timer = null;
      const cleanup = () => {
        if (timer) clearTimeout(timer);
        existing.removeEventListener('load', onLoad);
        existing.removeEventListener('error', onError);
      };
      const finish = () => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve();
      };
      const fail = (err) => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(err);
      };
      const onLoad = () => {
        if (isReady()) finish();
        else fail(new Error(`Loaded ${url} without expected global`));
      };
      const onError = () => fail(new Error(`Failed to load ${url}`));
      existing.addEventListener('load', onLoad, { once: true });
      existing.addEventListener('error', onError, { once: true });
      timer = setTimeout(() => {
        if (isReady()) finish();
        else fail(new Error(`Timed out waiting for ${url}`));
      }, timeoutMs);
      return;
    }

    const script = document.createElement('script');
    script.src = url;
    script.async = true;
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      script.remove();
      reject(new Error(`Timed out loading ${url}`));
    }, timeoutMs);
    script.onload = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (isReady()) resolve();
      else reject(new Error(`Loaded ${url} without expected global`));
    };
    script.onerror = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      script.remove();
      reject(new Error(`Failed to load ${url}`));
    };
    document.head.appendChild(script);
  });
}

async function specLoadScriptWithFallback(urls, isReady, timeoutMs = 12000) {
  if (isReady()) return;
  let lastErr = null;
  for (const url of urls) {
    try {
      await specLoadSingleScript(url, isReady, timeoutMs);
      if (isReady()) return;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Failed to load required 3d runtime script');
}

async function specEnsureThree() {
  await specLoadScriptWithFallback([
    'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js',
    'https://unpkg.com/three@0.128.0/build/three.min.js'
  ], () => typeof THREE !== 'undefined');

  await specLoadScriptWithFallback([
    'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js',
    'https://unpkg.com/three@0.128.0/examples/js/controls/OrbitControls.js'
  ], () => typeof THREE !== 'undefined' && Boolean(THREE.OrbitControls));

  await specLoadScriptWithFallback([
    'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/exporters/GLTFExporter.js',
    'https://unpkg.com/three@0.128.0/examples/js/exporters/GLTFExporter.js'
  ], () => typeof THREE !== 'undefined' && Boolean(THREE.GLTFExporter));
}

async function initSpecialtyBuildingStudio() {
  ensureSpecialtyBuildingRegistry();
  const canvasEl = $('#specialty-canvas');
  if (!canvasEl || canvasEl.dataset.specStudioInit === '1') return;
  canvasEl.dataset.specStudioInit = '1';

  try {
    await specEnsureThree();
  } catch (err) {
    delete canvasEl.dataset.specStudioInit;
    console.error('Three.js load failed:', err);
    specSetFailureStatus('3d Renderer Load Failed', 'Check Network Or Console');
    showToast('Failed To Load 3d Renderer');
    return;
  }
  if (typeof THREE === 'undefined') {
    delete canvasEl.dataset.specStudioInit;
    specSetFailureStatus('3d Renderer Unavailable', 'Three.js Did Not Initialize');
    return;
  }

  let state;
  let locks;
  let preview;
  try {
    state = copy(buildDefaultSpecialtyConfig('gas_station', 'modern_corporate_gas_station'));
    locks = new Set();
    preview = createSpecialtyPreview(canvasEl);
  } catch (err) {
    delete canvasEl.dataset.specStudioInit;
    console.error('Specialty preview initialization failed:', err);
    specSetFailureStatus('Studio Preview Failed', 'Check Webgl / Console');
    showToast('Studio Preview Failed To Initialize');
    return;
  }

  let currentBuilding = null;
  let controlsUi = null;
  let rebuildScheduled = false;

  function rebuild(autoFrame = false) {
    currentBuilding = createSpecialtyBuilding(state, { locks });
    preview.setModel(currentBuilding, state);
    if (autoFrame) {
      preview.frameCamera('full');
    }
    updateStatsOverlay(currentBuilding);
    if (controlsUi) {
      controlsUi.refresh(currentBuilding.userData?.blueprint);
    }
  }

  function scheduleRebuild(autoFrame = false) {
    if (rebuildScheduled) return;
    rebuildScheduled = true;
    requestAnimationFrame(() => {
      rebuildScheduled = false;
      rebuild(autoFrame);
    });
  }

  controlsUi = createSpecialtyControls({
    state,
    locks,
    toast: showToast,
    getLatestBlueprint: () => currentBuilding?.userData?.blueprint || null,
    onStateChange(key, value) {
      state[key] = value;
      scheduleRebuild(key === 'lotType' || key === 'includeLot');
    },
    onSelectFamily(familyId) {
      const fam = getSpecialtyFamily(familyId);
      if (!fam || !fam.presets.length) return;
      const firstPreset = fam.presets[0];
      const next = applySpecialtyPresetWithLocks(state, firstPreset.id, locks);
      Object.assign(state, next);
      rebuild(true);
      showToast(`Selected ${fam.label}`);
    },
    onSelectPreset(presetId) {
      const preset = getSpecialtyPreset(presetId);
      if (!preset) return;
      const next = applySpecialtyPresetWithLocks(state, presetId, locks);
      Object.assign(state, next);
      rebuild(true);
      showToast(`Preset: ${preset.label}`);
    },
    onRandomizeSeed() {
      state.seed = Math.floor(Math.random() * 900000) + 1000;
      rebuild(false);
      showToast(`New Seed: ${state.seed}`);
    },
    onRandomizeAll() {
      const next = randomizeSettings(state, state.seed + 37, locks);
      Object.assign(state, next);
      rebuild(false);
      showToast(`Randomized Variation (${state.seed})`);
    },
    onResetPreset() {
      const next = buildDefaultSpecialtyConfig(state.familyId, state.presetId);
      Object.assign(state, next);
      rebuild(true);
      showToast('Reset To Clean Preset Defaults');
    },
    onExportGLB() {
      exportSpecialtyGLB(currentBuilding, state, showToast);
    },
    onExportBlueprint() {
      exportSpecialtyBlueprint(currentBuilding, state, showToast);
    },
    onExportSettings() {
      exportSpecialtySettings(state, showToast);
    },
    onImportParsed(parsed) {
      Object.assign(state, sanitiseSpecialtyConfig(parsed.settings));
      rebuild(true);
    }
  });

  const studioEl = $('#specialty-studio') || $('.spec-shell');
  const cardEl = $('.specialty-project-card') || document.documentElement;
  const btnTheatre = $('#spec-btn-theatre');
  const btnTopTheatre = $('#spec-top-theatre');
  const btnFullscreen = $('#spec-fullscreen');
  const btnTopFullscreen = $('#spec-top-fullscreen');
  let theatreActive = false;

  const schedulePreviewResize = () => {
    setTimeout(() => preview.resize(), 40);
    setTimeout(() => preview.resize(), 220);
  };

  const setTheatreMode = (active, notify = true) => {
    theatreActive = Boolean(active);
    if (studioEl) studioEl.classList.toggle('theatre-mode', theatreActive);
    document.body.classList.toggle('studio-theatre-mode', theatreActive);
    if (btnTheatre) {
      btnTheatre.classList.toggle('is-active', theatreActive);
      btnTheatre.innerHTML = theatreActive
        ? '<i class="fas fa-columns"></i> <span>Standard</span>'
        : '<i class="fas fa-film"></i> <span>Theatre</span>';
      btnTheatre.title = theatreActive ? 'Exit Theatre Mode' : 'Toggle Theatre Mode';
    }
    if (btnTopTheatre) {
      btnTopTheatre.classList.toggle('is-active', theatreActive);
      btnTopTheatre.innerHTML = theatreActive
        ? '<i class="fas fa-columns"></i> <span>Standard Layout</span>'
        : '<i class="fas fa-film"></i> <span>Theatre</span>';
      btnTopTheatre.title = theatreActive ? 'Exit Theatre Mode' : 'Toggle Theatre Mode';
    }
    if (notify) {
      showToast(theatreActive ? 'Theatre Mode On' : 'Standard Layout Restored');
    }
    schedulePreviewResize();
  };

  const isFullscreenActive = () => Boolean(
    document.fullscreenElement || (cardEl && cardEl.classList && cardEl.classList.contains('is-fullscreen'))
  );

  const updateFullscreenUi = (active) => {
    const isFull = Boolean(active);
    if (cardEl && cardEl.classList) cardEl.classList.toggle('is-fullscreen', isFull);
    document.body.classList.toggle('studio-fullscreen-active', isFull);
    const title = isFull ? 'Exit Fullscreen Mode (Esc)' : 'Toggle Fullscreen Mode';
    const labelHtml = isFull
      ? '<i class="fas fa-compress"></i> <span>Exit Fullscreen</span>'
      : '<i class="fas fa-expand"></i> <span>Fullscreen</span>';
    if (btnFullscreen) {
      btnFullscreen.classList.toggle('is-active', isFull);
      btnFullscreen.innerHTML = labelHtml;
      btnFullscreen.title = title;
    }
    if (btnTopFullscreen) {
      btnTopFullscreen.classList.toggle('is-active', isFull);
      btnTopFullscreen.innerHTML = labelHtml;
      btnTopFullscreen.title = title;
    }
    schedulePreviewResize();
  };

  const enterFullscreen = () => {
    updateFullscreenUi(true);
    if (cardEl && !document.fullscreenElement && cardEl.requestFullscreen) {
      cardEl.requestFullscreen().catch(() => {});
    }
    showToast('Fullscreen Mode Active (Esc To Exit)');
  };

  const exitFullscreen = () => {
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    updateFullscreenUi(false);
    showToast('Exited Fullscreen Mode');
  };

  const toggleFullscreen = () => {
    if (isFullscreenActive()) {
      exitFullscreen();
    } else {
      enterFullscreen();
    }
  };

  // Preview Toolbar & Top Quick Actions
  const bindClick = (sel, fn) => {
    const el = $(sel);
    if (el) el.addEventListener('click', fn);
  };
  bindClick('#spec-top-theatre', () => setTheatreMode(!theatreActive, true));
  bindClick('#spec-top-fullscreen', toggleFullscreen);
  bindClick('#spec-top-rand', () => {
    const next = randomizeSettings(state, state.seed + 37, locks);
    Object.assign(state, next);
    rebuild(false);
    showToast(`Randomized Variation (${state.seed})`);
  });
  bindClick('#spec-top-seed', () => {
    state.seed = Math.floor(Math.random() * 900000) + 1000;
    rebuild(false);
    showToast(`New Seed: ${state.seed}`);
  });
  bindClick('#spec-top-bp', () => exportSpecialtyBlueprint(currentBuilding, state, showToast));
  bindClick('#spec-top-glb', () => exportSpecialtyGLB(currentBuilding, state, showToast));
  bindClick('#spec-btn-theatre', () => setTheatreMode(!theatreActive, true));
  bindClick('#spec-fullscreen', toggleFullscreen);
  bindClick('#spec-cam-full', () => preview.frameCamera('full'));
  bindClick('#spec-cam-street', () => preview.frameCamera('street'));
  bindClick('#spec-cam-building', () => preview.frameCamera('building'));
  bindClick('#spec-cam-roof', () => preview.frameCamera('roof'));
  bindClick('#spec-btn-snapshot', () => preview.captureSnapshot(state));

  const chkTurn = $('#spec-toggle-turntable');
  if (chkTurn) chkTurn.addEventListener('change', () => preview.setTurntable(chkTurn.checked));
  const chkGround = $('#spec-toggle-ground');
  if (chkGround) chkGround.addEventListener('change', () => preview.setGroundVisible(chkGround.checked));
  const chkGrid = $('#spec-toggle-grid');
  if (chkGrid) chkGrid.addEventListener('change', () => preview.setGridVisible(chkGrid.checked));
  const chkHuman = $('#spec-toggle-human');
  if (chkHuman) chkHuman.addEventListener('change', () => preview.setScaleHumanVisible(chkHuman.checked));
  const chkGizmos = $('#spec-toggle-gizmos');
  if (chkGizmos) chkGizmos.addEventListener('change', () => preview.setGizmosVisible(chkGizmos.checked));
  const chkWire = $('#spec-toggle-wire');
  if (chkWire) chkWire.addEventListener('change', () => preview.setWireframe(chkWire.checked));
  const chkSil = $('#spec-toggle-sil');
  if (chkSil) chkSil.addEventListener('change', () => preview.setSilhouette(chkSil.checked));

  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement) {
      updateFullscreenUi(true);
    } else if (cardEl && cardEl.classList && cardEl.classList.contains('is-fullscreen')) {
      updateFullscreenUi(false);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (k === 's') {
      state.seed = Math.floor(Math.random() * 900000) + 1000;
      rebuild(false);
    } else if (k === 'f') {
      preview.frameCamera('full');
    } else if (k === 't' && chkTurn) {
      chkTurn.checked = !chkTurn.checked;
      preview.setTurntable(chkTurn.checked);
    } else if (k === 'h' && chkHuman) {
      chkHuman.checked = !chkHuman.checked;
      preview.setScaleHumanVisible(chkHuman.checked);
    } else if (k === 'p') {
      preview.captureSnapshot(state);
    } else if (k === 'e') {
      exportSpecialtyGLB(currentBuilding, state, showToast);
    } else if (k === 'escape') {
      if (isFullscreenActive()) {
        exitFullscreen();
      } else if (theatreActive) {
        setTheatreMode(false, true);
      }
    }
  });

  try {
    rebuild(true);
  } catch (err) {
    console.error('Initial specialty build failed:', err);
    specSetFailureStatus('Initial Build Failed', 'Check Console For Details');
    showToast('Initial Building Render Failed');
  }
}

// Expose global headless & cross-tool API
ensureSpecialtyBuildingRegistry();

export const BSpecialtyBuildingSuite = {
  BUILDING_CATEGORIES,
  ARCHITECTURAL_ERAS,
  CONDITION_LEVELS,
  LOT_TYPES,
  BASE_BUILDING_CONFIG,
  SHARED_CONTROL_TABS,
  ensureSpecialtyBuildingRegistry,
  getAllSpecialtyFamilies,
  getAllSpecialtyPresets,
  getSpecialtyFamily,
  getSpecialtyPreset,
  searchSpecialtyCatalog,
  buildDefaultSpecialtyConfig,
  sanitiseSpecialtyConfig,
  applySpecialtyPresetWithLocks,
  createPlacementContext,
  registerBuildingFootprint,
  registerEntranceClearance,
  validateAndReservePlacement,
  createSpecialtyBuilding,
  validateSpecialtyBlueprint,
  buildScopedExportRoot,
  exportSpecialtyGLB
};

if (typeof window !== 'undefined') {
  window.BSpecialtyBuildingSuite = BSpecialtyBuildingSuite;
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading' && typeof document.addEventListener === 'function') {
    document.addEventListener('DOMContentLoaded', initSpecialtyBuildingStudio);
  } else if ($('#specialty-canvas')) {
    initSpecialtyBuildingStudio();
  }
}

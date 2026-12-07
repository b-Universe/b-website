import { $, clamp, slugify } from '../utils.js';

export function disposeSpecialtyGroup(obj) {
  if (!obj) return;
  while (obj.children.length > 0) {
    const child = obj.children[0];
    obj.remove(child);
    disposeSpecialtyGroup(child);
  }
  if (obj.geometry) {
    obj.geometry.dispose();
  }
  if (obj.userData?._ownedMat && obj.material) {
    if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
    else obj.material.dispose();
  }
}

function makePreviewOwnedMesh(geo, colorHex, options = {}) {
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: options.roughness !== undefined ? options.roughness : 0.85,
    metalness: options.metalness !== undefined ? options.metalness : 0.08,
    transparent: Boolean(options.transparent),
    opacity: options.opacity !== undefined ? options.opacity : 1.0
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = options.receiveShadow !== false;
  mesh.castShadow = Boolean(options.castShadow);
  mesh.userData = { _ownedMat: true };
  return mesh;
}

function makeScaleHumanFigure(x, y, z) {
  const g = new THREE.Group();
  g.name = 'ScaleReferenceHuman_1_82m';
  const body = { color: '#58b8d9', roughness: 0.72, transparent: true, opacity: 0.88, castShadow: true };
  const pants = { color: '#2b4f61', roughness: 0.8, transparent: true, opacity: 0.88, castShadow: true };

  const legL = makePreviewOwnedMesh(new THREE.BoxGeometry(0.15, 0.9, 0.16), pants.color, pants);
  legL.position.set(-0.1, 0.45, 0);
  g.add(legL);

  const legR = makePreviewOwnedMesh(new THREE.BoxGeometry(0.15, 0.9, 0.16), pants.color, pants);
  legR.position.set(0.1, 0.45, 0);
  g.add(legR);

  const torso = makePreviewOwnedMesh(new THREE.BoxGeometry(0.42, 0.62, 0.22), body.color, body);
  torso.position.set(0, 1.21, 0);
  g.add(torso);

  const head = makePreviewOwnedMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.25, 10), '#d4e9f5', body);
  head.position.set(0, 1.695, 0);
  g.add(head);

  const base = makePreviewOwnedMesh(new THREE.CylinderGeometry(0.35, 0.37, 0.025, 16), '#346982', { roughness: 0.75, transparent: true, opacity: 0.7 });
  base.position.set(0, 0.0125, 0);
  g.add(base);

  g.position.set(x, y, z);
  return g;
}

function rebuildBlueprintDebugOverlay(debugGroup, buildingGroup, showGizmos, cfg = {}) {
  disposeSpecialtyGroup(debugGroup);
  if (!buildingGroup) return;

  const bp = buildingGroup.userData?.blueprint;
  if (!bp) return;

  if (showGizmos) {
    // Entrance arrows + clearance plates
    for (const ent of (bp.entrances || [])) {
      const color = ent.role === 'emergency' ? '#ff3838' : ent.role === 'garage' || ent.role === 'loading_dock' ? '#f59e0b' : '#22c55e';
      const ex = ent.positionMeters?.x ?? ent.position?.x ?? 0;
      const ey = (ent.positionMeters?.y ?? ent.position?.y ?? 0) + 0.06;
      const ez = ent.positionMeters?.z ?? ent.position?.z ?? 0;
      const nx = ent.normal?.x || 0;
      const nz = ent.normal?.z || 0;

      const pad = makePreviewOwnedMesh(new THREE.BoxGeometry(ent.widthMeters || ent.width || 2.0, 0.06, 0.8), color, { transparent: true, opacity: 0.65 });
      pad.position.set(ex + nx * 0.6, ey, ez + nz * 0.6);
      debugGroup.add(pad);
    }

    // Placement anchor pins
    for (const anchor of (bp.placementAnchors || [])) {
      const pin = makePreviewOwnedMesh(new THREE.CylinderGeometry(0.16, 0.04, 0.45, 8), '#38bdf8', { transparent: true, opacity: 0.85 });
      pin.position.set(anchor.position[0] ?? anchor.position.x ?? 0, (anchor.position[1] ?? anchor.position.y ?? 0) + 0.25, anchor.position[2] ?? anchor.position.z ?? 0);
      debugGroup.add(pin);
    }
  }

  const pg = bp.parkingGarage;
  if (!pg) return;

  if (cfg.overlayParkingSpaces) {
    for (const sp of (pg.parkingSpaces || [])) {
      const col = sp.classification === 'accessible' ? '#3b82f6' : sp.classification === 'ev_charging' ? '#22c55e' : sp.classification === 'flying_vehicle' ? '#38bdf8' : '#facc15';
      const box = makePreviewOwnedMesh(new THREE.BoxGeometry(sp.widthMeters * 0.9, 0.08, sp.lengthMeters * 0.9), col, { transparent: true, opacity: 0.42 });
      box.position.set(sp.localPositionMeters[0], sp.localPositionMeters[1] + 0.08, sp.localPositionMeters[2]);
      box.rotation.y = sp.localRotationY || 0;
      debugGroup.add(box);
    }
  }

  if (cfg.overlayDrivingLanes) {
    for (const rp of (pg.ramps || [])) {
      if (rp.isSpiral) continue;
      const [sx, sy, sz] = rp.start;
      const [ex, ey, ez] = rp.end;
      const dx = ex - sx;
      const dy = ey - sy;
      const dz = ez - sz;
      const len = Math.hypot(dx, dy, dz);
      const lane = makePreviewOwnedMesh(new THREE.BoxGeometry(rp.width * 0.6, 0.06, len), '#fb923c', { transparent: true, opacity: 0.55 });
      lane.position.set((sx + ex) * 0.5, (sy + ey) * 0.5 + 0.12, (sz + ez) * 0.5);
      lane.rotation.order = 'YXZ';
      lane.rotation.y = Math.atan2(dx, dz);
      lane.rotation.x = -Math.atan2(dy, Math.max(0.1, Math.hypot(dx, dz)));
      debugGroup.add(lane);
    }
    if (pg.spiralTower && Array.isArray(pg.spiralTower.centerlineSamples)) {
      const pts = pg.spiralTower.centerlineSamples;
      for (let i = 0; i < pts.length - 1; i++) {
        const [sx, sy, sz] = pts[i].positionMeters;
        const [ex, ey, ez] = pts[i + 1].positionMeters;
        const dx = ex - sx;
        const dy = ey - sy;
        const dz = ez - sz;
        const len = Math.hypot(dx, dy, dz);
        const lane = makePreviewOwnedMesh(new THREE.BoxGeometry(pg.spiralTower.roadWidth * 0.5, 0.06, len + 0.04), '#fb923c', { transparent: true, opacity: 0.55 });
        lane.position.set((sx + ex) * 0.5, (sy + ey) * 0.5 + 0.12, (sz + ez) * 0.5);
        lane.rotation.order = 'YXZ';
        lane.rotation.y = Math.atan2(dx, dz);
        lane.rotation.x = -Math.atan2(dy, Math.max(0.1, Math.hypot(dx, dz)));
        debugGroup.add(lane);
      }
      for (const fc of (pg.spiralTower.floorConnections || [])) {
        const [bx, by, bz] = fc.bridgeEntryMeters;
        const [sx, , sz] = fc.spiralNodeMeters;
        const bLen = Math.hypot(sx - bx, sz - bz);
        const br = makePreviewOwnedMesh(new THREE.BoxGeometry(fc.clearWidthMeters * 0.5, 0.06, bLen), '#38bdf8', { transparent: true, opacity: 0.55 });
        br.position.set((bx + sx) * 0.5, by + 0.12, (bz + sz) * 0.5);
        br.rotation.y = Math.atan2(sx - bx, sz - bz);
        debugGroup.add(br);
      }
    }
  }

  if (cfg.overlayFloorOpenings) {
    const dims = pg.dimensions;
    for (const rp of (pg.ramps || [])) {
      if (!rp.openingRect) continue;
      const r = rp.openingRect;
      const fy = dims.groundSlabTop + rp.toFloor * dims.floorHeight;
      const hole = makePreviewOwnedMesh(new THREE.BoxGeometry(r.maxX - r.minX, 0.14, r.maxZ - r.minZ), '#ef4444', { transparent: true, opacity: 0.45 });
      hole.position.set((r.minX + r.maxX) * 0.5, fy, (r.minZ + r.maxZ) * 0.5);
      debugGroup.add(hole);
    }
  }

  if (cfg.overlayCollisionBoxes && Array.isArray(bp.collision?.localBoxesMeters)) {
    for (const b of bp.collision.localBoxesMeters) {
      const box = makePreviewOwnedMesh(new THREE.BoxGeometry(Math.max(0.05, b[3] - b[0]), Math.max(0.05, b[4] - b[1]), Math.max(0.05, b[5] - b[2])), '#22d3ee', { transparent: true, opacity: 0.22 });
      box.position.set((b[0] + b[3]) * 0.5, (b[1] + b[4]) * 0.5, (b[2] + b[5]) * 0.5);
      debugGroup.add(box);
    }
  }

  if (cfg.overlayClearance && pg.portal) {
    const p = pg.portal;
    const clr = makePreviewOwnedMesh(new THREE.BoxGeometry(p.width, p.clearanceHeight, 1.4), '#a3e635', { transparent: true, opacity: 0.35 });
    clr.position.set(p.centerX, pg.dimensions.groundSlabTop + p.clearanceHeight * 0.5, pg.dimensions.depth * 0.5);
    debugGroup.add(clr);
  }

  if (cfg.overlayPedestrianRoutes) {
    for (const el of (pg.elevators || [])) {
      for (const a of (el.floorAnchors || [])) {
        const marker = makePreviewOwnedMesh(new THREE.CylinderGeometry(0.32, 0.32, 0.3, 8), '#c084fc', { transparent: true, opacity: 0.8 });
        marker.position.set(a.lobbyPositionMeters[0], a.lobbyPositionMeters[1] + 0.18, a.lobbyPositionMeters[2]);
        debugGroup.add(marker);
      }
    }
  }

  if (cfg.overlayBuildingConnections) {
    for (const conn of (pg.connections || [])) {
      const col = conn.matched ? '#22c55e' : '#f43f5e';
      const box = makePreviewOwnedMesh(new THREE.BoxGeometry(1.2, conn.openingHeightMeters, 1.2), col, { transparent: true, opacity: 0.6 });
      box.position.set(conn.localPositionMeters[0], conn.localPositionMeters[1] + conn.openingHeightMeters * 0.5, conn.localPositionMeters[2]);
      debugGroup.add(box);
    }
  }

  if (cfg.overlayGameplayMarkers && pg.gameplayMarkers) {
    const allPts = [
      ...(pg.gameplayMarkers.patrolNodes || []),
      ...(pg.gameplayMarkers.encounterSpots || []),
      ...(pg.gameplayMarkers.objectiveAnchors || [])
    ];
    for (const pt of allPts) {
      const m = makePreviewOwnedMesh(new THREE.OctahedronGeometry(0.35, 0), '#f472b6', { transparent: true, opacity: 0.85 });
      m.position.set(pt.positionMeters[0], pt.positionMeters[1] + 0.5, pt.positionMeters[2]);
      debugGroup.add(m);
    }
  }
}

export function createSpecialtyPreview(canvasEl) {
  const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#131b26');

  const camera = new THREE.PerspectiveCamera(45, 1.5, 0.2, 560);
  camera.position.set(22, 16, 26);

  const controls = new THREE.OrbitControls(camera, canvasEl);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.minDistance = 4;
  controls.maxDistance = 210;
  controls.target.set(0, 2.5, 0);

  // Lights
  const hemiLight = new THREE.HemisphereLight('#d6e7ff', '#28303b', 0.72);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#fff2dc', 1.15);
  sunLight.position.set(34, 48, 32);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 190;
  sunLight.shadow.camera.left = -56;
  sunLight.shadow.camera.right = 56;
  sunLight.shadow.camera.top = 56;
  sunLight.shadow.camera.bottom = -56;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight('#85b6ff', 0.38);
  rimLight.position.set(-22, 18, -24);
  scene.add(rimLight);

  // Subtle distant backdrop road + ground plane
  const stageGroup = new THREE.Group();
  stageGroup.name = 'PreviewStageGround';
  const groundMesh = makePreviewOwnedMesh(new THREE.PlaneGeometry(260, 260), '#1b232e', { roughness: 0.96, metalness: 0.02 });
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.y = -0.02;
  stageGroup.add(groundMesh);

  const gridHelper = new THREE.GridHelper(140, 70, '#2e3e52', '#222d3b');
  gridHelper.position.y = -0.01;
  stageGroup.add(gridHelper);
  scene.add(stageGroup);

  const modelRoot = new THREE.Group();
  modelRoot.name = 'SpecialtyModelRoot';
  scene.add(modelRoot);

  const scaleHumanGroup = new THREE.Group();
  scaleHumanGroup.name = 'PreviewScaleHumanGroup';
  scene.add(scaleHumanGroup);

  const debugGizmoGroup = new THREE.Group();
  debugGizmoGroup.name = 'PreviewBlueprintGizmos';
  scene.add(debugGizmoGroup);

  let currentModel = null;
  let turntable = false;
  let turntableSpeed = 0.28;
  let showGrid = true;
  let showScaleHuman = true;
  let showGizmos = false;
  let wireframe = false;
  let silhouette = false;
  let lastFrameTime = performance.now();

  function resize() {
    const parent = canvasEl.parentElement;
    if (!parent) return;
    const w = Math.max(200, parent.clientWidth);
    const h = Math.max(200, parent.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function applyLightingPreset(timeOfDay = 'day') {
    if (timeOfDay === 'night') {
      scene.background.set('#0b1019');
      hemiLight.color.set('#385380');
      hemiLight.groundColor.set('#0e131b');
      hemiLight.intensity = 0.42;
      sunLight.color.set('#7aa4db');
      sunLight.intensity = 0.52;
      sunLight.position.set(-18, 28, 18);
      rimLight.intensity = 0.55;
    } else if (timeOfDay === 'dusk') {
      scene.background.set('#231d2b');
      hemiLight.color.set('#f4a27e');
      hemiLight.groundColor.set('#22212e');
      hemiLight.intensity = 0.62;
      sunLight.color.set('#ff8f5c');
      sunLight.intensity = 1.05;
      sunLight.position.set(-28, 16, 20);
      rimLight.intensity = 0.48;
    } else if (timeOfDay === 'overcast') {
      scene.background.set('#27313d');
      hemiLight.color.set('#cfdbe8');
      hemiLight.groundColor.set('#333942');
      hemiLight.intensity = 0.92;
      sunLight.color.set('#dde5ed');
      sunLight.intensity = 0.65;
      sunLight.position.set(16, 38, 18);
      rimLight.intensity = 0.3;
    } else {
      scene.background.set('#141d29');
      hemiLight.color.set('#d6e7ff');
      hemiLight.groundColor.set('#29313c');
      hemiLight.intensity = 0.74;
      sunLight.color.set('#fff3df');
      sunLight.intensity = 1.18;
      sunLight.position.set(26, 36, 24);
      rimLight.intensity = 0.36;
    }
  }

  function applyRenderModes() {
    if (!currentModel) return;
    currentModel.traverse((child) => {
      if (!child.isMesh || !child.material) return;
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const m of mats) {
        m.wireframe = Boolean(wireframe);
        if (silhouette) {
          if (m.userData && m.userData._origColorHex === undefined && m.color) {
            m.userData._origColorHex = m.color.getHex();
          }
          if (m.color) m.color.set('#0b0e12');
          if (m.emissive) m.emissive.set('#000000');
        } else if (m.userData && m.userData._origColorHex !== undefined && m.color) {
          m.color.setHex(m.userData._origColorHex);
          delete m.userData._origColorHex;
        }
      }
    });
  }

  function setModel(buildingGroup, cfg) {
    if (currentModel) {
      modelRoot.remove(currentModel);
      disposeSpecialtyGroup(currentModel);
    }
    currentModel = buildingGroup;
    modelRoot.add(buildingGroup);

    applyLightingPreset(cfg?.lightingTime || 'day');
    const isoFloor = Number(cfg?.isolatedFloor ?? -1);
    if (isoFloor >= 0) {
      buildingGroup.traverse((child) => {
        if (typeof child.userData?.floorLevel === 'number') {
          child.visible = child.userData.floorLevel <= isoFloor;
        }
      });
    }
    applyRenderModes();

    // Update scale human beside main entrance sidewalk
    disposeSpecialtyGroup(scaleHumanGroup);
    if (showScaleHuman) {
      const dims = buildingGroup.userData?.blueprint?.bounds?.buildingMeters?.size;
      const hx = -(dims?.x || 8) * 0.5 - 1.2;
      const hz = (dims?.z || 6) * 0.5 + 1.5;
      scaleHumanGroup.add(makeScaleHumanFigure(hx, 0.08, hz));
    }

    rebuildBlueprintDebugOverlay(debugGizmoGroup, buildingGroup, showGizmos, cfg || {});
  }

  function frameCamera(mode = 'full') {
    if (!currentModel) return;
    const box = new THREE.Box3().setFromObject(currentModel);
    if (box.isEmpty()) return;

    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const span = Math.max(size.x, size.z, size.y * 1.4, 8);
    if (mode === 'street') {
      controls.target.set(center.x, Math.max(1.8, size.y * 0.25), center.z + size.z * 0.12);
      camera.position.set(center.x + span * 0.45, Math.max(3.2, size.y * 0.35), center.z + span * 0.92);
    } else if (mode === 'roof') {
      controls.target.set(center.x, center.y, center.z);
      camera.position.set(center.x + span * 0.32, span * 1.25, center.z + span * 0.32);
    } else if (mode === 'building') {
      const layerA = currentModel.getObjectByName('LayerA_BuildingStructure');
      if (layerA) {
        const bBox = new THREE.Box3().setFromObject(layerA);
        bBox.getSize(size);
        bBox.getCenter(center);
      }
      const bSpan = Math.max(size.x, size.z, size.y * 1.3, 6);
      controls.target.set(center.x, center.y * 0.85, center.z);
      camera.position.set(center.x + bSpan * 0.85, bSpan * 0.62, center.z + bSpan * 0.95);
    } else {
      controls.target.set(center.x, center.y * 0.72, center.z);
      camera.position.set(center.x + span * 0.82, span * 0.58, center.z + span * 0.94);
    }
    controls.update();
  }

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.08, (now - lastFrameTime) / 1000);
    lastFrameTime = now;
    if (turntable && currentModel) {
      modelRoot.rotation.y += turntableSpeed * dt;
      debugGizmoGroup.rotation.y = modelRoot.rotation.y;
      scaleHumanGroup.rotation.y = modelRoot.rotation.y;
    }
    controls.update();
    renderer.render(scene, camera);
  }

  resize();
  window.addEventListener('resize', resize);
  if (typeof ResizeObserver !== 'undefined' && canvasEl.parentElement) {
    const resizeObserver = new ResizeObserver(() => resize());
    resizeObserver.observe(canvasEl.parentElement);
  }
  requestAnimationFrame(animate);

  return {
    renderer,
    scene,
    camera,
    controls,
    resize,
    setModel,
    frameCamera,
    applyLightingPreset,
    setTurntable(enabled, speed = 0.28) {
      turntable = Boolean(enabled);
      turntableSpeed = clamp(speed, 0.05, 1.5);
      if (!turntable) {
        modelRoot.rotation.y = 0;
        debugGizmoGroup.rotation.y = 0;
        scaleHumanGroup.rotation.y = 0;
      }
    },
    setGridVisible(v) {
      showGrid = Boolean(v);
      gridHelper.visible = showGrid;
    },
    setGroundVisible(v) {
      groundMesh.visible = Boolean(v);
    },
    setScaleHumanVisible(v) {
      showScaleHuman = Boolean(v);
      scaleHumanGroup.visible = showScaleHuman;
    },
    setGizmosVisible(v) {
      showGizmos = Boolean(v);
      rebuildBlueprintDebugOverlay(debugGizmoGroup, currentModel, showGizmos);
    },
    setWireframe(v) {
      wireframe = Boolean(v);
      applyRenderModes();
    },
    setSilhouette(v) {
      silhouette = Boolean(v);
      applyRenderModes();
    },
    captureSnapshot(cfg) {
      renderer.render(scene, camera);
      const url = canvasEl.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `specialty-${slugify(cfg?.presetId || cfg?.familyId || 'building')}-${cfg?.seed || 1}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
  };
}

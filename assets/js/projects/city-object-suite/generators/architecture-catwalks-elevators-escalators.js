import { clamp } from '../utils.js';
import { registerObjectFamily } from '../core/registry.js';
import { objCreateScreenPlane, objCreateSignPlane } from '../geometry/primitives.js';

function aceAddRailBarZ(b, x, deckY, z0, z1, railH, rolePost = 'frame', roleRail = 'warningYellow', isGlass = false) {
  const len = Math.abs(z1 - z0);
  const cz = (z0 + z1) * 0.5;
  const posts = Math.max(2, Math.round(len / 1.2) + 1);
  for (let i = 0; i < posts; i++) {
    const pz = z0 + (z1 - z0) * (i / (posts - 1));
    b.addCylinder(x, deckY + railH * 0.5, pz, 0.022, 0.024, railH, 8, 'y', rolePost, 'detail');
  }
  b.addBox(x, deckY + railH, cz, 0.04, 0.04, len, { materialRole: roleRail, layer: 'detail' });
  b.addBox(x, deckY + 0.07, cz, 0.026, 0.14, len, { materialRole: roleRail, layer: 'detail' });
  if (isGlass) {
    b.addBox(x, deckY + railH * 0.5, cz, 0.016, railH * 0.78, len * 0.96, { materialRole: 'glass', layer: 'detail' });
  } else {
    b.addBox(x, deckY + railH * 0.52, cz, 0.024, 0.024, len, { materialRole: roleRail, layer: 'detail' });
  }
}

function aceAddRailBarX(b, x0, x1, deckY, z, railH, rolePost = 'frame', roleRail = 'warningYellow') {
  const len = Math.abs(x1 - x0);
  const cx = (x0 + x1) * 0.5;
  const posts = Math.max(2, Math.round(len / 1.2) + 1);
  for (let i = 0; i < posts; i++) {
    const px = x0 + (x1 - x0) * (i / (posts - 1));
    b.addCylinder(px, deckY + railH * 0.5, z, 0.022, 0.024, railH, 8, 'y', rolePost, 'detail');
  }
  b.addBox(cx, deckY + railH, z, len, 0.04, 0.04, { materialRole: roleRail, layer: 'detail' });
  b.addBox(cx, deckY + railH * 0.52, z, len, 0.024, 0.024, { materialRole: roleRail, layer: 'detail' });
}

function aceBuildCatwalksAndHangingWalkways(group, cfg, b, mats, meta) {
  const mode = cfg.catwalkStyle || 'industrial_grate_straight_catwalk';
  const w = clamp(cfg.width || 1.4, 0.9, 3.2);
  const len = clamp(cfg.length || 4.0, 1.6, 8.0);
  const railH = clamp(cfg.height || 1.12, 0.95, 2.4);
  const dropH = clamp(cfg.dropHeight || 2.2, 0.8, 4.8);
  const railSide = cfg.railSide || 'both';
  const lit = cfg.lampLit !== false;
  const isHanging = mode === 'ceiling_suspended_hanging_catwalk' ||
    mode === 'hanging_cable_truss_catwalk' ||
    mode === 'hanging_glass_atrium_skybridge' ||
    mode === 'theater_hanging_lighting_catwalk';

  meta.interaction = { interactable: true, actionType: 'walk_catwalk' };

  if (isHanging) {
    // Ceiling plates at y = 0, suspending deck downward into -y
    const deckY = -dropH;
    const isGlass = mode === 'hanging_glass_atrium_skybridge';
    const isCable = mode === 'hanging_cable_truss_catwalk';
    const isTheater = mode === 'theater_hanging_lighting_catwalk';
    const deckRole = isGlass ? 'chrome' : isTheater ? 'darkMetal' : 'frame';
    const railRole = isGlass ? 'chrome' : isTheater ? 'darkMetal' : 'warningYellow';

    // Deck slab + grate/glass deck inlay
    b.addBox(0, deckY - 0.09, 0, w, 0.18, len, { materialRole: deckRole, layer: 'body' });
    b.addBox(0, deckY - 0.01, 0, w * 0.86, 0.025, len * 0.96, { materialRole: isGlass ? 'glass' : 'darkMetal', layer: 'detail' });

    const pairCount = Math.max(2, Math.round(len / 2.2) + 1);
    for (let i = 0; i < pairCount; i++) {
      const hz = -len * 0.44 + (i / (pairCount - 1)) * (len * 0.88);
      for (const side of [-1, 1]) {
        const hx = side * (w * 0.48);
        b.addBox(hx, -0.02, hz, 0.16, 0.04, 0.16, { materialRole: 'darkMetal', layer: 'detail' });
        b.addCylinder(hx, -dropH * 0.5, hz, isCable ? 0.014 : 0.022, isCable ? 0.014 : 0.022, dropH, 8, 'y', 'chrome', 'body');
        b.addCylinder(hx, deckY + 0.32, hz, 0.036, 0.036, 0.14, 8, 'y', 'brass', 'detail');
        if (isCable && i < pairCount - 1) {
          const nz = -len * 0.44 + ((i + 1) / (pairCount - 1)) * (len * 0.88);
          b.addPipeSegment(hx, -0.04, hz, hx, deckY + 0.04, nz, 0.011, 5, 'chrome', 'detail');
        }
      }
      if (isTheater) {
        b.addCylinder(0, deckY - 0.24, hz, 0.024, 0.024, w + 0.5, 8, 'x', 'darkMetal', 'detail');
        b.addCylinder(-w * 0.34, deckY - 0.34, hz, 0.065, 0.055, 0.16, 8, 'y', lit ? 'lampGlow' : 'darkMetal', 'detail');
        b.addCylinder(w * 0.34, deckY - 0.34, hz, 0.065, 0.055, 0.16, 8, 'y', lit ? 'lampGlow' : 'darkMetal', 'detail');
      } else if (lit && i % 2 === 0) {
        b.addBox(0, deckY - 0.19, hz, w * 0.56, 0.025, 0.12, { materialRole: 'lampGlow', layer: 'detail' });
      }
    }

    if (railSide === 'both' || railSide === 'left') {
      aceAddRailBarZ(b, -w * 0.47, deckY, -len * 0.5, len * 0.5, railH, deckRole, railRole, isGlass);
    }
    if (railSide === 'both' || railSide === 'right') {
      aceAddRailBarZ(b, w * 0.47, deckY, -len * 0.5, len * 0.5, railH, deckRole, railRole, isGlass);
    }
    if (lit) {
      meta.lightSources.push({ id: 'hanging_catwalk_light', type: 'point', positionMeters: [0, deckY - 0.28, 0], color: '#ffe5a3', intensity: 1.35, rangeMeters: 5.0, enabled: true });
    }
    meta.snapAnchors.push(
      { id: 'catwalk_end_north', socketType: 'walkway_edge', position: [0, deckY, -len * 0.5], normal: [0, 0, -1] },
      { id: 'catwalk_end_south', socketType: 'walkway_edge', position: [0, deckY, len * 0.5], normal: [0, 0, 1] },
      { id: 'ceiling_mount_nw', socketType: 'ceiling_hanger', position: [-w * 0.48, 0, -len * 0.44], normal: [0, 1, 0] },
      { id: 'ceiling_mount_ne', socketType: 'ceiling_hanger', position: [w * 0.48, 0, -len * 0.44], normal: [0, 1, 0] },
      { id: 'ceiling_mount_sw', socketType: 'ceiling_hanger', position: [-w * 0.48, 0, len * 0.44], normal: [0, 1, 0] },
      { id: 'ceiling_mount_se', socketType: 'ceiling_hanger', position: [w * 0.48, 0, len * 0.44], normal: [0, 1, 0] }
    );
    return;
  }

  // Ground-standing catwalk decks (elevated to dropH)
  const deckY = dropH;
  if (mode === 'industrial_grate_straight_catwalk') {
    b.addSupportLegs(0, 0, deckY - 0.16, w * 0.88, len * 0.84, 0.08, 'darkMetal', 0);
    b.addBox(0, deckY - 0.08, 0, w, 0.16, len, { materialRole: 'frame', layer: 'body' });
    b.addBox(0, deckY - 0.006, 0, w * 0.88, 0.02, len * 0.96, { materialRole: 'darkMetal', layer: 'detail' });
    if (railSide === 'both' || railSide === 'left') aceAddRailBarZ(b, -w * 0.47, deckY, -len * 0.5, len * 0.5, railH, 'darkMetal', 'warningYellow');
    if (railSide === 'both' || railSide === 'right') aceAddRailBarZ(b, w * 0.47, deckY, -len * 0.5, len * 0.5, railH, 'darkMetal', 'warningYellow');
    meta.snapAnchors.push(
      { id: 'catwalk_end_north', socketType: 'walkway_edge', position: [0, deckY, -len * 0.5], normal: [0, 0, -1] },
      { id: 'catwalk_end_south', socketType: 'walkway_edge', position: [0, deckY, len * 0.5], normal: [0, 0, 1] },
      { id: 'catwalk_base_center', socketType: 'column_base', position: [0, 0, 0], normal: [0, 1, 0] },
      { id: 'catwalk_deck_center', socketType: 'floor_surface', position: [0, deckY, 0], normal: [0, 1, 0] }
    );
    return;
  }

  const armSpan = clamp(Math.max(w * 2.2, len * 0.72), 2.2, 5.2);
  if (mode === 'catwalk_t_intersection_bridge') {
    b.addSupportLegs(0, 0, deckY - 0.16, w * 0.88, w * 0.88, 0.08, 'darkMetal', 0);
    b.addBox(0, deckY - 0.08, 0, armSpan, 0.16, w, { materialRole: 'frame', layer: 'body' });
    b.addBox(0, deckY - 0.08, -armSpan * 0.25, w, 0.16, armSpan * 0.5, { materialRole: 'frame', layer: 'body' });
    aceAddRailBarX(b, -armSpan * 0.5, armSpan * 0.5, deckY, w * 0.47, railH, 'darkMetal', 'warningYellow');
    aceAddRailBarX(b, -armSpan * 0.5, -w * 0.48, deckY, -w * 0.47, railH, 'darkMetal', 'warningYellow');
    aceAddRailBarX(b, w * 0.48, armSpan * 0.5, deckY, -w * 0.47, railH, 'darkMetal', 'warningYellow');
    aceAddRailBarZ(b, -w * 0.47, deckY, -armSpan * 0.5, -w * 0.48, railH, 'darkMetal', 'warningYellow');
    aceAddRailBarZ(b, w * 0.47, deckY, -armSpan * 0.5, -w * 0.48, railH, 'darkMetal', 'warningYellow');
    meta.snapAnchors.push(
      { id: 'catwalk_end_north', socketType: 'walkway_edge', position: [0, deckY, -armSpan * 0.5], normal: [0, 0, -1] },
      { id: 'catwalk_end_west', socketType: 'walkway_edge', position: [-armSpan * 0.5, deckY, 0], normal: [-1, 0, 0] },
      { id: 'catwalk_end_east', socketType: 'walkway_edge', position: [armSpan * 0.5, deckY, 0], normal: [1, 0, 0] },
      { id: 'catwalk_deck_center', socketType: 'floor_surface', position: [0, deckY, 0], normal: [0, 1, 0] }
    );
    return;
  }

  if (mode === 'catwalk_fourway_cross_hub') {
    b.addSupportLegs(0, 0, deckY - 0.16, w * 0.88, w * 0.88, 0.085, 'darkMetal', 0);
    b.addBox(0, deckY - 0.08, 0, armSpan, 0.16, w, { materialRole: 'frame', layer: 'body' });
    b.addBox(0, deckY - 0.08, 0, w, 0.16, armSpan, { materialRole: 'frame', layer: 'body' });
    for (const side of [-1, 1]) {
      aceAddRailBarZ(b, side * w * 0.47, deckY, -armSpan * 0.5, -w * 0.48, railH, 'darkMetal', 'warningYellow');
      aceAddRailBarZ(b, side * w * 0.47, deckY, w * 0.48, armSpan * 0.5, railH, 'darkMetal', 'warningYellow');
      aceAddRailBarX(b, -armSpan * 0.5, -w * 0.48, deckY, side * w * 0.47, railH, 'darkMetal', 'warningYellow');
      aceAddRailBarX(b, w * 0.48, armSpan * 0.5, deckY, side * w * 0.47, railH, 'darkMetal', 'warningYellow');
    }
    meta.snapAnchors.push(
      { id: 'catwalk_end_north', socketType: 'walkway_edge', position: [0, deckY, -armSpan * 0.5], normal: [0, 0, -1] },
      { id: 'catwalk_end_south', socketType: 'walkway_edge', position: [0, deckY, armSpan * 0.5], normal: [0, 0, 1] },
      { id: 'catwalk_end_east', socketType: 'walkway_edge', position: [armSpan * 0.5, deckY, 0], normal: [1, 0, 0] },
      { id: 'catwalk_end_west', socketType: 'walkway_edge', position: [-armSpan * 0.5, deckY, 0], normal: [-1, 0, 0] }
    );
    return;
  }

  // catwalk_l_corner_turn_span
  b.addSupportLegs(0, 0, deckY - 0.16, w * 0.85, w * 0.85, 0.08, 'darkMetal', 0);
  b.addBox(armSpan * 0.25, deckY - 0.08, 0, armSpan * 0.5 + w * 0.5, 0.16, w, { materialRole: 'frame', layer: 'body' });
  b.addBox(0, deckY - 0.08, armSpan * 0.25, w, 0.16, armSpan * 0.5 + w * 0.5, { materialRole: 'frame', layer: 'body' });
  aceAddRailBarZ(b, -w * 0.47, deckY, -w * 0.47, armSpan * 0.5, railH, 'darkMetal', 'warningYellow');
  aceAddRailBarX(b, -w * 0.47, armSpan * 0.5, deckY, -w * 0.47, railH, 'darkMetal', 'warningYellow');
  meta.snapAnchors.push(
    { id: 'catwalk_end_south', socketType: 'walkway_edge', position: [0, deckY, armSpan * 0.5], normal: [0, 0, 1] },
    { id: 'catwalk_end_east', socketType: 'walkway_edge', position: [armSpan * 0.5, deckY, 0], normal: [1, 0, 0] },
    { id: 'catwalk_corner_pivot', socketType: 'column_base', position: [0, 0, 0], normal: [0, 1, 0] },
    { id: 'catwalk_deck_center', socketType: 'floor_surface', position: [0, deckY, 0], normal: [0, 1, 0] }
  );
}

function aceAddEscalatorTruss(b, cx, w, h, len, opt = {}) {
  const isFlat = Boolean(opt.isFlat);
  const steps = isFlat ? 14 : Math.max(10, Math.round(h * 4.5));
  const treadRole = opt.treadRole || 'darkMetal';
  const bodyRole = opt.bodyRole || 'chrome';
  const trimRole = opt.trimRole || 'warningYellow';
  const glassSides = opt.glassSides !== false;
  const lit = opt.lit !== false;

  // Under-truss sloped beam + bottom/top comb landing decks
  b.addBox(cx, 0.09, len * 0.42, w, 0.18, 0.72, { materialRole: bodyRole, layer: 'body' });
  b.addBox(cx, h - 0.09, -len * 0.42, w, 0.18, 0.72, { materialRole: bodyRole, layer: 'body' });
  if (h > 0.4) {
    b.addSupportLegs(cx, 0, h - 0.18, w * 0.84, 0.52, 0.09, 'frame', -len * 0.42);
  }
  const slopeAngleDeg = isFlat ? 0 : (Math.atan2(h, len * 0.76) * 180) / Math.PI;
  const diagLen = Math.hypot(h, len * 0.76);
  b.addBox(cx, h * 0.45 + 0.08, 0, w * 0.94, 0.24, diagLen, { materialRole: bodyRole, layer: 'body', rotXDeg: -slopeAngleDeg });

  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) / steps;
    const sy = isFlat ? 0.16 : h * t;
    const sz = len * 0.36 - t * (len * 0.72);
    b.addBox(cx, sy - 0.015, sz, w * 0.8, 0.036, (len * 0.72) / steps * 0.95, { materialRole: treadRole, layer: 'detail' });
    if (i % 2 === 0) {
      b.addBox(cx, sy + 0.005, sz + 0.04, w * 0.76, 0.01, 0.025, { materialRole: trimRole, layer: 'detail' });
    }
  }

  for (const side of [-1, 1]) {
    const bx = cx + side * (w * 0.47);
    if (glassSides) {
      b.addBox(bx, h * 0.5 + 0.48, 0, 0.022, 0.88, diagLen * 0.92, { materialRole: 'glass', layer: 'detail', rotXDeg: -slopeAngleDeg });
    } else {
      b.addBox(bx, h * 0.5 + 0.48, 0, 0.032, 0.88, diagLen * 0.92, { materialRole: bodyRole, layer: 'body', rotXDeg: -slopeAngleDeg });
    }
    b.addBox(bx, h * 0.5 + 0.94, 0, 0.068, 0.055, diagLen + 0.32, { materialRole: 'darkMetal', layer: 'detail', rotXDeg: -slopeAngleDeg });
    b.addCylinder(bx, 0.54, len * 0.47, 0.035, 0.035, 0.72, 8, 'y', 'darkMetal', 'detail');
    b.addCylinder(bx, h + 0.54, -len * 0.47, 0.035, 0.035, 0.72, 8, 'y', 'darkMetal', 'detail');
    b.addBox(bx, 0.58, len * 0.52, 0.04, 0.1, 0.04, { materialRole: lit ? (opt.neon ? 'neonGlow' : 'signalGreen') : 'darkMetal', layer: 'detail' });
  }
}

function aceBuildEscalatorsMovingWalkways(group, cfg, b, mats, meta) {
  const mode = cfg.escalatorStyle || 'glass_mall_single_escalator';
  const w = clamp(cfg.width || 1.4, 1.0, 3.6);
  const h = clamp(cfg.height || 3.4, 0.9, 5.4);
  const len = clamp(cfg.length || 6.4, 3.2, 9.6);
  const lit = cfg.lampLit !== false;
  meta.interaction = { interactable: true, actionType: 'ride_escalator' };

  if (mode === 'dual_parallel_mall_escalators') {
    const laneW = clamp(w * 0.46, 0.95, 1.55);
    aceAddEscalatorTruss(b, -w * 0.26, laneW, h, len, { bodyRole: 'chrome', glassSides: true, lit });
    aceAddEscalatorTruss(b, w * 0.26, laneW, h, len, { bodyRole: 'chrome', glassSides: true, lit });
    meta.snapAnchors.push(
      { id: 'escalator_left_entry', socketType: 'walkway_edge', position: [-w * 0.26, 0, len * 0.5], normal: [0, 0, 1] },
      { id: 'escalator_right_entry', socketType: 'walkway_edge', position: [w * 0.26, 0, len * 0.5], normal: [0, 0, 1] },
      { id: 'escalator_left_exit', socketType: 'walkway_edge', position: [-w * 0.26, h, -len * 0.5], normal: [0, 0, -1] },
      { id: 'escalator_right_exit', socketType: 'walkway_edge', position: [w * 0.26, h, -len * 0.5], normal: [0, 0, -1] }
    );
    return;
  }

  if (mode === 'crisscross_atrium_escalators') {
    const laneW = clamp(w * 0.44, 0.95, 1.45);
    aceAddEscalatorTruss(b, -w * 0.26, laneW, h, len, { bodyRole: 'chrome', glassSides: true, lit });
    // Reverse criss-cross X lane rising +z to -z vs -z to +z cleanly
    b.addBox(w * 0.26, 0.09, -len * 0.42, laneW, 0.18, 0.72, { materialRole: 'chrome', layer: 'body' });
    b.addBox(w * 0.26, h - 0.09, len * 0.42, laneW, 0.18, 0.72, { materialRole: 'chrome', layer: 'body' });
    b.addSupportLegs(w * 0.26, 0, h - 0.18, laneW * 0.84, 0.52, 0.09, 'frame', len * 0.42);
    const diagLen = Math.hypot(h, len * 0.76);
    const ang = (Math.atan2(h, len * 0.76) * 180) / Math.PI;
    b.addBox(w * 0.26, h * 0.45 + 0.08, 0, laneW * 0.94, 0.24, diagLen, { materialRole: 'chrome', layer: 'body', rotXDeg: ang });
    b.addBox(w * 0.26, h * 0.5 + 0.94, 0, laneW * 0.92, 0.05, diagLen + 0.3, { materialRole: 'darkMetal', layer: 'detail', rotXDeg: ang });
    meta.snapAnchors.push(
      { id: 'escalator_bottom_entry', socketType: 'walkway_edge', position: [-w * 0.26, 0, len * 0.5], normal: [0, 0, 1] },
      { id: 'escalator_top_exit', socketType: 'walkway_edge', position: [-w * 0.26, h, -len * 0.5], normal: [0, 0, -1] },
      { id: 'escalator_cross_entry', socketType: 'walkway_edge', position: [w * 0.26, 0, -len * 0.5], normal: [0, 0, -1] },
      { id: 'escalator_cross_exit', socketType: 'walkway_edge', position: [w * 0.26, h, len * 0.5], normal: [0, 0, 1] }
    );
    return;
  }

  const isFlat = mode === 'airport_flat_moving_walkway';
  const effH = isFlat ? 0.22 : h;
  aceAddEscalatorTruss(b, 0, w, effH, len, {
    isFlat,
    bodyRole: mode === 'heavy_subway_stainless_escalator' ? 'frame' : 'chrome',
    glassSides: mode !== 'heavy_subway_stainless_escalator',
    neon: mode === 'neon_trimmed_modern_escalator',
    lit
  });
  meta.snapAnchors.push(
    { id: 'escalator_bottom_entry', socketType: 'walkway_edge', position: [0, 0, len * 0.5], normal: [0, 0, 1] },
    { id: 'escalator_top_exit', socketType: 'walkway_edge', position: [0, isFlat ? 0 : effH, -len * 0.5], normal: [0, 0, -1] },
    { id: 'escalator_left_rail', socketType: 'handrail_join', position: [-w * 0.47, isFlat ? 0 : effH, -len * 0.5], normal: [-1, 0, 0] },
    { id: 'escalator_right_rail', socketType: 'handrail_join', position: [w * 0.47, isFlat ? 0 : effH, -len * 0.5], normal: [1, 0, 0] }
  );
}

function aceBuildElevatorsAndLiftShafts(group, cfg, b, mats, meta) {
  const mode = cfg.elevatorStyle || 'panoramic_glass_atrium_elevator';
  const w = clamp(cfg.width || 2.1, 1.2, 3.6);
  const h = clamp(cfg.height || 3.4, 1.6, 6.4);
  const d = clamp(cfg.depth || 2.1, 1.2, 3.4);
  const openAmt = clamp(cfg.doorOpenAmount ?? 0.35, 0, 1);
  const lit = cfg.lampLit !== false;
  meta.interaction = { interactable: true, actionType: 'call_elevator' };

  if (mode === 'elevator_shaft_machine_cap') {
    b.addBox(0, h * 0.5, 0, w, h, d, { materialRole: 'concrete', layer: 'body' });
    b.addBox(0, h + 0.08, 0, w + 0.14, 0.16, d + 0.14, { materialRole: 'frame', layer: 'detail' });
    b.addCylinder(0, h * 0.5 + 0.12, 0, 0.24, 0.24, 0.44, 10, 'x', 'chrome', 'detail');
    b.addLouverGrille(0, h * 0.5, d * 0.506, w * 0.62, h * 0.46, 5, 'z', 'darkMetal', 'detail');
    meta.snapAnchors.push(
      { id: 'shaft_stack_bottom', socketType: 'shaft_vertical', position: [0, 0, 0], normal: [0, -1, 0] },
      { id: 'shaft_stack_top', socketType: 'shaft_vertical', position: [0, h, 0], normal: [0, 1, 0] },
      { id: 'wall_join_left', socketType: 'wall_edge', position: [-w * 0.5, 0, 0], normal: [-1, 0, 0] },
      { id: 'wall_join_right', socketType: 'wall_edge', position: [w * 0.5, 0, 0], normal: [1, 0, 0] }
    );
    return;
  }

  if (mode === 'hydraulic_scissor_platform_lift') {
    b.addBox(0, 0.04, 0, w * 0.94, 0.08, d * 0.94, { materialRole: 'darkMetal', layer: 'body' });
    // Crisscross hydraulic scissor arms
    for (const sx of [-w * 0.38, w * 0.38]) {
      b.addPipeSegment(sx, 0.08, -d * 0.36, sx, h * 0.65, d * 0.36, 0.028, 6, 'safetyRed', 'body');
      b.addPipeSegment(sx, 0.08, d * 0.36, sx, h * 0.65, -d * 0.36, 0.028, 6, 'safetyRed', 'body');
    }
    const deckY = h * 0.65;
    b.addBox(0, deckY, 0, w, 0.1, d, { materialRole: 'frame', layer: 'body' });
    aceAddRailBarZ(b, -w * 0.47, deckY + 0.05, -d * 0.47, d * 0.47, 1.0, 'darkMetal', 'warningYellow');
    aceAddRailBarZ(b, w * 0.47, deckY + 0.05, -d * 0.47, d * 0.47, 1.0, 'darkMetal', 'warningYellow');
    meta.snapAnchors.push(
      { id: 'elevator_lobby_entry', socketType: 'door_entry', position: [0, deckY, d * 0.5], normal: [0, 0, 1] },
      { id: 'shaft_stack_bottom', socketType: 'shaft_vertical', position: [0, 0, 0], normal: [0, -1, 0] },
      { id: 'wall_join_left', socketType: 'wall_edge', position: [-w * 0.5, 0, 0], normal: [-1, 0, 0] },
      { id: 'wall_join_right', socketType: 'wall_edge', position: [w * 0.5, 0, 0], normal: [1, 0, 0] }
    );
    return;
  }

  if (mode === 'pneumatic_glass_tube_home_lift') {
    const r = Math.min(w, d) * 0.45;
    b.addCylinder(0, 0.04, 0, r * 1.06, r * 1.08, 0.08, 16, 'y', 'chrome', 'body');
    b.addCylinder(0, h - 0.06, 0, r * 1.06, r * 1.06, 0.12, 16, 'y', 'chrome', 'body');
    b.addCylinder(0, h * 0.5, 0, r, r, h - 0.14, 16, 'y', 'glass', 'detail');
    // Internal traveling cab suspended mid-shaft
    const cabY = h * 0.48;
    b.addCylinder(0, cabY - 0.5, 0, r * 0.84, r * 0.84, 0.08, 14, 'y', 'wood', 'body');
    b.addCylinder(0, cabY + 0.5, 0, r * 0.84, r * 0.84, 0.08, 14, 'y', lit ? 'lampGlow' : 'chrome', 'detail');
    meta.snapAnchors.push(
      { id: 'elevator_lobby_entry', socketType: 'door_entry', position: [0, 0, r], normal: [0, 0, 1] },
      { id: 'shaft_stack_bottom', socketType: 'shaft_vertical', position: [0, 0, 0], normal: [0, -1, 0] },
      { id: 'shaft_stack_top', socketType: 'shaft_vertical', position: [0, h, 0], normal: [0, 1, 0] },
      { id: 'wall_join_left', socketType: 'wall_edge', position: [-r, 0, 0], normal: [-1, 0, 0] }
    );
    return;
  }

  // Hoistway frame + open doorway front + parted doors + internal elevator cab
  const isGlassShaft = mode === 'panoramic_glass_atrium_elevator';
  const isFreight = mode === 'industrial_cargo_freight_elevator';
  const isVintage = mode === 'vintage_brass_scissor_gate_lift';
  const frameRole = isVintage ? 'darkMetal' : isFreight ? 'warningYellow' : isGlassShaft ? 'chrome' : 'primary';

  // 4 structural hoistway corner columns + top collar
  b.addSupportLegs(0, 0, h - 0.16, w * 0.92, d * 0.92, 0.12, frameRole, 0);
  b.addBox(0, h - 0.08, 0, w, 0.16, d, { materialRole: frameRole, layer: 'body' });
  b.addBox(0, 0.03, 0, w * 0.96, 0.06, d * 0.96, { materialRole: 'darkMetal', layer: 'body' });

  // Shaft back & side walls (glass for panoramic atrium, solid for office/freight/hospital)
  const wallRole = isGlassShaft ? 'glass' : isVintage ? 'glass' : 'secondary';
  b.addBox(0, h * 0.5, -d * 0.47, w * 0.86, h * 0.88, 0.04, { materialRole: wallRole, layer: isGlassShaft ? 'detail' : 'body' });
  b.addBox(-w * 0.47, h * 0.5, 0, 0.04, h * 0.88, d * 0.86, { materialRole: wallRole, layer: isGlassShaft ? 'detail' : 'body' });
  b.addBox(w * 0.47, h * 0.5, 0, 0.04, h * 0.88, d * 0.86, { materialRole: wallRole, layer: isGlassShaft ? 'detail' : 'body' });

  // Front doorway lintel & side jambs around parted doors
  const doorW = w * 0.62;
  const doorH = Math.min(2.25, h * 0.72);
  b.addBox(-w * 0.42, h * 0.5, d * 0.47, w * 0.16, h * 0.9, 0.06, { materialRole: 'frame', layer: 'body' });
  b.addBox(w * 0.42, h * 0.5, d * 0.47, w * 0.16, h * 0.9, 0.06, { materialRole: 'frame', layer: 'body' });
  b.addBox(0, doorH + (h - doorH) * 0.5, d * 0.47, w * 0.72, Math.max(0.24, h - doorH), 0.06, { materialRole: 'frame', layer: 'body' });

  // Bi-parting elevator doors + glass vision windows
  const slideOffset = openAmt * (doorW * 0.24);
  const panelW = doorW * 0.48;
  const panelRole = isVintage ? 'brass' : isFreight ? 'warningYellow' : 'chrome';
  for (const side of [-1, 1]) {
    const px = side * (panelW * 0.5 + slideOffset);
    b.addBox(px, doorH * 0.5, d * 0.45, panelW, doorH * 0.96, 0.032, { materialRole: panelRole, layer: 'detail' });
    b.addBox(px, doorH * 0.62, d * 0.468, panelW * 0.42, doorH * 0.34, 0.014, { materialRole: 'glass', layer: 'detail' });
  }

  // Visible interior cab floor + illuminated ceiling panel + wall display
  b.addBox(0, 0.09, -0.04, w * 0.76, 0.04, d * 0.76, { materialRole: 'wood', layer: 'detail' });
  b.addBox(0, doorH - 0.1, -0.04, w * 0.74, 0.04, d * 0.74, { materialRole: lit ? 'lampGlow' : 'chrome', layer: 'detail' });
  objCreateScreenPlane(group, 'elevator_floor', 0.22, 0.12, '#ffaa2b', cfg.condition, cfg.seed, {
    x: 0,
    y: doorH + 0.14,
    z: d * 0.506
  });
  objCreateSignPlane(group, isFreight ? 'Freight Lift' : isVintage ? 'Floors 1-8' : 'Elevator', 0.42, 0.1, '#1e2530', '#f4f7fa', {
    x: 0,
    y: doorH + 0.3,
    z: d * 0.506,
    lit
  });
  if (lit) {
    meta.lightSources.push({ id: 'elevator_cab_light', type: 'point', positionMeters: [0, doorH - 0.16, 0], color: '#fff3d6', intensity: 1.3, rangeMeters: 3.5, enabled: true });
  }
  meta.snapAnchors.push(
    { id: 'elevator_lobby_entry', socketType: 'door_entry', position: [0, 0, d * 0.5], normal: [0, 0, 1] },
    { id: 'shaft_stack_bottom', socketType: 'shaft_vertical', position: [0, 0, 0], normal: [0, -1, 0] },
    { id: 'shaft_stack_top', socketType: 'shaft_vertical', position: [0, h, 0], normal: [0, 1, 0] },
    { id: 'wall_join_left', socketType: 'wall_edge', position: [-w * 0.5, 0, 0], normal: [-1, 0, 0] },
    { id: 'wall_join_right', socketType: 'wall_edge', position: [w * 0.5, 0, 0], normal: [1, 0, 0] }
  );
}

export function registerArchitectureCatwalksElevatorsEscalatorsFamilies() {
  registerObjectFamily({
    id: 'catwalks_and_hanging_walkways',
    categoryId: '31_architecture_structural',
    categories: ['31_architecture_structural', '11_industrial', '26_trades_plumbing_electrical'],
    subcategory: 'Catwalks & Hanging Walkways',
    subcategories: ['Catwalks & Hanging Walkways'],
    label: 'Catwalks & Ceiling-Suspended Walkways',
    description: 'Industrial steel catwalks, ceiling-rod & cable-truss hanging catwalks, hanging glass skybridges, T-junctions, four-way crosses, corner spans, and theater lighting rigs with snapping sockets.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing', 'ceiling_mounted', 'hanging'],
    locationContext: 'both',
    architecturalStyle: 'industrial',
    sizeClass: 'large',
    functionalRole: 'infrastructure',
    environmentTags: ['warehouse', 'atrium', 'mezzanine', 'industrial_interior', 'commercial'],
    tags: ['catwalk', 'hanging_catwalk', 'skybridge', 'walkway', 'ceiling_mounted', 'rigging', 'snap'],
    materialSlots: ['frame', 'chrome', 'brass', 'glass', 'darkMetal', 'warningYellow', 'lampGlow'],
    schema: [
      { group: 'Catwalk Layout', tab: 'structure' },
      {
        key: 'catwalkStyle',
        label: 'Catwalk Style',
        type: 'select',
        tab: 'structure',
        default: 'industrial_grate_straight_catwalk',
        options: [
          ['industrial_grate_straight_catwalk', 'Straight Industrial Steel Catwalk'],
          ['ceiling_suspended_hanging_catwalk', 'Hanging Rod-Suspended Catwalk'],
          ['hanging_cable_truss_catwalk', 'Hanging Cable-Truss Catwalk'],
          ['hanging_glass_atrium_skybridge', 'Hanging Glass Atrium Skybridge'],
          ['catwalk_t_intersection_bridge', 'Catwalk T-Intersection Hub'],
          ['catwalk_fourway_cross_hub', 'Catwalk Four-Way Cross Hub'],
          ['catwalk_l_corner_turn_span', 'Catwalk L-Corner Turn Span'],
          ['theater_hanging_lighting_catwalk', 'Theater Hanging Lighting Catwalk']
        ]
      },
      { key: 'width', label: 'Walkway Width', type: 'range', tab: 'structure', min: 0.9, max: 3.2, step: 0.1, unit: 'm', default: 1.4 },
      { key: 'length', label: 'Span Length', type: 'range', tab: 'structure', min: 1.6, max: 8.0, step: 0.2, unit: 'm', default: 4.0 },
      { key: 'height', label: 'Railing Height', type: 'range', tab: 'details', min: 0.95, max: 2.4, step: 0.05, unit: 'm', default: 1.12 },
      { key: 'dropHeight', label: 'Elevation / Drop Height', type: 'range', tab: 'structure', min: 0.8, max: 4.8, step: 0.1, unit: 'm', default: 2.2 },
      {
        key: 'railSide',
        label: 'Guardrail Side',
        type: 'select',
        tab: 'details',
        default: 'both',
        options: [
          ['both', 'Both Sides'],
          ['left', 'Left Side Only'],
          ['right', 'Right Side Only'],
          ['none', 'Open Deck']
        ]
      },
      { key: 'lampLit', label: 'Under-Deck Lights Lit', type: 'toggle', tab: 'details', default: true }
    ],
    presets: [
      { id: 'steel_grate_straight_catwalk', label: 'Straight Industrial Steel Catwalk', attachmentProfile: 'ground_standing', locationContext: 'both', paletteFamily: 'industrial_alley', params: { catwalkStyle: 'industrial_grate_straight_catwalk', width: 1.3, length: 4.2, dropHeight: 2.8, height: 1.12 } },
      { id: 'hanging_rod_suspended_catwalk', label: 'Hanging Rod-Suspended Catwalk', attachmentProfile: 'ceiling_mounted', locationContext: 'interior', paletteFamily: 'industrial_alley', params: { catwalkStyle: 'ceiling_suspended_hanging_catwalk', width: 1.35, length: 4.4, dropHeight: 2.4, height: 1.12, lampLit: true } },
      { id: 'hanging_cable_truss_catwalk', label: 'Hanging Cable-Truss Catwalk', attachmentProfile: 'hanging', locationContext: 'both', paletteFamily: 'industrial_alley', params: { catwalkStyle: 'hanging_cable_truss_catwalk', width: 1.4, length: 4.8, dropHeight: 2.6, height: 1.12, lampLit: true } },
      { id: 'hanging_glass_skybridge', label: 'Hanging Glass Atrium Skybridge', attachmentProfile: 'ceiling_mounted', locationContext: 'interior', paletteFamily: 'clean_medical_office', glassColor: '#ccf0ff', params: { catwalkStyle: 'hanging_glass_atrium_skybridge', width: 1.8, length: 5.2, dropHeight: 2.5, height: 1.15, lampLit: true } },
      { id: 'catwalk_t_intersection_hub', label: 'Catwalk T-Intersection Hub', attachmentProfile: 'ground_standing', locationContext: 'both', paletteFamily: 'industrial_alley', params: { catwalkStyle: 'catwalk_t_intersection_bridge', width: 1.3, length: 4.2, dropHeight: 2.8, height: 1.12 } },
      { id: 'catwalk_cross_fourway_hub', label: 'Catwalk Four-Way Cross Hub', attachmentProfile: 'ground_standing', locationContext: 'both', paletteFamily: 'industrial_alley', params: { catwalkStyle: 'catwalk_fourway_cross_hub', width: 1.3, length: 4.2, dropHeight: 2.8, height: 1.12 } },
      { id: 'catwalk_l_corner_turn', label: 'Catwalk L-Corner Turn Span', attachmentProfile: 'ground_standing', locationContext: 'both', paletteFamily: 'industrial_alley', params: { catwalkStyle: 'catwalk_l_corner_turn_span', width: 1.3, length: 3.6, dropHeight: 2.8, height: 1.12 } },
      { id: 'theater_rigging_lighting_catwalk', label: 'Theater Hanging Lighting Catwalk', attachmentProfile: 'hanging', locationContext: 'interior', paletteFamily: 'modern_corporate', params: { catwalkStyle: 'theater_hanging_lighting_catwalk', width: 1.5, length: 4.8, dropHeight: 2.6, height: 1.1, lampLit: true } }
    ],
    buildGeometry: aceBuildCatwalksAndHangingWalkways
  });

  registerObjectFamily({
    id: 'escalators_moving_walkways',
    categoryId: '31_architecture_structural',
    categories: ['31_architecture_structural', '25_malls_libraries', '06_transit'],
    subcategory: 'Escalators & Moving Walkways',
    subcategories: ['Escalators & Moving Walkways'],
    label: 'Escalators & Moving Walkways',
    description: 'Glass mall escalators, dual parallel lanes, heavy subway stainless escalators, criss-cross atrium spans, airport flat walkways, inclined retail ramps, and neon modern escalators.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing'],
    locationContext: 'both',
    architecturalStyle: 'modern',
    sizeClass: 'large',
    functionalRole: 'transit',
    environmentTags: ['mall', 'atrium', 'subway_station', 'commercial', 'lobby'],
    tags: ['escalator', 'moving_walkway', 'travellator', 'mall', 'transit', 'glass_escalator', 'snap'],
    materialSlots: ['frame', 'chrome', 'glass', 'darkMetal', 'warningYellow', 'signalGreen', 'neonGlow'],
    schema: [
      { group: 'Escalator Dimensions', tab: 'structure' },
      {
        key: 'escalatorStyle',
        label: 'Escalator Type',
        type: 'select',
        tab: 'structure',
        default: 'glass_mall_single_escalator',
        options: [
          ['glass_mall_single_escalator', 'Glass Mall Single Escalator'],
          ['dual_parallel_mall_escalators', 'Dual Parallel Up/Down Escalators'],
          ['heavy_subway_stainless_escalator', 'Heavy Subway Stainless Escalator'],
          ['crisscross_atrium_escalators', 'Criss-Cross Atrium Escalators'],
          ['airport_flat_moving_walkway', 'Airport Flat Moving Walkway'],
          ['inclined_retail_cart_travellator', 'Inclined Retail Cart Travellator'],
          ['neon_trimmed_modern_escalator', 'Illuminated Futuristic Escalator'],
          ['compact_mezzanine_short_escalator', 'Compact Mezzanine Short Escalator']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 1.0, max: 3.6, step: 0.1, unit: 'm', default: 1.4 },
      { key: 'height', label: 'Rise Height', type: 'range', tab: 'structure', min: 0.9, max: 5.4, step: 0.1, unit: 'm', default: 3.4 },
      { key: 'length', label: 'Horizontal Span', type: 'range', tab: 'structure', min: 3.2, max: 9.6, step: 0.2, unit: 'm', default: 6.4 },
      { key: 'lampLit', label: 'Step & Entry Lights Lit', type: 'toggle', tab: 'details', default: true }
    ],
    presets: [
      { id: 'glass_mall_escalator_single', label: 'Glass Mall Single Escalator', locationContext: 'interior', paletteFamily: 'clean_medical_office', glassColor: '#ccf0ff', params: { escalatorStyle: 'glass_mall_single_escalator', width: 1.35, height: 3.4, length: 6.4, lampLit: true } },
      { id: 'dual_parallel_up_down_escalator', label: 'Dual Parallel Up/Down Escalators', locationContext: 'interior', paletteFamily: 'clean_medical_office', glassColor: '#ccf0ff', params: { escalatorStyle: 'dual_parallel_mall_escalators', width: 2.75, height: 3.6, length: 6.8, lampLit: true } },
      { id: 'heavy_subway_stainless_escalator', label: 'Heavy Subway Stainless Escalator', locationContext: 'both', paletteFamily: 'industrial_alley', params: { escalatorStyle: 'heavy_subway_stainless_escalator', width: 1.5, height: 4.0, length: 7.4, lampLit: true } },
      { id: 'crisscross_atrium_escalator', label: 'Criss-Cross Atrium Escalators', locationContext: 'interior', paletteFamily: 'modern_corporate', glassColor: '#ccf0ff', params: { escalatorStyle: 'crisscross_atrium_escalators', width: 2.75, height: 3.6, length: 6.8, lampLit: true } },
      { id: 'airport_flat_moving_walkway', label: 'Airport Flat Moving Walkway', locationContext: 'interior', paletteFamily: 'clean_medical_office', glassColor: '#ccf0ff', params: { escalatorStyle: 'airport_flat_moving_walkway', width: 1.65, height: 0.9, length: 8.4, lampLit: true } },
      { id: 'inclined_retail_cart_ramp', label: 'Inclined Retail Cart Travellator', locationContext: 'interior', paletteFamily: 'modern_corporate', glassColor: '#ccf0ff', params: { escalatorStyle: 'inclined_retail_cart_travellator', width: 1.6, height: 2.4, length: 7.6, lampLit: true } },
      { id: 'illuminated_futuristic_escalator', label: 'Illuminated Futuristic Escalator', locationContext: 'interior', paletteFamily: 'retro_arcade_90s_bright', emissiveColor: '#3af2ff', glassColor: '#b3ebff', params: { escalatorStyle: 'neon_trimmed_modern_escalator', width: 1.45, height: 3.5, length: 6.6, lampLit: true } },
      { id: 'compact_mezzanine_short_escalator', label: 'Compact Mezzanine Short Escalator', locationContext: 'interior', paletteFamily: 'clean_medical_office', glassColor: '#ccf0ff', params: { escalatorStyle: 'compact_mezzanine_short_escalator', width: 1.25, height: 2.2, length: 4.6, lampLit: true } }
    ],
    buildGeometry: aceBuildEscalatorsMovingWalkways
  });

  registerObjectFamily({
    id: 'elevators_and_lift_shafts',
    categoryId: '31_architecture_structural',
    categories: ['31_architecture_structural', 'office_public_interiors', '25_malls_libraries'],
    subcategory: 'Elevators & Lift Shafts',
    subcategories: ['Elevators & Lift Shafts'],
    label: 'Elevators, Hoistways & Lift Shafts',
    description: 'Panoramic glass atrium elevators, office passenger shafts, industrial freight lifts, vintage brass scissor lifts, hospital stretchers, glass tube lifts, penthouses, and hydraulic lifts.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing'],
    locationContext: 'both',
    architecturalStyle: 'modern',
    sizeClass: 'large',
    functionalRole: 'transit',
    environmentTags: ['atrium', 'mall', 'office', 'warehouse', 'clinic', 'lobby', 'rooftop'],
    tags: ['elevator', 'lift', 'hoistway', 'glass_elevator', 'freight_elevator', 'scissor_lift', 'snap'],
    materialSlots: ['primary', 'secondary', 'frame', 'wood', 'concrete', 'glass', 'chrome', 'brass', 'darkMetal', 'safetyRed', 'warningYellow', 'lampGlow'],
    schema: [
      { group: 'Elevator Shaft Dimensions', tab: 'structure' },
      {
        key: 'elevatorStyle',
        label: 'Elevator Type',
        type: 'select',
        tab: 'structure',
        default: 'panoramic_glass_atrium_elevator',
        options: [
          ['panoramic_glass_atrium_elevator', 'Panoramic Glass Atrium Elevator'],
          ['modern_office_elevator_cab_shaft', 'Modern Office Passenger Elevator'],
          ['industrial_cargo_freight_elevator', 'Heavy Industrial Freight Elevator'],
          ['vintage_brass_scissor_gate_lift', 'Vintage Brass Scissor-Gate Lift'],
          ['hospital_stretcher_service_elevator', 'Hospital Stretcher Service Elevator'],
          ['pneumatic_glass_tube_home_lift', 'Residential Glass Tube Home Lift'],
          ['elevator_shaft_machine_cap', 'Rooftop Elevator Machine Penthouse'],
          ['hydraulic_scissor_platform_lift', 'Open Hydraulic Scissor Lift']
        ]
      },
      { key: 'width', label: 'Shaft Width', type: 'range', tab: 'structure', min: 1.2, max: 3.6, step: 0.1, unit: 'm', default: 2.1 },
      { key: 'height', label: 'Shaft Height', type: 'range', tab: 'structure', min: 1.6, max: 6.4, step: 0.2, unit: 'm', default: 3.4 },
      { key: 'depth', label: 'Shaft Depth', type: 'range', tab: 'structure', min: 1.2, max: 3.4, step: 0.1, unit: 'm', default: 2.1 },
      { key: 'doorOpenAmount', label: 'Door Open Amount', type: 'range', tab: 'details', min: 0.0, max: 1.0, step: 0.05, unit: '', default: 0.35 },
      { key: 'lampLit', label: 'Cab & Floor Lights Lit', type: 'toggle', tab: 'details', default: true }
    ],
    presets: [
      { id: 'panoramic_glass_atrium_elevator', label: 'Panoramic Glass Atrium Elevator', locationContext: 'interior', paletteFamily: 'clean_medical_office', glassColor: '#ccf0ff', params: { elevatorStyle: 'panoramic_glass_atrium_elevator', width: 2.2, height: 3.8, depth: 2.2, doorOpenAmount: 0.45, lampLit: true } },
      { id: 'modern_office_elevator_cab_shaft', label: 'Modern Office Passenger Elevator', locationContext: 'interior', paletteFamily: 'modern_corporate', params: { elevatorStyle: 'modern_office_elevator_cab_shaft', width: 2.1, height: 3.4, depth: 2.0, doorOpenAmount: 0.4, lampLit: true } },
      { id: 'heavy_industrial_freight_elevator', label: 'Heavy Industrial Freight Elevator', locationContext: 'both', paletteFamily: 'industrial_alley', params: { elevatorStyle: 'industrial_cargo_freight_elevator', width: 3.0, height: 3.8, depth: 2.8, doorOpenAmount: 0.3, lampLit: true } },
      { id: 'vintage_brass_scissor_gate_lift', label: 'Vintage Brass Scissor-Gate Lift', locationContext: 'interior', paletteFamily: 'modern_corporate', params: { elevatorStyle: 'vintage_brass_scissor_gate_lift', width: 1.9, height: 3.4, depth: 1.9, doorOpenAmount: 0.35, lampLit: true } },
      { id: 'hospital_bed_service_elevator', label: 'Hospital Stretcher Service Elevator', locationContext: 'interior', paletteFamily: 'clean_medical_office', params: { elevatorStyle: 'hospital_stretcher_service_elevator', width: 2.4, height: 3.4, depth: 3.0, doorOpenAmount: 0.5, lampLit: true } },
      { id: 'residential_home_glass_tube_lift', label: 'Residential Glass Tube Home Lift', locationContext: 'interior', paletteFamily: 'clean_medical_office', glassColor: '#d9f4ff', params: { elevatorStyle: 'pneumatic_glass_tube_home_lift', width: 1.4, height: 3.4, depth: 1.4, lampLit: true } },
      { id: 'rooftop_elevator_machine_penthouse', label: 'Rooftop Elevator Machine Penthouse', locationContext: 'exterior', paletteFamily: 'industrial_alley', params: { elevatorStyle: 'elevator_shaft_machine_cap', width: 2.4, height: 2.2, depth: 2.4 } },
      { id: 'open_hydraulic_scissor_platform_lift', label: 'Open Hydraulic Scissor Lift', locationContext: 'both', paletteFamily: 'industrial_alley', params: { elevatorStyle: 'hydraulic_scissor_platform_lift', width: 1.6, height: 2.2, depth: 1.8 } }
    ],
    buildGeometry: aceBuildElevatorsAndLiftShafts
  });
}

import { clamp } from '../utils.js';
import { registerObjectFamily } from '../core/registry.js';

function driPushDoorAnchors(meta, w, h, d) {
  meta.snapAnchors.push(
    { id: 'wall_edge_left', socketType: 'wall_edge', position: [-w * 0.5, h * 0.5, 0], normal: [-1, 0, 0] },
    { id: 'wall_edge_right', socketType: 'wall_edge', position: [w * 0.5, h * 0.5, 0], normal: [1, 0, 0] },
    { id: 'wall_edge_left_base', socketType: 'wall_base_corner', position: [-w * 0.5, 0, 0], normal: [-1, 0, 0] },
    { id: 'wall_edge_right_base', socketType: 'wall_base_corner', position: [w * 0.5, 0, 0], normal: [1, 0, 0] },
    { id: 'wall_top_stack', socketType: 'wall_stack', position: [0, h, 0], normal: [0, 1, 0] },
    { id: 'wall_bottom_stack', socketType: 'wall_stack', position: [0, 0, 0], normal: [0, -1, 0] },
    { id: 'wall_face_front', socketType: 'wall_mount_surface', position: [0, h * 0.5, d * 0.5], normal: [0, 0, 1] },
    { id: 'doorway_threshold', socketType: 'door_entry', position: [0, 0, 0], normal: [0, 0, 1] }
  );
}

function driAddHingedBox(b, hingeX, hingeZ, side, openAngleDeg, lx, ly, lz, bw, bh, bd, opts) {
  const dir = side === 'right' ? -1 : 1;
  const rad = (openAngleDeg * Math.PI) / 180;
  const signedLx = dir * lx;
  const rotY = -dir * openAngleDeg;
  const wx = hingeX + signedLx * Math.cos(rad) + lz * Math.sin(rad) * -dir;
  const wz = hingeZ + lx * Math.sin(rad) + lz * Math.cos(rad);
  b.addBox(wx, ly, wz, bw, bh, bd, { ...opts, rotYDeg: rotY });
}

function driAddFrameSurround(b, w, h, d, options = {}) {
  const jambW = options.jambW || 0.075;
  const jambRole = options.jambRole || 'wood';
  const trimRole = options.trimRole || 'whiteTrim';
  const sillRole = options.sillRole || 'darkMetal';
  const headH = options.headH || jambW;
  const transomH = options.includeTransom ? Math.min(0.42, Math.max(0.24, h * 0.16)) : 0;
  const clearTopY = h - transomH - headH;

  // Left & right structural casing jambs
  b.addBox(-w * 0.5 + jambW * 0.5, h * 0.5, 0, jambW, h, d, { materialRole: jambRole, layer: 'body' });
  b.addBox(w * 0.5 - jambW * 0.5, h * 0.5, 0, jambW, h, d, { materialRole: jambRole, layer: 'body' });
  // Decorative outer trim molding
  b.addBox(-w * 0.5 + jambW * 0.5, h * 0.5, 0, jambW + 0.03, h, d + 0.032, { materialRole: trimRole, layer: 'detail' });
  b.addBox(w * 0.5 - jambW * 0.5, h * 0.5, 0, jambW + 0.03, h, d + 0.032, { materialRole: trimRole, layer: 'detail' });

  // Head lintel above door opening & threshold sill
  const openW = Math.max(0.4, w - jambW * 2);
  b.addBox(0, h - headH * 0.5, 0, w + 0.04, headH + 0.02, d + 0.04, { materialRole: trimRole, layer: 'body' });
  b.addBox(0, 0.015, 0.01, openW + 0.04, 0.03, d + 0.04, { materialRole: sillRole, layer: 'detail' });

  if (options.includeTransom && transomH > 0.15) {
    // Divider transom bar & recessed glazed transom panes
    b.addBox(0, clearTopY + headH * 0.5, 0, openW, headH * 0.85, d + 0.02, { materialRole: jambRole, layer: 'detail' });
    b.addBox(0, clearTopY + headH + (transomH - headH) * 0.5, 0, openW - 0.04, Math.max(0.08, transomH - headH - 0.02), 0.018, { materialRole: 'glass', layer: 'detail' });
    const mullions = options.transomMullions || 2;
    for (let i = 1; i <= mullions; i++) {
      const mx = -openW * 0.5 + (i / (mullions + 1)) * openW;
      b.addBox(mx, clearTopY + headH + (transomH - headH) * 0.5, 0, 0.025, Math.max(0.08, transomH - headH), 0.035, { materialRole: trimRole, layer: 'detail' });
    }
  }

  return {
    openW,
    clearTopY,
    sillTop: 0.03,
    jambW
  };
}

function driAddHingeKnuckles(b, hingeX, hingeZ, clearTopY, role = 'brass') {
  for (const frac of [0.16, 0.5, 0.84]) {
    b.addCylinder(hingeX, clearTopY * frac, hingeZ, 0.012, 0.012, 0.085, 8, 'y', role, 'detail', 0);
  }
}

function driBuildResidentialFrontEntryDoors(group, cfg, b, mats, meta) {
  const style = cfg.doorStyle || 'craftsman_wood_front_door';
  const w = clamp(cfg.width || 1.22, 0.9, 2.6);
  const h = clamp(cfg.height || 2.32, 2.0, 3.2);
  const d = clamp(cfg.depth || 0.2, 0.12, 0.42);
  const openDeg = clamp(cfg.openAngleDeg ?? 18, 0, 105);
  const hasTransom = cfg.includeTransom !== false;
  const lampLit = cfg.lampLit === true;
  meta.interaction = { interactable: true, actionType: 'hinged_entry_door', openAngleDeg: openDeg };

  if (style === 'victorian_arched_double_entry_door') {
    const frame = driAddFrameSurround(b, w, h, d, {
      jambW: 0.095,
      jambRole: 'wood',
      trimRole: 'primary',
      sillRole: 'stone',
      includeTransom: true,
      transomMullions: 3
    });
    // Fluted Victorian pilasters & ornamental keystone arch header
    for (const sx of [-1, 1]) {
      const px = sx * (w * 0.5 - 0.045);
      b.addBox(px, frame.clearTopY * 0.5, d * 0.5 + 0.018, 0.075, frame.clearTopY - 0.08, 0.03, { materialRole: 'wood', layer: 'detail' });
      b.addBox(px, frame.clearTopY - 0.04, d * 0.5 + 0.025, 0.11, 0.08, 0.045, { materialRole: 'accent', layer: 'detail' });
    }
    b.addTrapezoidBox(0, h + 0.04, d * 0.2, w + 0.14, 0.12, d + 0.08, 0.86, 0.92, { materialRole: 'primary', layer: 'detail' });

    const leafW = (frame.openW - 0.012) * 0.5;
    const leafH = frame.clearTopY - frame.sillTop - 0.01;
    const hingeZ = d * 0.25;
    for (const side of ['left', 'right']) {
      const hx = side === 'left' ? -frame.openW * 0.5 : frame.openW * 0.5;
      driAddHingeKnuckles(b, hx, hingeZ, frame.clearTopY, 'brass');
      // Perimeter stiles & rails so upper glazed window is truly hollow/see-through
      driAddHingedBox(b, hx, hingeZ, side, openDeg, leafW * 0.5, frame.sillTop + leafH * 0.26, 0, leafW, leafH * 0.52, 0.052, { materialRole: 'wood', layer: 'body' });
      driAddHingedBox(b, hx, hingeZ, side, openDeg, leafW * 0.5, frame.sillTop + leafH * 0.92, 0, leafW, leafH * 0.16, 0.052, { materialRole: 'wood', layer: 'body' });
      driAddHingedBox(b, hx, hingeZ, side, openDeg, 0.055, frame.sillTop + leafH * 0.68, 0, 0.11, leafH * 0.34, 0.052, { materialRole: 'wood', layer: 'body' });
      driAddHingedBox(b, hx, hingeZ, side, openDeg, leafW - 0.055, frame.sillTop + leafH * 0.68, 0, 0.11, leafH * 0.34, 0.052, { materialRole: 'wood', layer: 'body' });
      driAddHingedBox(b, hx, hingeZ, side, openDeg, leafW * 0.5, frame.sillTop + leafH * 0.68, 0, Math.max(0.08, leafW - 0.2), leafH * 0.34, 0.016, { materialRole: 'glass', layer: 'detail' });
      // Brass lion knocker & recessed lower oval moldings
      driAddHingedBox(b, hx, hingeZ, side, openDeg, leafW * 0.5, frame.sillTop + leafH * 0.26, 0.032, leafW * 0.64, leafH * 0.32, 0.018, { materialRole: 'secondary', layer: 'detail' });
      driAddHingedBox(b, hx, hingeZ, side, openDeg, leafW * 0.72, frame.sillTop + leafH * 0.45, 0.04, 0.04, 0.09, 0.025, { materialRole: 'brass', layer: 'detail' });
      driAddHingedBox(b, hx, hingeZ, side, openDeg, leafW * 0.55, frame.sillTop + leafH * 0.68, 0.036, 0.06, 0.06, 0.02, { materialRole: 'brass', layer: 'detail' });
    }
    driPushDoorAnchors(meta, w, h, d);
    return;
  }

  if (style === 'colonial_six_panel_sidelights_door') {
    const sideW = Math.max(0.2, w * 0.19);
    const doorOpenW = Math.max(0.74, w - sideW * 2 - 0.18);
    const clearH = hasTransom ? h - 0.36 : h - 0.12;
    const mullionX = doorOpenW * 0.5 + 0.035;

    // Outer jambs, interior sidelight mullions, crown cornice & classical pediment
    b.addBox(-w * 0.5 + 0.04, h * 0.5, 0, 0.08, h, d, { materialRole: 'whiteTrim', layer: 'body' });
    b.addBox(w * 0.5 - 0.04, h * 0.5, 0, 0.08, h, d, { materialRole: 'whiteTrim', layer: 'body' });
    b.addBox(-mullionX, clearH * 0.5, 0, 0.07, clearH, d, { materialRole: 'whiteTrim', layer: 'body' });
    b.addBox(mullionX, clearH * 0.5, 0, 0.07, clearH, d, { materialRole: 'whiteTrim', layer: 'body' });
    b.addBox(0, h - 0.07, 0, w + 0.08, 0.14, d + 0.06, { materialRole: 'whiteTrim', layer: 'body' });
    b.addTrapezoidBox(0, h + 0.09, d * 0.12, w + 0.18, 0.18, d + 0.1, 0.18, 0.25, { materialRole: 'whiteTrim', layer: 'detail' });
    b.addBox(0, 0.015, 0.01, w - 0.12, 0.03, d + 0.04, { materialRole: 'stone', layer: 'detail' });

    // Flanking divided-lite translucent glass sidelights over knee panels
    for (const sx of [-1, 1]) {
      const cx = sx * (mullionX + 0.035 + sideW * 0.5);
      b.addBox(cx, 0.36, 0, sideW, 0.72, 0.055, { materialRole: 'whiteTrim', layer: 'body' });
      b.addBox(cx, 0.36, 0.025, sideW * 0.65, 0.46, 0.02, { materialRole: 'secondary', layer: 'detail' });
      b.addBox(cx, 0.72 + (clearH - 0.72) * 0.5, 0, sideW - 0.02, clearH - 0.76, 0.018, { materialRole: 'glass', layer: 'detail' });
      for (let r = 1; r <= 3; r++) {
        const barY = 0.72 + (r / 4) * (clearH - 0.72);
        b.addBox(cx, barY, 0, sideW, 0.022, 0.036, { materialRole: 'whiteTrim', layer: 'detail' });
      }
    }

    if (hasTransom) {
      b.addBox(0, clearH + 0.03, 0, w - 0.14, 0.06, d + 0.02, { materialRole: 'whiteTrim', layer: 'detail' });
      b.addBox(0, clearH + 0.19, 0, w - 0.2, 0.24, 0.018, { materialRole: 'glass', layer: 'detail' });
    }

    // Central 6-panel hinged Colonial door
    const leafW = doorOpenW - 0.012;
    const leafH = clearH - 0.04;
    const hx = -doorOpenW * 0.5;
    const hz = d * 0.25;
    driAddHingeKnuckles(b, hx, hz, clearH, 'brass');
    driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, 0.03 + leafH * 0.5, 0, leafW, leafH, 0.052, { materialRole: 'primary', layer: 'body' });
    for (const py of [0.24, 0.56, 0.82]) {
      for (const px of [0.3, 0.7]) {
        driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * px, 0.03 + leafH * py, 0.028, leafW * 0.3, leafH * (py > 0.7 ? 0.15 : 0.24), 0.016, { materialRole: 'accent', layer: 'detail' });
      }
    }
    driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, 0.03 + leafH * 0.38, 0.032, 0.2, 0.055, 0.018, { materialRole: 'brass', layer: 'detail' });
    driAddHingedBox(b, hx, hz, 'left', openDeg, leafW - 0.08, 0.98, 0.045, 0.05, 0.05, 0.05, { materialRole: 'brass', layer: 'detail' });
    driPushDoorAnchors(meta, w, h, d);
    return;
  }

  // Remaining 5 single-leaf styles use a shared frame surround
  const frame = driAddFrameSurround(b, w, h, d, {
    jambW: style === 'modern_pivot_slat_entry_door' ? 0.065 : 0.08,
    jambRole: style === 'modern_pivot_slat_entry_door' ? 'darkMetal' : 'wood',
    trimRole: style === 'farmhouse_crossbuck_porch_door' || style === 'midcentury_starburst_front_door' ? 'whiteTrim' : (style === 'modern_pivot_slat_entry_door' ? 'frame' : 'wood'),
    sillRole: 'darkMetal',
    includeTransom: hasTransom && style !== 'modern_pivot_slat_entry_door'
  });

  const leafW = frame.openW - 0.012;
  const leafH = frame.clearTopY - frame.sillTop - 0.01;
  const hx = -frame.openW * 0.5;
  const hz = d * 0.25;

  if (style === 'craftsman_wood_front_door') {
    driAddHingeKnuckles(b, hx, hz, frame.clearTopY, 'brass');
    const splitY = frame.sillTop + leafH * 0.65;
    // Lower solid paneled leaf + upper stiles flanking 3 recessed vertical glass lites
    driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, frame.sillTop + leafH * 0.325, 0, leafW, leafH * 0.65, 0.054, { materialRole: 'wood', layer: 'body' });
    driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, frame.sillTop + leafH * 0.93, 0, leafW, leafH * 0.14, 0.054, { materialRole: 'wood', layer: 'body' });
    driAddHingedBox(b, hx, hz, 'left', openDeg, 0.065, splitY + leafH * 0.11, 0, 0.13, leafH * 0.22, 0.054, { materialRole: 'wood', layer: 'body' });
    driAddHingedBox(b, hx, hz, 'left', openDeg, leafW - 0.065, splitY + leafH * 0.11, 0, 0.13, leafH * 0.22, 0.054, { materialRole: 'wood', layer: 'body' });
    driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, splitY + leafH * 0.11, 0, Math.max(0.2, leafW - 0.26), leafH * 0.21, 0.018, { materialRole: 'glass', layer: 'detail' });
    for (const mx of [0.36, 0.64]) {
      driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * mx, splitY + leafH * 0.11, 0, 0.032, leafH * 0.22, 0.045, { materialRole: 'wood', layer: 'detail' });
    }
    // Craftsman projecting dentil shelf + dentil blocks
    driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, splitY + 0.02, 0.052, leafW * 0.84, 0.045, 0.075, { materialRole: 'wood', layer: 'detail' });
    for (let i = 0; i < 4; i++) {
      driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * (0.2 + i * 0.2), splitY - 0.02, 0.042, 0.045, 0.045, 0.045, { materialRole: 'wood', layer: 'detail' });
    }
    // Vertical Craftsman panels + brass kickplate + handleset
    for (const px of [0.22, 0.5, 0.78]) {
      driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * px, frame.sillTop + leafH * 0.34, 0.028, leafW * 0.2, leafH * 0.44, 0.018, { materialRole: 'secondary', layer: 'detail' });
    }
    driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, frame.sillTop + 0.09, 0.029, leafW * 0.92, 0.16, 0.01, { materialRole: 'brass', layer: 'detail' });
    driAddHingedBox(b, hx, hz, 'left', openDeg, leafW - 0.085, 0.98, 0.044, 0.042, 0.19, 0.038, { materialRole: 'brass', layer: 'detail' });
  } else if (style === 'modern_pivot_slat_entry_door') {
    const pivotInset = leafW * 0.18;
    const pivotHx = hx + pivotInset;
    b.addCylinder(pivotHx, frame.sillTop + 0.015, hz, 0.026, 0.026, 0.03, 12, 'y', 'chrome', 'detail', 0);
    b.addCylinder(pivotHx, frame.clearTopY - 0.015, hz, 0.026, 0.026, 0.03, 12, 'y', 'chrome', 'detail', 0);

    // Offset pivot leaf spanning [-pivotInset .. leafW - pivotInset]
    const centerLx = leafW * 0.5 - pivotInset;
    driAddHingedBox(b, pivotHx, hz, 'left', openDeg, centerLx, frame.sillTop + leafH * 0.5, 0, leafW, leafH, 0.068, { materialRole: 'darkMetal', layer: 'body' });
    const slatCount = Math.max(5, Math.round(leafW * 9));
    for (let s = 0; s < slatCount; s++) {
      const lx = -pivotInset + 0.05 + (s / Math.max(1, slatCount - 1)) * (leafW - 0.1);
      driAddHingedBox(b, pivotHx, hz, 'left', openDeg, lx, frame.sillTop + leafH * 0.5, 0, 0.046, leafH - 0.06, 0.082, { materialRole: 'wood', layer: 'detail' });
    }
    // Tall brushed chrome ladder pull bar on both faces & vertical frosted glass sidelight slot
    driAddHingedBox(b, pivotHx, hz, 'left', openDeg, centerLx + leafW * 0.34, frame.sillTop + leafH * 0.5, 0.065, 0.03, leafH * 0.68, 0.028, { materialRole: 'chrome', layer: 'detail' });
    driAddHingedBox(b, pivotHx, hz, 'left', openDeg, centerLx + leafW * 0.34, frame.sillTop + leafH * 0.5, -0.065, 0.03, leafH * 0.68, 0.028, { materialRole: 'chrome', layer: 'detail' });
  } else if (style === 'dutch_split_cottage_door') {
    driAddHingeKnuckles(b, hx, hz, frame.clearTopY, 'darkMetal');
    const lowerDeg = openDeg * 0.25;
    const upperDeg = clamp(openDeg + 22, 0, 110);
    const halfH = leafH * 0.49;

    // Lower stable half with plank detail & horizontal shelf ledge
    driAddHingedBox(b, hx, hz, 'left', lowerDeg, leafW * 0.5, frame.sillTop + halfH * 0.5, 0, leafW, halfH, 0.055, { materialRole: 'primary', layer: 'body' });
    driAddHingedBox(b, hx, hz, 'left', lowerDeg, leafW * 0.5, frame.sillTop + halfH * 0.5, 0.028, leafW * 0.72, halfH * 0.66, 0.016, { materialRole: 'secondary', layer: 'detail' });
    driAddHingedBox(b, hx, hz, 'left', lowerDeg, leafW * 0.5, frame.sillTop + halfH + 0.015, 0.02, leafW + 0.01, 0.032, 0.14, { materialRole: 'wood', layer: 'detail' });
    driAddHingedBox(b, hx, hz, 'left', lowerDeg, leafW - 0.08, frame.sillTop + halfH - 0.12, 0.042, 0.04, 0.04, 0.04, { materialRole: 'brass', layer: 'detail' });

    // Upper Dutch glazed sash swinging independently further open
    const upY = frame.sillTop + halfH + 0.04 + halfH * 0.5;
    driAddHingedBox(b, hx, hz, 'left', upperDeg, leafW * 0.5, upY - halfH * 0.4, 0, leafW, halfH * 0.2, 0.052, { materialRole: 'primary', layer: 'body' });
    driAddHingedBox(b, hx, hz, 'left', upperDeg, leafW * 0.5, upY + halfH * 0.42, 0, leafW, halfH * 0.16, 0.052, { materialRole: 'primary', layer: 'body' });
    driAddHingedBox(b, hx, hz, 'left', upperDeg, 0.06, upY, 0, 0.12, halfH, 0.052, { materialRole: 'primary', layer: 'body' });
    driAddHingedBox(b, hx, hz, 'left', upperDeg, leafW - 0.06, upY, 0, 0.12, halfH, 0.052, { materialRole: 'primary', layer: 'body' });
    driAddHingedBox(b, hx, hz, 'left', upperDeg, leafW * 0.5, upY, 0, Math.max(0.15, leafW - 0.24), halfH * 0.66, 0.016, { materialRole: 'glass', layer: 'detail' });
    driAddHingedBox(b, hx, hz, 'left', upperDeg, leafW * 0.5, upY, 0, 0.025, halfH * 0.68, 0.036, { materialRole: 'whiteTrim', layer: 'detail' });
    driAddHingedBox(b, hx, hz, 'left', upperDeg, leafW * 0.5, upY, 0, leafW * 0.72, 0.025, 0.036, { materialRole: 'whiteTrim', layer: 'detail' });
  } else if (style === 'farmhouse_crossbuck_porch_door') {
    driAddHingeKnuckles(b, hx, hz, frame.clearTopY, 'darkMetal');
    const midY = frame.sillTop + leafH * 0.54;
    driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, frame.sillTop + leafH * 0.27, 0, leafW, leafH * 0.54, 0.054, { materialRole: 'whiteTrim', layer: 'body' });
    driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, frame.sillTop + leafH * 0.93, 0, leafW, leafH * 0.14, 0.054, { materialRole: 'whiteTrim', layer: 'body' });
    driAddHingedBox(b, hx, hz, 'left', openDeg, 0.06, midY + leafH * 0.16, 0, 0.12, leafH * 0.34, 0.054, { materialRole: 'whiteTrim', layer: 'body' });
    driAddHingedBox(b, hx, hz, 'left', openDeg, leafW - 0.06, midY + leafH * 0.16, 0, 0.12, leafH * 0.34, 0.054, { materialRole: 'whiteTrim', layer: 'body' });
    driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, midY + leafH * 0.16, 0, Math.max(0.2, leafW - 0.24), leafH * 0.33, 0.016, { materialRole: 'glass', layer: 'detail' });
    driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, midY + leafH * 0.16, 0, 0.025, leafH * 0.34, 0.035, { materialRole: 'whiteTrim', layer: 'detail' });
    driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, midY + leafH * 0.16, 0, leafW * 0.72, 0.025, 0.035, { materialRole: 'whiteTrim', layer: 'detail' });
    // Forged strap hinges & X crossbuck rails on lower bay
    for (const hy of [0.22, 0.52]) {
      driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.2, frame.sillTop + leafH * hy, 0.032, leafW * 0.36, 0.045, 0.016, { materialRole: 'darkMetal', layer: 'detail' });
    }
    driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, frame.sillTop + leafH * 0.27, 0.03, leafW * 0.84, 0.065, 0.018, { materialRole: 'wood', layer: 'detail', rotZDeg: 40 });
    driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, frame.sillTop + leafH * 0.27, 0.03, leafW * 0.84, 0.065, 0.018, { materialRole: 'wood', layer: 'detail', rotZDeg: -40 });
    driAddHingedBox(b, hx, hz, 'left', openDeg, leafW - 0.08, 0.96, 0.044, 0.035, 0.18, 0.035, { materialRole: 'darkMetal', layer: 'detail' });
  } else if (style === 'midcentury_starburst_front_door') {
    driAddHingeKnuckles(b, hx, hz, frame.clearTopY, 'brass');
    // Door with 3 staggered mid-century diamond/square vision lites
    driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.32, frame.sillTop + leafH * 0.5, 0, leafW * 0.64, leafH, 0.052, { materialRole: 'accent', layer: 'body' });
    driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.88, frame.sillTop + leafH * 0.5, 0, leafW * 0.24, leafH, 0.052, { materialRole: 'accent', layer: 'body' });
    for (const [ry, fy] of [[0.2, 0.18], [0.46, 0.44], [0.72, 0.7]]) {
      driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.7, frame.sillTop + leafH * fy, 0, leafW * 0.18, leafH * 0.14, 0.018, { materialRole: 'glass', layer: 'detail' });
      driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.7, frame.sillTop + leafH * (ry + 0.095), 0, leafW * 0.2, 0.045, 0.058, { materialRole: 'whiteTrim', layer: 'detail' });
    }
    driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.7, frame.sillTop + leafH * 0.08, 0, leafW * 0.2, leafH * 0.16, 0.052, { materialRole: 'accent', layer: 'body' });
    driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.7, frame.sillTop + leafH * 0.91, 0, leafW * 0.2, leafH * 0.18, 0.052, { materialRole: 'accent', layer: 'body' });
    // Center brass starburst escutcheon + globe doorknob
    driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.44, frame.sillTop + leafH * 0.46, 0.032, 0.14, 0.14, 0.016, { materialRole: 'brass', layer: 'detail', rotZDeg: 45 });
    driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.44, frame.sillTop + leafH * 0.46, 0.048, 0.055, 0.055, 0.05, { materialRole: 'brass', layer: 'detail' });
  } else {
    // screen_storm_combo_entry_door: inner wood door + outer aluminum-framed glazed storm door ahead of it
    driAddHingeKnuckles(b, hx, hz - 0.05, frame.clearTopY, 'brass');
    driAddHingedBox(b, hx, hz - 0.05, 'left', Math.max(0, openDeg * 0.35), leafW * 0.5, frame.sillTop + leafH * 0.5, 0, leafW, leafH, 0.05, { materialRole: 'wood', layer: 'body' });
    driAddHingedBox(b, hx, hz - 0.05, 'left', Math.max(0, openDeg * 0.35), leafW * 0.5, frame.sillTop + leafH * 0.72, 0.028, leafW * 0.65, leafH * 0.32, 0.016, { materialRole: 'secondary', layer: 'detail' });
    driAddHingedBox(b, hx, hz - 0.05, 'left', Math.max(0, openDeg * 0.35), leafW - 0.08, 0.98, 0.045, 0.045, 0.045, 0.045, { materialRole: 'brass', layer: 'detail' });

    const stormDeg = clamp(openDeg + 20, 12, 108);
    const stormHz = d * 0.42;
    driAddHingedBox(b, hx, stormHz, 'left', stormDeg, 0.04, frame.sillTop + leafH * 0.5, 0, 0.08, leafH, 0.032, { materialRole: 'chrome', layer: 'body' });
    driAddHingedBox(b, hx, stormHz, 'left', stormDeg, leafW - 0.04, frame.sillTop + leafH * 0.5, 0, 0.08, leafH, 0.032, { materialRole: 'chrome', layer: 'body' });
    driAddHingedBox(b, hx, stormHz, 'left', stormDeg, leafW * 0.5, frame.sillTop + 0.16, 0, leafW, 0.32, 0.032, { materialRole: 'chrome', layer: 'body' });
    driAddHingedBox(b, hx, stormHz, 'left', stormDeg, leafW * 0.5, frame.sillTop + leafH - 0.05, 0, leafW, 0.1, 0.032, { materialRole: 'chrome', layer: 'body' });
    driAddHingedBox(b, hx, stormHz, 'left', stormDeg, leafW * 0.5, frame.sillTop + leafH * 0.52, 0, Math.max(0.2, leafW - 0.16), leafH * 0.28, 0.012, { materialRole: 'glass', layer: 'detail' });
    driAddHingedBox(b, hx, stormHz, 'left', stormDeg, leafW * 0.5, frame.sillTop + leafH * 0.81, 0, Math.max(0.2, leafW - 0.16), leafH * 0.28, 0.012, { materialRole: 'glass', layer: 'detail' });
    driAddHingedBox(b, hx, stormHz, 'left', stormDeg, leafW - 0.06, 1.0, 0.025, 0.032, 0.12, 0.03, { materialRole: 'darkMetal', layer: 'detail' });
    // Pneumatic storm door closer bar near bottom
    driAddHingedBox(b, hx, stormHz, 'left', stormDeg, 0.22, 0.24, -0.03, 0.34, 0.03, 0.03, { materialRole: 'chrome', layer: 'detail' });
  }

  if (lampLit) {
    // Exterior coach porch sconce on right jamb
    const sconceX = w * 0.5 + 0.08;
    b.addBox(sconceX, Math.min(h - 0.2, 1.72), d * 0.5 + 0.05, 0.09, 0.2, 0.09, { materialRole: 'darkMetal', layer: 'detail' });
    b.addBox(sconceX, Math.min(h - 0.2, 1.72), d * 0.5 + 0.07, 0.06, 0.13, 0.06, { materialRole: 'lampGlow', layer: 'detail' });
    meta.lightSources.push({
      id: 'entry_porch_sconce',
      position: [sconceX, Math.min(h - 0.2, 1.72), d * 0.5 + 0.12],
      color: '#ffe2ad',
      intensity: 0.75,
      range: 4.5,
      enabled: true
    });
  }

  driPushDoorAnchors(meta, w, h, d);
}

function driBuildInteriorRoomSpecialtyDoors(group, cfg, b, mats, meta) {
  const style = cfg.doorStyle || 'classic_interior_bedroom_door';
  const w = clamp(cfg.width || 1.12, 0.85, 2.6);
  const h = clamp(cfg.height || 2.22, 1.95, 3.0);
  const d = clamp(cfg.depth || 0.16, 0.1, 0.35);
  const openAmt = clamp(cfg.openAmount ?? 0.25, 0, 1);
  meta.interaction = { interactable: true, actionType: 'interior_door', openAmount: openAmt };

  if (style === 'sliding_rustic_barn_door') {
    const openW = Math.max(0.75, w * 0.52);
    const doorH = h - 0.24;
    // Partial wall backing casing on left + hollow doorway frame on right + exposed iron overhead barn track
    b.addBox(-w * 0.26, h * 0.5, 0, w * 0.48, h, d, { materialRole: 'primary', layer: 'body' });
    b.addBox(w * 0.5 - 0.04, h * 0.5, 0, 0.08, h, d, { materialRole: 'wood', layer: 'body' });
    b.addBox(w * 0.24, h - 0.08, 0, w * 0.52, 0.16, d, { materialRole: 'wood', layer: 'body' });
    b.addBox(0, h - 0.14, d * 0.5 + 0.035, w * 0.96, 0.045, 0.025, { materialRole: 'darkMetal', layer: 'detail' });

    // Sliding reclaimed wood Z-brace barn door leaf shifted right->left by openAmt
    const leafX = (w * 0.22) - openAmt * (w * 0.45);
    const leafZ = d * 0.5 + 0.065;
    b.addBox(leafX, doorH * 0.5, leafZ, openW, doorH, 0.052, { materialRole: 'wood', layer: 'body' });
    b.addBox(leafX - openW * 0.42, doorH * 0.5, leafZ + 0.028, 0.09, doorH, 0.018, { materialRole: 'secondary', layer: 'detail' });
    b.addBox(leafX + openW * 0.42, doorH * 0.5, leafZ + 0.028, 0.09, doorH, 0.018, { materialRole: 'secondary', layer: 'detail' });
    b.addBox(leafX, doorH * 0.5, leafZ + 0.028, openW * 0.9, 0.09, 0.018, { materialRole: 'secondary', layer: 'detail', rotZDeg: 54 });
    // Forged steel hanger straps + overhead spoked track wheels
    for (const sx of [-1, 1]) {
      const rx = leafX + sx * (openW * 0.34);
      b.addBox(rx, doorH - 0.02, leafZ + 0.032, 0.045, 0.26, 0.016, { materialRole: 'darkMetal', layer: 'detail' });
      b.addCylinder(rx, h - 0.11, leafZ - 0.015, 0.052, 0.052, 0.022, 14, 'z', 'darkMetal', 'detail', 0);
    }
    b.addBox(leafX - openW * 0.36, 1.0, leafZ + 0.045, 0.032, 0.22, 0.038, { materialRole: 'darkMetal', layer: 'detail' });
    driPushDoorAnchors(meta, w, h, d);
    return;
  }

  if (style === 'pocket_recessed_sliding_door') {
    const cassetteW = w * 0.52;
    const openW = w - cassetteW - 0.07;
    const doorH = h - 0.14;
    // Right-hand hollow cassette wall housing + left jamb + lintel header
    b.addBox(w * 0.5 - cassetteW * 0.5, h * 0.5, d * 0.36, cassetteW, h, d * 0.28, { materialRole: 'primary', layer: 'body' });
    b.addBox(w * 0.5 - cassetteW * 0.5, h * 0.5, -d * 0.36, cassetteW, h, d * 0.28, { materialRole: 'primary', layer: 'body' });
    b.addBox(w * 0.5 - 0.03, h * 0.5, 0, 0.06, h, d, { materialRole: 'whiteTrim', layer: 'body' });
    b.addBox(-w * 0.5 + 0.035, h * 0.5, 0, 0.07, h, d, { materialRole: 'whiteTrim', layer: 'body' });
    b.addBox(-w * 0.5 + openW * 0.5 + 0.035, h - 0.07, 0, openW + 0.07, 0.14, d + 0.02, { materialRole: 'whiteTrim', layer: 'body' });
    b.addBox(0, h - 0.15, 0, openW, 0.03, 0.04, { materialRole: 'chrome', layer: 'detail' });

    // Sliding oak pocket door gliding into cassette cavity as openAmt increases
    const doorCenter = (-w * 0.5 + 0.07 + openW * 0.5) + openAmt * (openW * 0.88);
    b.addBox(doorCenter, doorH * 0.5, 0, openW, doorH, 0.044, { materialRole: 'wood', layer: 'body' });
    b.addBox(doorCenter - openW * 0.45, 0.96, 0, 0.03, 0.14, 0.052, { materialRole: 'brass', layer: 'detail' });
    driPushDoorAnchors(meta, w, h, d);
    return;
  }

  if (style === 'japanese_shoji_sliding_door') {
    const openW = w - 0.14;
    const panelW = openW * 0.54;
    const panelH = h - 0.16;
    b.addBox(-w * 0.5 + 0.035, h * 0.5, 0, 0.07, h, d, { materialRole: 'wood', layer: 'body' });
    b.addBox(w * 0.5 - 0.035, h * 0.5, 0, 0.07, h, d, { materialRole: 'wood', layer: 'body' });
    b.addBox(0, h - 0.05, 0, w, 0.1, d + 0.02, { materialRole: 'wood', layer: 'body' });
    b.addBox(0, 0.02, 0, w, 0.04, d + 0.02, { materialRole: 'wood', layer: 'detail' });

    const shift = openAmt * Math.min(panelW * 0.72, (openW - panelW) + 0.25);
    for (let idx = 0; idx < 2; idx++) {
      const px = (idx === 0 ? -openW * 0.5 + panelW * 0.5 + shift : openW * 0.5 - panelW * 0.5 - shift * 0.35);
      const pz = idx === 0 ? 0.026 : -0.026;
      // Hollow frame rails around translucent frosted shoji paper
      b.addBox(px - panelW * 0.5 + 0.025, 0.04 + panelH * 0.5, pz, 0.05, panelH, 0.034, { materialRole: 'wood', layer: 'body' });
      b.addBox(px + panelW * 0.5 - 0.025, 0.04 + panelH * 0.5, pz, 0.05, panelH, 0.034, { materialRole: 'wood', layer: 'body' });
      b.addBox(px, 0.16, pz, panelW, 0.24, 0.034, { materialRole: 'wood', layer: 'body' });
      b.addBox(px, 0.04 + panelH - 0.03, pz, panelW, 0.06, 0.034, { materialRole: 'wood', layer: 'body' });
      b.addBox(px, 0.04 + panelH * 0.54, pz, panelW - 0.1, panelH * 0.82, 0.012, { materialRole: 'glass', layer: 'detail' });
      for (let c = 1; c <= 2; c++) {
        b.addBox(px - panelW * 0.5 + (c / 3) * panelW, 0.04 + panelH * 0.54, pz, 0.016, panelH * 0.84, 0.022, { materialRole: 'wood', layer: 'detail' });
      }
      for (let r = 1; r <= 4; r++) {
        b.addBox(px, 0.28 + (r / 5) * (panelH - 0.34), pz, panelW - 0.06, 0.016, 0.022, { materialRole: 'wood', layer: 'detail' });
      }
      b.addBox(px + (idx === 0 ? -panelW * 0.38 : panelW * 0.38), 0.96, pz + 0.02, 0.03, 0.09, 0.014, { materialRole: 'darkMetal', layer: 'detail' });
    }
    driPushDoorAnchors(meta, w, h, d);
    return;
  }

  // Remaining interior door styles share clean cased jamb surround
  const frame = driAddFrameSurround(b, w, h, d, {
    jambW: 0.065,
    jambRole: style === 'secret_bookcase_hidden_door' || style === 'western_swinging_saloon_doors' ? 'wood' : 'whiteTrim',
    trimRole: style === 'secret_bookcase_hidden_door' ? 'wood' : 'whiteTrim',
    sillRole: 'wood',
    includeTransom: false
  });
  const openDeg = openAmt * 95;
  const leafW = frame.openW - 0.01;
  const leafH = frame.clearTopY - frame.sillTop - 0.01;
  const hx = -frame.openW * 0.5;
  const hz = d * 0.22;

  if (style === 'classic_interior_bedroom_door') {
    driAddHingeKnuckles(b, hx, hz, frame.clearTopY, 'chrome');
    driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, frame.sillTop + leafH * 0.5, 0, leafW, leafH, 0.044, { materialRole: 'primary', layer: 'body' });
    for (const py of [0.22, 0.52, 0.8]) {
      for (const px of [0.3, 0.7]) {
        driAddHingedBox(b, hx, hz, 'left', openDeg, leafW * px, frame.sillTop + leafH * py, 0.024, leafW * 0.28, leafH * 0.21, 0.014, { materialRole: 'whiteTrim', layer: 'detail' });
      }
    }
    driAddHingedBox(b, hx, hz, 'left', openDeg, leafW - 0.08, 0.96, 0.038, 0.11, 0.024, 0.036, { materialRole: 'chrome', layer: 'detail' });
  } else if (style === 'french_double_glass_doors') {
    const halfW = (frame.openW - 0.012) * 0.5;
    for (const side of ['left', 'right']) {
      const shx = side === 'left' ? -frame.openW * 0.5 : frame.openW * 0.5;
      driAddHingeKnuckles(b, shx, hz, frame.clearTopY, 'brass');
      // Stiles & rails framing real translucent glass pane
      driAddHingedBox(b, shx, hz, side, openDeg, 0.055, frame.sillTop + leafH * 0.5, 0, 0.11, leafH, 0.046, { materialRole: 'whiteTrim', layer: 'body' });
      driAddHingedBox(b, shx, hz, side, openDeg, halfW - 0.055, frame.sillTop + leafH * 0.5, 0, 0.11, leafH, 0.046, { materialRole: 'whiteTrim', layer: 'body' });
      driAddHingedBox(b, shx, hz, side, openDeg, halfW * 0.5, frame.sillTop + 0.11, 0, halfW, 0.22, 0.046, { materialRole: 'whiteTrim', layer: 'body' });
      driAddHingedBox(b, shx, hz, side, openDeg, halfW * 0.5, frame.sillTop + leafH - 0.06, 0, halfW, 0.12, 0.046, { materialRole: 'whiteTrim', layer: 'body' });
      driAddHingedBox(b, shx, hz, side, openDeg, halfW * 0.5, frame.sillTop + leafH * 0.52, 0, Math.max(0.12, halfW - 0.22), leafH - 0.34, 0.014, { materialRole: 'glass', layer: 'detail' });
      for (let r = 1; r <= 3; r++) {
        driAddHingedBox(b, shx, hz, side, openDeg, halfW * 0.5, frame.sillTop + 0.22 + (r / 4) * (leafH - 0.34), 0, Math.max(0.14, halfW - 0.2), 0.02, 0.028, { materialRole: 'whiteTrim', layer: 'detail' });
      }
      driAddHingedBox(b, shx, hz, side, openDeg, halfW * 0.5, frame.sillTop + leafH * 0.52, 0, 0.02, leafH - 0.32, 0.028, { materialRole: 'whiteTrim', layer: 'detail' });
      driAddHingedBox(b, shx, hz, side, openDeg, halfW - 0.06, 0.96, 0.036, 0.09, 0.024, 0.036, { materialRole: 'brass', layer: 'detail' });
    }
  } else if (style === 'louvered_bifold_closet_doors') {
    const foldDeg = openAmt * 72;
    const panelW = (frame.openW - 0.02) * 0.25;
    const rad = (foldDeg * Math.PI) / 180;
    b.addBox(0, frame.clearTopY - 0.02, 0, frame.openW, 0.035, 0.045, { materialRole: 'darkMetal', layer: 'detail' });
    for (const side of ['left', 'right']) {
      const dir = side === 'left' ? 1 : -1;
      const pivotX = side === 'left' ? -frame.openW * 0.5 : frame.openW * 0.5;
      // First leaf hinges outward; second leaf hinges back toward center at apex
      driAddHingedBox(b, pivotX, hz, side, foldDeg, panelW * 0.5, frame.sillTop + leafH * 0.5, 0, panelW, leafH, 0.036, { materialRole: 'wood', layer: 'body' });
      const apexX = pivotX + dir * panelW * Math.cos(rad);
      const apexZ = hz + panelW * Math.sin(rad);
      const secondCenterX = apexX + dir * (panelW * 0.5) * Math.cos(rad);
      const secondCenterZ = apexZ - (panelW * 0.5) * Math.sin(rad);
      b.addBox(secondCenterX, frame.sillTop + leafH * 0.5, secondCenterZ, panelW, leafH, 0.036, { materialRole: 'wood', layer: 'body', rotYDeg: dir * foldDeg });
      b.addBox(secondCenterX, 1.0, secondCenterZ + 0.03, 0.035, 0.035, 0.035, { materialRole: 'brass', layer: 'detail' });
      for (let s = 0; s < 10; s++) {
        const sy = frame.sillTop + 0.22 + (s / 9) * (leafH - 0.44);
        driAddHingedBox(b, pivotX, hz, side, foldDeg, panelW * 0.5, sy, 0.022, panelW * 0.72, 0.026, 0.014, { materialRole: 'whiteTrim', layer: 'detail', rotXDeg: 20 });
      }
    }
  } else if (style === 'western_swinging_saloon_doors') {
    const batDeg = openAmt * 55;
    const halfW = (frame.openW - 0.04) * 0.5;
    const batH = Math.min(1.05, leafH * 0.48);
    const botY = 0.76;
    for (const side of ['left', 'right']) {
      const shx = side === 'left' ? -frame.openW * 0.5 : frame.openW * 0.5;
      driAddHingeKnuckles(b, shx, 0, botY + batH, 'brass');
      driAddHingedBox(b, shx, 0, side, batDeg, halfW * 0.5, botY + batH * 0.5, 0, halfW, batH, 0.04, { materialRole: 'wood', layer: 'body' });
      driAddHingedBox(b, shx, 0, side, batDeg, halfW * 0.48, botY + batH + 0.04, 0, halfW * 0.78, 0.08, 0.04, { materialRole: 'wood', layer: 'detail' });
      for (let s = 0; s < 8; s++) {
        driAddHingedBox(b, shx, 0, side, batDeg, halfW * 0.5, botY + 0.14 + (s / 7) * (batH - 0.28), 0.024, halfW * 0.72, 0.028, 0.014, { materialRole: 'secondary', layer: 'detail', rotXDeg: 18 });
      }
    }
  } else {
    // secret_bookcase_hidden_door: pivoting mahogany bookcase filled with colorful hardcover books
    const pivotDeg = openAmt * 65;
    const bookColors = ['safetyRed', 'accent', 'brass', 'foliage', 'secondary'];
    driAddHingedBox(b, hx, hz, 'left', pivotDeg, leafW * 0.5, frame.sillTop + leafH * 0.5, -0.11, leafW, leafH, 0.036, { materialRole: 'wood', layer: 'body' });
    driAddHingedBox(b, hx, hz, 'left', pivotDeg, 0.024, frame.sillTop + leafH * 0.5, 0, 0.048, leafH, 0.24, { materialRole: 'wood', layer: 'body' });
    driAddHingedBox(b, hx, hz, 'left', pivotDeg, leafW - 0.024, frame.sillTop + leafH * 0.5, 0, 0.048, leafH, 0.24, { materialRole: 'wood', layer: 'body' });
    for (let s = 0; s < 5; s++) {
      const sy = frame.sillTop + 0.08 + s * ((leafH - 0.18) / 4);
      driAddHingedBox(b, hx, hz, 'left', pivotDeg, leafW * 0.5, sy, 0, leafW - 0.04, 0.034, 0.23, { materialRole: 'wood', layer: 'body' });
      if (s < 4) {
        const books = Math.max(4, Math.round(leafW * 9));
        for (let bk = 0; bk < books; bk++) {
          const bx = 0.09 + (bk / Math.max(1, books - 1)) * (leafW - 0.18);
          const bh = 0.2 + ((bk * 3 + s) % 3) * 0.045;
          driAddHingedBox(b, hx, hz, 'left', pivotDeg, bx, sy + 0.017 + bh * 0.5, 0.02, 0.038, bh, 0.15, {
            materialRole: bookColors[(bk + s) % bookColors.length],
            layer: 'detail'
          });
        }
      }
    }
  }

  driPushDoorAnchors(meta, w, h, d);
}

export function registerDoorsResidentialInteriorFamilies() {
  registerObjectFamily({
    id: 'residential_front_entry_doors',
    categoryId: '31_architecture_structural',
    categories: ['31_architecture_structural', '10_residential', '29_residential_household'],
    subcategory: 'Doors, Gates & Entryways',
    subcategories: ['Doors, Gates & Entryways'],
    label: 'Residential Front Entry & Exterior Doors',
    description: 'Detailed exterior front entry doors with hollow jamb surrounds, translucent glass lites, opening angle control, and snap-ready wall anchors.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing'],
    locationContext: 'both',
    architecturalStyle: 'residential',
    sizeClass: 'medium',
    functionalRole: 'infrastructure',
    environmentTags: ['residential_interior', 'street', 'lobby', 'patio'],
    tags: ['door', 'front_door', 'entryway', 'craftsman', 'victorian', 'dutch_door', 'pivot_door', 'snap'],
    materialSlots: ['primary', 'secondary', 'accent', 'wood', 'glass', 'brass', 'chrome', 'darkMetal', 'whiteTrim', 'stone', 'lampGlow'],
    schema: [
      { group: 'Entry Door Configuration', tab: 'structure' },
      {
        key: 'doorStyle',
        label: 'Entry Door Style',
        type: 'select',
        tab: 'structure',
        default: 'craftsman_wood_front_door',
        options: [
          ['craftsman_wood_front_door', 'Craftsman Oak Front Door'],
          ['victorian_arched_double_entry_door', 'Victorian Double Entry Door'],
          ['colonial_six_panel_sidelights_door', 'Colonial Door With Sidelights'],
          ['modern_pivot_slat_entry_door', 'Modern Pivot Slat Entry Door'],
          ['dutch_split_cottage_door', 'Dutch Split Cottage Door'],
          ['farmhouse_crossbuck_porch_door', 'Farmhouse Crossbuck Porch Door'],
          ['midcentury_starburst_front_door', 'Midcentury Starburst Front Door'],
          ['screen_storm_combo_entry_door', 'Screen & Storm Combo Door']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.9, max: 2.6, step: 0.05, unit: 'm', default: 1.22 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 2.0, max: 3.2, step: 0.05, unit: 'm', default: 2.32 },
      { key: 'depth', label: 'Frame Depth', type: 'range', tab: 'structure', min: 0.12, max: 0.42, step: 0.02, unit: 'm', default: 0.2 },
      { key: 'openAngleDeg', label: 'Open Swing Angle', type: 'range', tab: 'details', min: 0, max: 105, step: 1, unit: 'deg', default: 18 },
      { key: 'includeTransom', label: 'Include Glass Transom', type: 'toggle', tab: 'details', default: true },
      { key: 'lampLit', label: 'Porch Sconce Lit', type: 'toggle', tab: 'details', default: false }
    ],
    presets: [
      { id: 'craftsman_wood_front_door', label: 'Craftsman Wood Front Door', locationContext: 'both', paletteFamily: 'residential', woodColor: '#7b4d2a', secondaryColor: '#5c371c', params: { doorStyle: 'craftsman_wood_front_door', width: 1.22, height: 2.34, openAngleDeg: 18, includeTransom: false } },
      { id: 'victorian_arched_double_entry_door', label: 'Victorian Double Entry Door', locationContext: 'both', paletteFamily: 'heritage_brick', primaryColor: '#4c2620', woodColor: '#5e2c22', params: { doorStyle: 'victorian_arched_double_entry_door', width: 1.85, height: 2.65, openAngleDeg: 22, includeTransom: true, lampLit: true } },
      { id: 'colonial_six_panel_sidelights_door', label: 'Colonial Door With Sidelights', locationContext: 'both', paletteFamily: 'clean_medical_office', primaryColor: '#233c59', whiteTrimColor: '#f1f3f5', params: { doorStyle: 'colonial_six_panel_sidelights_door', width: 1.92, height: 2.52, openAngleDeg: 15, includeTransom: true } },
      { id: 'modern_pivot_slat_entry_door', label: 'Modern Pivot Slat Entry Door', locationContext: 'both', paletteFamily: 'modern_corporate', woodColor: '#694326', darkMetalColor: '#21262c', params: { doorStyle: 'modern_pivot_slat_entry_door', width: 1.56, height: 2.75, depth: 0.26, openAngleDeg: 24, includeTransom: false } },
      { id: 'dutch_split_cottage_door', label: 'Dutch Split Cottage Door', locationContext: 'both', paletteFamily: 'residential', primaryColor: '#5c7c66', secondaryColor: '#46614f', params: { doorStyle: 'dutch_split_cottage_door', width: 1.12, height: 2.24, openAngleDeg: 26, includeTransom: false } },
      { id: 'farmhouse_crossbuck_porch_door', label: 'Farmhouse Crossbuck Porch Door', locationContext: 'both', paletteFamily: 'residential', woodColor: '#986942', whiteTrimColor: '#f2efe9', params: { doorStyle: 'farmhouse_crossbuck_porch_door', width: 1.14, height: 2.28, openAngleDeg: 15, includeTransom: false } },
      { id: 'midcentury_starburst_front_door', label: 'Midcentury Starburst Front Door', locationContext: 'both', paletteFamily: 'vibrant_arcade', accentColor: '#e0692b', whiteTrimColor: '#f3f1ea', params: { doorStyle: 'midcentury_starburst_front_door', width: 1.16, height: 2.26, openAngleDeg: 18, includeTransom: false } },
      { id: 'screen_storm_combo_entry_door', label: 'Screen & Storm Combo Door', locationContext: 'both', paletteFamily: 'residential', woodColor: '#7a4d2b', chromeColor: '#d4dce3', params: { doorStyle: 'screen_storm_combo_entry_door', width: 1.18, height: 2.26, depth: 0.24, openAngleDeg: 28, includeTransom: false } }
    ],
    buildGeometry: driBuildResidentialFrontEntryDoors
  });

  registerObjectFamily({
    id: 'interior_room_specialty_doors',
    categoryId: '31_architecture_structural',
    categories: ['31_architecture_structural', '29_residential_household', 'office_public_interiors'],
    subcategory: 'Doors, Gates & Entryways',
    subcategories: ['Doors, Gates & Entryways'],
    label: 'Interior Room, Sliding & Secret Doors',
    description: 'Interior doors including bedroom panel doors, sliding barn doors, French glass double doors, pocket doors, bi-fold closets, Japanese shoji screens, saloon doors, and secret pivoting bookcases.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing'],
    locationContext: 'interior',
    architecturalStyle: 'residential',
    sizeClass: 'medium',
    functionalRole: 'infrastructure',
    environmentTags: ['residential_interior', 'office', 'lobby', 'living_room', 'bedroom'],
    tags: ['interior_door', 'barn_door', 'french_door', 'pocket_door', 'shoji', 'saloon_door', 'secret_door', 'snap'],
    materialSlots: ['primary', 'secondary', 'accent', 'wood', 'glass', 'brass', 'chrome', 'darkMetal', 'whiteTrim', 'safetyRed', 'foliage'],
    schema: [
      { group: 'Interior Door Parameters', tab: 'structure' },
      {
        key: 'doorStyle',
        label: 'Interior Door Type',
        type: 'select',
        tab: 'structure',
        default: 'classic_interior_bedroom_door',
        options: [
          ['classic_interior_bedroom_door', 'Classic 6-Panel Bedroom Door'],
          ['sliding_rustic_barn_door', 'Sliding Rustic Barn Door'],
          ['french_double_glass_doors', 'French Double Glass Doors'],
          ['pocket_recessed_sliding_door', 'Pocket Recessed Sliding Door'],
          ['louvered_bifold_closet_doors', 'Louvered Bi-Fold Closet Doors'],
          ['japanese_shoji_sliding_door', 'Japanese Shoji Sliding Doors'],
          ['western_swinging_saloon_doors', 'Swinging Cafe Saloon Doors'],
          ['secret_bookcase_hidden_door', 'Secret Pivoting Bookcase Door']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.85, max: 2.6, step: 0.05, unit: 'm', default: 1.12 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 1.95, max: 3.0, step: 0.05, unit: 'm', default: 2.22 },
      { key: 'depth', label: 'Wall Depth', type: 'range', tab: 'structure', min: 0.1, max: 0.35, step: 0.02, unit: 'm', default: 0.16 },
      { key: 'openAmount', label: 'Open Amount', type: 'range', tab: 'details', min: 0, max: 1, step: 0.05, unit: 'ratio', default: 0.25 }
    ],
    presets: [
      { id: 'classic_interior_bedroom_door', label: 'Classic 6-Panel Bedroom Door', locationContext: 'interior', paletteFamily: 'clean_medical_office', primaryColor: '#eff2f5', params: { doorStyle: 'classic_interior_bedroom_door', width: 1.05, height: 2.2, openAmount: 0.2 } },
      { id: 'sliding_rustic_barn_door', label: 'Sliding Rustic Barn Door', locationContext: 'interior', paletteFamily: 'residential', woodColor: '#7a4d2c', primaryColor: '#e6e8ec', params: { doorStyle: 'sliding_rustic_barn_door', width: 2.0, height: 2.36, openAmount: 0.35 } },
      { id: 'french_double_glass_doors', label: 'French Double Glass Doors', locationContext: 'interior', paletteFamily: 'clean_medical_office', whiteTrimColor: '#f3f5f7', glassColor: '#ccebff', params: { doorStyle: 'french_double_glass_doors', width: 1.75, height: 2.34, openAmount: 0.3 } },
      { id: 'pocket_recessed_sliding_door', label: 'Pocket Recessed Sliding Door', locationContext: 'interior', paletteFamily: 'modern_corporate', primaryColor: '#dde2e7', woodColor: '#8d5b32', params: { doorStyle: 'pocket_recessed_sliding_door', width: 1.95, height: 2.28, openAmount: 0.45 } },
      { id: 'louvered_bifold_closet_doors', label: 'Louvered Bi-Fold Closet Doors', locationContext: 'interior', paletteFamily: 'residential', woodColor: '#9b6d42', whiteTrimColor: '#f1efe9', params: { doorStyle: 'louvered_bifold_closet_doors', width: 1.56, height: 2.22, openAmount: 0.35 } },
      { id: 'japanese_shoji_sliding_door', label: 'Japanese Shoji Sliding Doors', locationContext: 'interior', paletteFamily: 'residential', woodColor: '#a67647', glassColor: '#f7f5e8', params: { doorStyle: 'japanese_shoji_sliding_door', width: 1.95, height: 2.24, openAmount: 0.4 } },
      { id: 'western_swinging_saloon_doors', label: 'Swinging Cafe Saloon Doors', locationContext: 'interior', paletteFamily: 'heritage_brick', woodColor: '#754724', secondaryColor: '#5b3419', params: { doorStyle: 'western_swinging_saloon_doors', width: 1.15, height: 2.2, openAmount: 0.3 } },
      { id: 'secret_bookcase_hidden_door', label: 'Secret Pivoting Bookcase Door', locationContext: 'interior', paletteFamily: 'heritage_brick', woodColor: '#5c331c', params: { doorStyle: 'secret_bookcase_hidden_door', width: 1.24, height: 2.32, depth: 0.28, openAmount: 0.45 } }
    ],
    buildGeometry: driBuildInteriorRoomSpecialtyDoors
  });
}

import { clamp } from '../utils.js';
import { registerObjectFamily } from '../core/registry.js';
import { objCreateScreenPlane } from '../geometry/primitives.js';

function dhsPushDoorAnchors(meta, w, h, d) {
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

function dhsAddHingedBox(b, hingeX, hingeZ, side, openAngleDeg, lx, ly, lz, bw, bh, bd, opts) {
  const dir = side === 'right' ? -1 : 1;
  const rad = (openAngleDeg * Math.PI) / 180;
  const signedLx = dir * lx;
  const rotY = -dir * openAngleDeg;
  const wx = hingeX + signedLx * Math.cos(rad) + lz * Math.sin(rad) * -dir;
  const wz = hingeZ + lx * Math.sin(rad) + lz * Math.cos(rad);
  b.addBox(wx, ly, wz, bw, bh, bd, { ...opts, rotYDeg: rotY });
}

function dhsBuildOrnateHistoricFantasyDoors(group, cfg, b, mats, meta) {
  const style = cfg.doorStyle || 'medieval_castle_oak_iron_door';
  const w = clamp(cfg.width || 1.55, 1.0, 3.2);
  const h = clamp(cfg.height || 2.55, 1.8, 3.6);
  const d = clamp(cfg.depth || 0.3, 0.16, 0.55);
  const openDeg = clamp(cfg.openAngleDeg ?? 15, 0, 105);
  meta.interaction = { interactable: true, actionType: 'historic_gate_door', openAngleDeg: openDeg };

  if (style === 'hobbit_round_cottage_door') {
    const r = Math.min(w * 0.42, h * 0.44);
    const cy = r + 0.14;
    // Masonry & timber wall block framing a real octagonal circular opening
    b.addBox(-w * 0.5 + 0.14, h * 0.5, 0, 0.28, h, d, { materialRole: 'stone', layer: 'body' });
    b.addBox(w * 0.5 - 0.14, h * 0.5, 0, 0.28, h, d, { materialRole: 'stone', layer: 'body' });
    b.addBox(0, h - 0.12, 0, w, 0.24, d, { materialRole: 'stone', layer: 'body' });
    b.addBox(0, 0.04, 0.02, w, 0.08, d + 0.06, { materialRole: 'stone', layer: 'detail' });
    // Segmented round brick/timber ring arch around door circle
    const ringSegs = 12;
    for (let i = 0; i < ringSegs; i++) {
      const a = (i / ringSegs) * Math.PI * 2;
      const rx = Math.cos(a) * (r + 0.06);
      const ry = cy + Math.sin(a) * (r + 0.06);
      b.addBox(rx, Math.max(0.08, ry), 0.01, 0.12, 0.18, d + 0.04, {
        materialRole: i % 2 === 0 ? 'brick' : 'wood',
        layer: 'detail',
        rotZDeg: (a * 180) / Math.PI
      });
    }

    // Round wooden cottage door built from vertical planks clipped to circle chord, hinged on left rim
    const hx = -r;
    const hz = d * 0.25;
    const planks = 7;
    const leafW = r * 2;
    for (let p = 0; p < planks; p++) {
      const u = (p + 0.5) / planks * 2 - 1;
      const chordH = Math.max(0.28, 2 * r * Math.sqrt(Math.max(0.05, 1 - u * u)));
      const lx = (u + 1) * r;
      dhsAddHingedBox(b, hx, hz, 'left', openDeg, lx, cy, 0, (leafW / planks) - 0.008, chordH, 0.055, {
        materialRole: 'primary',
        layer: 'body'
      });
    }
    // Iron strap hinges & centered iconic brass knob
    dhsAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.32, cy + r * 0.34, 0.032, leafW * 0.56, 0.055, 0.018, { materialRole: 'darkMetal', layer: 'detail' });
    dhsAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.32, cy - r * 0.34, 0.032, leafW * 0.56, 0.055, 0.018, { materialRole: 'darkMetal', layer: 'detail' });
    dhsAddHingedBox(b, hx, hz, 'left', openDeg, r, cy, 0.048, 0.075, 0.075, 0.055, { materialRole: 'brass', layer: 'detail' });
    dhsPushDoorAnchors(meta, w, h, d);
    return;
  }

  if (style === 'ornate_wrought_iron_estate_gate') {
    const pierW = Math.max(0.22, w * 0.14);
    const openW = Math.max(0.7, w - pierW * 2);
    // Flanking capped masonry estate gate piers
    for (const sx of [-1, 1]) {
      const px = sx * (w * 0.5 - pierW * 0.5);
      b.addBox(px, h * 0.45, 0, pierW, h * 0.9, d, { materialRole: 'brick', layer: 'body' });
      b.addBox(px, h * 0.92, 0, pierW + 0.06, 0.1, d + 0.06, { materialRole: 'stone', layer: 'detail' });
      b.addCylinder(px, h * 0.99, 0, 0.06, 0.09, 0.1, 10, 'y', 'stone', 'detail', 0);
    }

    const leafW = (openW - 0.02) * 0.5;
    const gateH = h * 0.78;
    const hz = 0;
    for (const side of ['left', 'right']) {
      const hx = side === 'left' ? -openW * 0.5 : openW * 0.5;
      dhsAddHingedBox(b, hx, hz, side, openDeg, 0.025, 0.08 + gateH * 0.5, 0, 0.05, gateH, 0.045, { materialRole: 'darkMetal', layer: 'body' });
      dhsAddHingedBox(b, hx, hz, side, openDeg, leafW - 0.025, 0.08 + gateH * 0.5, 0, 0.05, gateH + 0.1, 0.045, { materialRole: 'darkMetal', layer: 'body' });
      dhsAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, 0.14, 0, leafW, 0.05, 0.04, { materialRole: 'darkMetal', layer: 'body' });
      dhsAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, 0.08 + gateH * 0.56, 0, leafW, 0.045, 0.04, { materialRole: 'darkMetal', layer: 'body' });
      const pickets = Math.max(4, Math.round(leafW * 8));
      for (let i = 1; i < pickets; i++) {
        const lx = (i / pickets) * leafW;
        const pH = gateH + (i / pickets) * 0.14;
        dhsAddHingedBox(b, hx, hz, side, openDeg, lx, 0.12 + pH * 0.5, 0, 0.02, pH, 0.02, { materialRole: 'darkMetal', layer: 'detail' });
        dhsAddHingedBox(b, hx, hz, side, openDeg, lx, 0.14 + pH + 0.03, 0, 0.038, 0.06, 0.024, { materialRole: 'brass', layer: 'detail', rotZDeg: 45 });
      }
      // Scrollwork bars across lower belly
      dhsAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, 0.42, 0, leafW * 0.72, 0.025, 0.025, { materialRole: 'brass', layer: 'detail', rotZDeg: 24 });
      dhsAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, 0.42, 0, leafW * 0.72, 0.025, 0.025, { materialRole: 'brass', layer: 'detail', rotZDeg: -24 });
    }
    dhsPushDoorAnchors(meta, w, h, d);
    return;
  }

  // Remaining 6 historic/fantasy portal doors use heavy carved surround jambs + header
  const jambW = style === 'egyptian_temple_stone_portal_door' ? 0.24 : 0.14;
  const openW = Math.max(0.65, w - jambW * 2);
  const jambRole = (style === 'art_deco_brass_lobby_door' || style === 'medieval_castle_oak_iron_door' || style === 'cathedral_gothic_pointed_arch_door' || style === 'egyptian_temple_stone_portal_door')
    ? 'stone'
    : (style === 'speakeasy_peephole_alley_door' ? 'brick' : 'primary');
  const clearH = h - 0.34;
  const hz = d * 0.22;

  b.addBox(-w * 0.5 + jambW * 0.5, h * 0.5, 0, jambW, h, d, { materialRole: jambRole, layer: 'body' });
  b.addBox(w * 0.5 - jambW * 0.5, h * 0.5, 0, jambW, h, d, { materialRole: jambRole, layer: 'body' });
  b.addBox(0, h - 0.17, 0, w, 0.34, d + 0.04, { materialRole: jambRole, layer: 'body' });
  b.addBox(0, 0.02, 0.01, openW + 0.06, 0.04, d + 0.04, { materialRole: 'stone', layer: 'detail' });

  if (style === 'medieval_castle_oak_iron_door') {
    // Voussoir arch keystone crown
    b.addTrapezoidBox(0, h - 0.08, d * 0.38, 0.18, 0.1, 0.24, 0.12, 0.24, { materialRole: 'stone', layer: 'detail' });
    const leafW = (openW - 0.014) * 0.5;
    const leafH = clearH - 0.04;
    for (const side of ['left', 'right']) {
      const hx = side === 'left' ? -openW * 0.5 : openW * 0.5;
      dhsAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, 0.04 + leafH * 0.5, 0, leafW, leafH, 0.065, { materialRole: 'wood', layer: 'body' });
      for (const frac of [0.22, 0.78]) {
        dhsAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.42, 0.04 + leafH * frac, 0.036, leafW * 0.82, 0.065, 0.018, { materialRole: 'darkMetal', layer: 'detail' });
        for (let r = 0; r < 3; r++) {
          dhsAddHingedBox(b, hx, hz, side, openDeg, leafW * (0.16 + r * 0.26), 0.04 + leafH * frac, 0.048, 0.026, 0.026, 0.018, { materialRole: 'chrome', layer: 'detail' });
        }
      }
      dhsAddHingedBox(b, hx, hz, side, openDeg, leafW - 0.1, 1.0, 0.05, 0.085, 0.085, 0.024, { materialRole: 'darkMetal', layer: 'detail' });
    }
  } else if (style === 'cathedral_gothic_pointed_arch_door') {
    b.addTrapezoidBox(0, h + 0.14, 0, w + 0.08, d + 0.06, 0.28, d + 0.06, 0.34, { materialRole: 'stone', layer: 'detail' });
    const leafW = (openW - 0.014) * 0.5;
    const leafH = clearH - 0.04;
    for (const side of ['left', 'right']) {
      const hx = side === 'left' ? -openW * 0.5 : openW * 0.5;
      dhsAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, 0.04 + leafH * 0.34, 0, leafW, leafH * 0.68, 0.065, { materialRole: 'wood', layer: 'body' });
      dhsAddHingedBox(b, hx, hz, side, openDeg, 0.055, 0.04 + leafH * 0.84, 0, 0.11, leafH * 0.32, 0.065, { materialRole: 'wood', layer: 'body' });
      dhsAddHingedBox(b, hx, hz, side, openDeg, leafW - 0.055, 0.04 + leafH * 0.84, 0, 0.11, leafH * 0.32, 0.065, { materialRole: 'wood', layer: 'body' });
      dhsAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, 0.04 + leafH * 0.84, 0, Math.max(0.1, leafW - 0.22), leafH * 0.28, 0.018, { materialRole: 'glass', layer: 'detail' });
      dhsAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, 0.04 + leafH * 0.45, 0.038, leafW * 0.86, 0.05, 0.016, { materialRole: 'brass', layer: 'detail' });
    }
  } else if (style === 'art_deco_brass_lobby_door') {
    b.addBox(0, h + 0.08, 0, w * 0.72, 0.16, d + 0.06, { materialRole: 'stone', layer: 'detail' });
    b.addBox(0, clearH + 0.15, 0, openW, 0.22, 0.02, { materialRole: 'glass', layer: 'detail' });
    // Sunburst geometric brass rays inside transom
    for (const deg of [-35, -18, 0, 18, 35]) {
      b.addBox(Math.sin((deg * Math.PI) / 180) * 0.15, clearH + 0.15, 0.02, 0.02, 0.22, 0.025, { materialRole: 'brass', layer: 'detail', rotZDeg: deg });
    }
    const leafW = (openW - 0.012) * 0.5;
    const leafH = clearH - 0.04;
    for (const side of ['left', 'right']) {
      const hx = side === 'left' ? -openW * 0.5 : openW * 0.5;
      dhsAddHingedBox(b, hx, hz, side, openDeg, 0.045, 0.04 + leafH * 0.5, 0, 0.09, leafH, 0.048, { materialRole: 'brass', layer: 'body' });
      dhsAddHingedBox(b, hx, hz, side, openDeg, leafW - 0.045, 0.04 + leafH * 0.5, 0, 0.09, leafH, 0.048, { materialRole: 'brass', layer: 'body' });
      dhsAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, 0.16, 0, leafW, 0.24, 0.048, { materialRole: 'brass', layer: 'body' });
      dhsAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, 0.04 + leafH * 0.54, 0, Math.max(0.14, leafW - 0.18), leafH - 0.28, 0.016, { materialRole: 'glass', layer: 'detail' });
      dhsAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, 0.04 + leafH * 0.54, 0.02, leafW * 0.65, 0.03, 0.022, { materialRole: 'brass', layer: 'detail', rotZDeg: 45 });
      dhsAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, 0.04 + leafH * 0.54, 0.02, leafW * 0.65, 0.03, 0.022, { materialRole: 'brass', layer: 'detail', rotZDeg: -45 });
      dhsAddHingedBox(b, hx, hz, side, openDeg, leafW - 0.09, 1.02, 0.045, 0.03, 0.42, 0.035, { materialRole: 'brass', layer: 'detail' });
    }
  } else if (style === 'spanish_courtyard_arch_gate_door') {
    b.addBox(0, h + 0.05, 0, w + 0.12, 0.1, d + 0.12, { materialRole: 'brick', layer: 'detail' });
    const leafW = (openW - 0.012) * 0.5;
    const leafH = clearH - 0.04;
    for (const side of ['left', 'right']) {
      const hx = side === 'left' ? -openW * 0.5 : openW * 0.5;
      dhsAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, 0.04 + leafH * 0.34, 0, leafW, leafH * 0.68, 0.06, { materialRole: 'wood', layer: 'body' });
      dhsAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, 0.04 + leafH * 0.92, 0, leafW, leafH * 0.16, 0.06, { materialRole: 'wood', layer: 'body' });
      dhsAddHingedBox(b, hx, hz, side, openDeg, 0.06, 0.04 + leafH * 0.76, 0, 0.12, leafH * 0.18, 0.06, { materialRole: 'wood', layer: 'body' });
      dhsAddHingedBox(b, hx, hz, side, openDeg, leafW - 0.06, 0.04 + leafH * 0.76, 0, 0.12, leafH * 0.18, 0.06, { materialRole: 'wood', layer: 'body' });
      // Wrought-iron speakeasy bars over open courtyard vision slot
      for (let bIdx = 0; bIdx < 3; bIdx++) {
        dhsAddHingedBox(b, hx, hz, side, openDeg, leafW * (0.34 + bIdx * 0.16), 0.04 + leafH * 0.76, 0, 0.018, leafH * 0.18, 0.018, { materialRole: 'darkMetal', layer: 'detail' });
      }
      dhsAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, 0.42, 0.036, 0.04, 0.04, 0.02, { materialRole: 'darkMetal', layer: 'detail' });
      dhsAddHingedBox(b, hx, hz, side, openDeg, leafW - 0.09, 0.96, 0.045, 0.04, 0.18, 0.03, { materialRole: 'darkMetal', layer: 'detail' });
    }
  } else if (style === 'egyptian_temple_stone_portal_door') {
    b.addTrapezoidBox(0, h + 0.06, 0, w + 0.16, d + 0.06, w - 0.06, d + 0.02, 0.14, { materialRole: 'brass', layer: 'detail' });
    b.addCylinder(0, h - 0.17, d * 0.5 + 0.03, 0.09, 0.09, 0.04, 12, 'z', 'brass', 'detail', 0);
    const slabW = (openW - 0.014) * 0.5;
    const slabH = clearH - 0.04;
    const slideShift = (openDeg / 105) * (slabW * 0.82);
    for (const sx of [-1, 1]) {
      const cx = sx * (slabW * 0.5 + slideShift);
      b.addBox(cx, 0.04 + slabH * 0.5, 0, slabW, slabH, 0.09, { materialRole: 'stone', layer: 'body' });
      b.addBox(cx, 0.04 + slabH * 0.5, 0.05, slabW * 0.65, slabH * 0.74, 0.02, { materialRole: 'brass', layer: 'detail' });
    }
  } else {
    // speakeasy_peephole_alley_door: heavy riveted steel alley back door with sliding brass peephole grille
    const leafW = openW - 0.012;
    const leafH = clearH - 0.04;
    const hx = -openW * 0.5;
    dhsAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, 0.04 + leafH * 0.5, 0, leafW, leafH, 0.056, { materialRole: 'darkMetal', layer: 'body' });
    dhsAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, 1.54, 0.034, 0.22, 0.14, 0.022, { materialRole: 'brass', layer: 'detail' });
    for (let k = -1; k <= 1; k++) {
      dhsAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5 + k * 0.045, 1.54, 0.046, 0.014, 0.11, 0.014, { materialRole: 'darkMetal', layer: 'detail' });
    }
    dhsAddHingedBox(b, hx, hz, 'left', openDeg, leafW - 0.09, 0.98, 0.042, 0.08, 0.045, 0.036, { materialRole: 'brass', layer: 'detail' });
    b.addBox(0, h - 0.18, d * 0.5 + 0.06, 0.12, 0.14, 0.12, { materialRole: 'lampGlow', layer: 'detail' });
  }

  dhsPushDoorAnchors(meta, w, h, d);
}

function dhsBuildSecurityVaultScifiDoors(group, cfg, b, mats, meta) {
  const style = cfg.doorStyle || 'circular_bank_vault_door';
  const w = clamp(cfg.width || 1.85, 1.1, 3.2);
  const h = clamp(cfg.height || 2.45, 2.0, 3.2);
  const d = clamp(cfg.depth || 0.38, 0.22, 0.75);
  const openAmt = clamp(cfg.openAmount ?? 0.25, 0, 1);
  const lampLit = cfg.lampLit !== false;
  meta.interaction = { interactable: true, actionType: 'security_vault_door', openAmount: openAmt };

  if (style === 'circular_bank_vault_door') {
    const r = Math.min(w * 0.38, h * 0.38);
    const cy = h * 0.5;
    // Massive square steel/concrete vault portal surround with chamfered octagonal ring
    const sideW = Math.max(0.2, w * 0.5 - r + 0.02);
    b.addBox(-w * 0.5 + sideW * 0.5, h * 0.5, 0, sideW, h, d, { materialRole: 'concrete', layer: 'body' });
    b.addBox(w * 0.5 - sideW * 0.5, h * 0.5, 0, sideW, h, d, { materialRole: 'concrete', layer: 'body' });
    const capH = Math.max(0.2, h * 0.5 - r + 0.02);
    b.addBox(0, capH * 0.5, 0, w, capH, d, { materialRole: 'chrome', layer: 'body' });
    b.addBox(0, h - capH * 0.5, 0, w, capH, d, { materialRole: 'chrome', layer: 'body' });
    // Heavy articulated crane hinge arm on left side
    const hx = -r;
    const hz = d * 0.35;
    b.addCylinder(hx - 0.08, cy, hz, 0.06, 0.06, r * 1.15, 12, 'y', 'darkMetal', 'body', 0);

    // Thick circular vault door plug built from stacked horizontal slab strips inside circle chord
    const openDeg = openAmt * 95;
    const diskThick = Math.min(0.22, d * 0.55);
    const slices = 7;
    for (let i = 0; i < slices; i++) {
      const u = ((i + 0.5) / slices) * 2 - 1;
      const chordW = Math.max(0.24, 2 * r * Math.sqrt(Math.max(0.06, 1 - u * u)));
      const sliceY = cy + u * r * 0.92;
      dhsAddHingedBox(b, hx, hz, 'left', openDeg, r, sliceY, 0, chordW, (r * 2) / slices - 0.008, diskThick, {
        materialRole: 'chrome',
        layer: 'body'
      });
    }
    // Crane hinge arm connecting hinge post to center of rotating vault disk
    dhsAddHingedBox(b, hx, hz, 'left', openDeg, r * 0.5, cy + r * 0.32, diskThick * 0.5 + 0.04, r * 0.98, 0.09, 0.07, { materialRole: 'darkMetal', layer: 'detail' });
    dhsAddHingedBox(b, hx, hz, 'left', openDeg, r * 0.5, cy - r * 0.32, diskThick * 0.5 + 0.04, r * 0.98, 0.09, 0.07, { materialRole: 'darkMetal', layer: 'detail' });
    // Spoked brass locking handwheel & combination dial + radial locking bolts
    dhsAddHingedBox(b, hx, hz, 'left', openDeg, r, cy, diskThick * 0.5 + 0.08, 0.34, 0.036, 0.036, { materialRole: 'brass', layer: 'detail' });
    dhsAddHingedBox(b, hx, hz, 'left', openDeg, r, cy, diskThick * 0.5 + 0.08, 0.036, 0.34, 0.036, { materialRole: 'brass', layer: 'detail' });
    dhsAddHingedBox(b, hx, hz, 'left', openDeg, r * 1.38, cy + r * 0.36, diskThick * 0.5 + 0.04, 0.14, 0.14, 0.05, { materialRole: 'darkMetal', layer: 'detail' });
    for (let bIdx = 0; bIdx < 8; bIdx++) {
      const ang = (bIdx / 8) * Math.PI * 2;
      const bx = r + Math.cos(ang) * (r * 0.96);
      const by = cy + Math.sin(ang) * (r * 0.92);
      dhsAddHingedBox(b, hx, hz, 'left', openDeg, bx, by, 0, 0.09, 0.045, 0.045, { materialRole: 'brass', layer: 'detail', rotZDeg: (ang * 180) / Math.PI });
    }
    dhsPushDoorAnchors(meta, w, h, d);
    return;
  }

  // Reinforced square bulkhead surround for prison/submarine/scifi/bunker/laser doors
  const jambW = style === 'armored_bunker_blast_door' ? 0.22 : 0.15;
  const openW = Math.max(0.7, w - jambW * 2);
  const headH = 0.26;
  const clearH = h - headH;
  const frameRole = style === 'prison_steel_barred_cell_door'
    ? 'concrete'
    : (style === 'armored_bunker_blast_door' ? 'frame' : 'darkMetal');
  b.addBox(-w * 0.5 + jambW * 0.5, h * 0.5, 0, jambW, h, d, { materialRole: frameRole, layer: 'body' });
  b.addBox(w * 0.5 - jambW * 0.5, h * 0.5, 0, jambW, h, d, { materialRole: frameRole, layer: 'body' });
  b.addBox(0, h - headH * 0.5, 0, w, headH, d + 0.04, { materialRole: frameRole, layer: 'body' });
  b.addBox(0, 0.03, 0, openW, 0.06, d + 0.02, { materialRole: 'darkMetal', layer: 'detail' });

  if (style === 'prison_steel_barred_cell_door') {
    b.addBox(0, h - headH - 0.08, 0, openW, 0.16, d * 0.8, { materialRole: 'darkMetal', layer: 'body' });
    const shiftX = openAmt * (openW * 0.78);
    const bars = Math.max(6, Math.round(openW * 6));
    const gateW = openW * 0.98;
    const gateH = clearH - 0.2;
    const gateCx = -shiftX;
    // Top, mid & bottom welded steel gate rails + solid lockbox + vertical welded bars
    b.addBox(gateCx, 0.12, 0, gateW, 0.07, 0.06, { materialRole: 'chrome', layer: 'body' });
    b.addBox(gateCx, 0.06 + gateH * 0.5, 0, gateW, 0.07, 0.06, { materialRole: 'chrome', layer: 'body' });
    b.addBox(gateCx, 0.06 + gateH, 0, gateW, 0.07, 0.06, { materialRole: 'chrome', layer: 'body' });
    for (let i = 0; i < bars; i++) {
      const bx = gateCx - gateW * 0.46 + (i / (bars - 1)) * (gateW * 0.92);
      b.addCylinder(bx, 0.08 + gateH * 0.5, 0, 0.018, 0.018, gateH, 8, 'y', 'chrome', 'detail', 0);
    }
    b.addBox(gateCx + gateW * 0.4, 1.05, 0.02, 0.16, 0.28, 0.09, { materialRole: 'darkMetal', layer: 'detail' });
  } else if (style === 'submarine_watertight_bulkhead_door') {
    const coamH = 0.24;
    b.addBox(0, coamH * 0.5, 0, openW, coamH, d + 0.04, { materialRole: 'secondary', layer: 'body' });
    const leafW = openW - 0.14;
    const leafH = clearH - coamH - 0.14;
    const hx = -openW * 0.5 + 0.07;
    const hz = d * 0.26;
    const openDeg = openAmt * 95;
    dhsAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, coamH + 0.07 + leafH * 0.5, 0, leafW, leafH, 0.075, { materialRole: 'secondary', layer: 'body' });
    // Naval round brass porthole glass window + central dogging handwheel + rim dog latches
    dhsAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, coamH + 0.07 + leafH * 0.72, 0.01, 0.24, 0.24, 0.09, { materialRole: 'brass', layer: 'detail' });
    dhsAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, coamH + 0.07 + leafH * 0.72, 0.02, 0.18, 0.18, 0.095, { materialRole: 'glass', layer: 'detail' });
    dhsAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, coamH + 0.07 + leafH * 0.42, 0.065, 0.28, 0.032, 0.032, { materialRole: 'brass', layer: 'detail' });
    dhsAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, coamH + 0.07 + leafH * 0.42, 0.065, 0.032, 0.28, 0.032, { materialRole: 'brass', layer: 'detail' });
    for (const dy of [0.22, 0.52, 0.82]) {
      dhsAddHingedBox(b, hx, hz, 'left', openDeg, leafW - 0.04, coamH + 0.07 + leafH * dy, 0.05, 0.09, 0.035, 0.035, { materialRole: 'warningYellow', layer: 'detail' });
    }
  } else if (style === 'biometric_keycard_security_door') {
    const leafW = openW - 0.014;
    const leafH = clearH - 0.08;
    const hx = -openW * 0.5;
    const hz = d * 0.24;
    const openDeg = openAmt * 95;
    dhsAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.6, 0.06 + leafH * 0.5, 0, leafW * 0.8, leafH, 0.065, { materialRole: 'secondary', layer: 'body' });
    dhsAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.11, 0.06 + leafH * 0.35, 0, leafW * 0.22, leafH * 0.7, 0.065, { materialRole: 'secondary', layer: 'body' });
    dhsAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.11, 0.06 + leafH * 0.85, 0, leafW * 0.22, leafH * 0.3, 0.065, { materialRole: 'secondary', layer: 'body' });
    // Narrow armored vertical slit window & wall biometric scanner pad
    dhsAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.26, 0.06 + leafH * 0.68, 0, 0.14, 0.56, 0.022, { materialRole: 'glass', layer: 'detail' });
    dhsAddHingedBox(b, hx, hz, 'left', openDeg, leafW - 0.09, 1.0, 0.048, 0.035, 0.38, 0.04, { materialRole: 'chrome', layer: 'detail' });
    b.addBox(w * 0.5 - 0.08, 1.25, d * 0.5 + 0.02, 0.11, 0.2, 0.04, { materialRole: 'darkMetal', layer: 'detail' });
    objCreateScreenPlane(group, 'login', 0.075, 0.12, '#62f2ff', 'clean', 88, {
      x: w * 0.5 - 0.08,
      y: 1.25,
      z: d * 0.5 + 0.042
    });
    b.addBox(0, h - headH * 0.5, d * 0.5 + 0.025, 0.14, 0.045, 0.02, { materialRole: lampLit ? 'signalGreen' : 'signalRed', layer: 'detail' });
  } else if (style === 'scifi_chevron_airlock_door') {
    const halfW = openW * 0.52;
    const leafH = clearH - 0.06;
    const slide = openAmt * (openW * 0.45);
    for (const sx of [-1, 1]) {
      const cx = sx * (openW * 0.25 + slide);
      // Armored sci-fi bulkhead panels parting left & right with glowing cyan holoEnergy strips
      b.addBox(cx, 0.06 + leafH * 0.5, 0, halfW, leafH, 0.085, { materialRole: 'secondary', layer: 'body' });
      b.addBox(cx - sx * (halfW * 0.42), 0.06 + leafH * 0.5, 0.046, 0.065, leafH * 0.92, 0.022, { materialRole: 'warningYellow', layer: 'detail' });
      b.addBox(cx, 0.06 + leafH * 0.5, 0.05, halfW * 0.46, leafH * 0.55, 0.022, {
        materialRole: lampLit ? 'holoEnergy' : 'darkMetal',
        layer: 'detail',
        rotZDeg: sx * 24
      });
    }
    b.addBox(0, h - headH * 0.48, d * 0.5 + 0.025, openW * 0.44, 0.055, 0.025, { materialRole: lampLit ? 'holoEnergy' : 'darkMetal', layer: 'detail' });
    if (lampLit) {
      meta.lightSources.push({
        id: 'airlock_chevron_glow',
        position: [0, h - headH * 0.48, d * 0.5 + 0.14],
        color: '#54ebff',
        intensity: 0.75,
        range: 4.5,
        enabled: true
      });
    }
  } else if (style === 'scifi_iris_aperture_portal_door') {
    const cy = 0.06 + (clearH - 0.06) * 0.5;
    const portalR = Math.min(openW, clearH - 0.06) * 0.48;
    // Octagonal bulkhead ring framing 8 triangular iris blades that retract radially with openAmt
    b.addCylinder(0, cy, 0, portalR + 0.09, portalR + 0.09, 0.14, 8, 'z', 'darkMetal', 'body', 0);
    b.addCylinder(0, cy, 0.02, portalR, portalR, 0.06, 8, 'z', lampLit ? 'holoEnergy' : 'chrome', 'detail', 0);
    const bladeCount = 8;
    for (let i = 0; i < bladeCount; i++) {
      const a = (i / bladeCount) * Math.PI * 2;
      const radialDist = portalR * (0.26 + openAmt * 0.62);
      const bx = Math.cos(a) * radialDist;
      const by = cy + Math.sin(a) * radialDist;
      const bladeW = portalR * (0.85 - openAmt * 0.35);
      b.addTrapezoidBox(bx, by, (i % 2 === 0 ? 0.015 : -0.015), bladeW, 0.024, bladeW * 0.35, 0.024, portalR * 0.48, {
        materialRole: 'chrome',
        layer: 'body',
        rotZDeg: (a * 180) / Math.PI + 90
      });
    }
    if (lampLit) {
      meta.lightSources.push({
        id: 'iris_portal_ring',
        position: [0, cy, d * 0.5 + 0.12],
        color: '#6af2ff',
        intensity: 0.65,
        range: 4.2,
        enabled: true
      });
    }
  } else if (style === 'armored_bunker_blast_door') {
    const slabH = clearH - 0.06;
    const slide = openAmt * (openW * 0.8);
    // Heavy beveled blast door driven by twin chrome hydraulic piston cylinders
    b.addTrapezoidBox(-slide, 0.06 + slabH * 0.5, 0, openW, 0.24, openW * 0.92, 0.16, slabH, { materialRole: 'chrome', layer: 'body' });
    b.addBox(-slide, 0.18, 0.13, openW * 0.88, 0.12, 0.025, { materialRole: 'warningYellow', layer: 'detail' });
    b.addBox(-slide, 0.06 + slabH * 0.52, 0.13, openW * 0.56, slabH * 0.4, 0.035, { materialRole: 'darkMetal', layer: 'detail' });
    for (const ry of [0.35, 0.72]) {
      b.addCylinder(-openW * 0.48 - slide * 0.5, 0.06 + slabH * ry, 0.16, 0.038, 0.038, openW * 0.5 + slide * 0.5, 10, 'x', 'brass', 'detail', 0);
    }
    b.addCylinder(0, h - 0.08, d * 0.5 + 0.08, 0.055, 0.055, 0.09, 10, 'y', lampLit ? 'signalRed' : 'darkMetal', 'detail', 0);
  } else {
    // laser_energy_containment_door: futuristic pylons projecting active laser bars across opening
    const beamsActive = openAmt < 0.75;
    if (beamsActive) {
      const beamCount = 6;
      for (let i = 0; i < beamCount; i++) {
        const by = 0.28 + (i / (beamCount - 1)) * (clearH - 0.48);
        b.addCylinder(0, by, 0, 0.018, 0.018, openW, 8, 'x', i % 2 === 0 ? 'holoEnergy' : 'neonGlow', 'detail', 0);
      }
      if (lampLit) {
        meta.lightSources.push({
          id: 'laser_containment_field',
          position: [0, clearH * 0.5, d * 0.5 + 0.1],
          color: '#ff427a',
          intensity: 0.75,
          range: 4.5,
          enabled: true
        });
      }
    }
    // Side holographic control terminal + emitter lens nodes
    for (let i = 0; i < 6; i++) {
      const by = 0.28 + (i / 5) * (clearH - 0.48);
      for (const sx of [-1, 1]) {
        b.addBox(sx * (openW * 0.5 - 0.01), by, 0, 0.04, 0.055, 0.055, { materialRole: 'chrome', layer: 'detail' });
      }
    }
    b.addBox(w * 0.5 + 0.08, 1.18, d * 0.5 + 0.04, 0.16, 0.24, 0.06, { materialRole: 'darkMetal', layer: 'detail' });
    objCreateScreenPlane(group, 'futuristic_hud', 0.12, 0.16, '#ff487d', 'clean', 91, {
      x: w * 0.5 + 0.08,
      y: 1.18,
      z: d * 0.5 + 0.072
    });
  }

  dhsPushDoorAnchors(meta, w, h, d);
}

export function registerDoorsHistoricSecurityScifiFamilies() {
  registerObjectFamily({
    id: 'ornate_historic_fantasy_doors',
    categoryId: '31_architecture_structural',
    categories: ['31_architecture_structural', '10_residential', '13_parks', '29_residential_household'],
    subcategory: 'Doors, Gates & Entryways',
    subcategories: ['Doors, Gates & Entryways'],
    label: 'Ornate, Historic & Fantasy Portals',
    description: 'Medieval castle oak doors, Gothic cathedral pointed arches, round Hobbit cottage doors, Art Deco brass lobbies, Spanish courtyard gates, Egyptian temple portals, estate gates, and speakeasy alley doors.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing'],
    locationContext: 'both',
    architecturalStyle: 'heritage',
    sizeClass: 'large',
    functionalRole: 'infrastructure',
    environmentTags: ['residential_interior', 'lobby', 'street', 'patio'],
    tags: ['castle_door', 'gothic_door', 'round_door', 'art_deco_door', 'wrought_iron_gate', 'speakeasy', 'snap'],
    materialSlots: ['primary', 'secondary', 'wood', 'stone', 'brick', 'brass', 'chrome', 'darkMetal', 'glass', 'lampGlow'],
    schema: [
      { group: 'Historic Portal Configuration', tab: 'structure' },
      {
        key: 'doorStyle',
        label: 'Historic / Fantasy Style',
        type: 'select',
        tab: 'structure',
        default: 'medieval_castle_oak_iron_door',
        options: [
          ['medieval_castle_oak_iron_door', 'Medieval Castle Oak & Iron Door'],
          ['cathedral_gothic_pointed_arch_door', 'Cathedral Gothic Pointed Arch'],
          ['hobbit_round_cottage_door', 'Round Hobbit Cottage Door'],
          ['art_deco_brass_lobby_door', 'Art Deco Brass Lobby Doors'],
          ['spanish_courtyard_arch_gate_door', 'Spanish Courtyard Arch Gate'],
          ['egyptian_temple_stone_portal_door', 'Egyptian Temple Stone Portal'],
          ['ornate_wrought_iron_estate_gate', 'Wrought-Iron Estate Gate'],
          ['speakeasy_peephole_alley_door', 'Speakeasy Peephole Alley Door']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 1.0, max: 3.2, step: 0.05, unit: 'm', default: 1.55 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 1.8, max: 3.6, step: 0.05, unit: 'm', default: 2.55 },
      { key: 'depth', label: 'Surround Depth', type: 'range', tab: 'structure', min: 0.16, max: 0.55, step: 0.02, unit: 'm', default: 0.3 },
      { key: 'openAngleDeg', label: 'Open Swing / Slide', type: 'range', tab: 'details', min: 0, max: 105, step: 1, unit: 'deg', default: 15 }
    ],
    presets: [
      { id: 'medieval_castle_oak_iron_door', label: 'Medieval Castle Oak & Iron Door', locationContext: 'both', paletteFamily: 'heritage_brick', woodColor: '#663c20', stoneColor: '#8d877d', params: { doorStyle: 'medieval_castle_oak_iron_door', width: 1.65, height: 2.65, depth: 0.36, openAngleDeg: 18 } },
      { id: 'cathedral_gothic_pointed_arch_door', label: 'Cathedral Gothic Pointed Arch', locationContext: 'both', paletteFamily: 'heritage_brick', woodColor: '#4e2d1a', stoneColor: '#9b958b', params: { doorStyle: 'cathedral_gothic_pointed_arch_door', width: 1.85, height: 3.05, depth: 0.38, openAngleDeg: 14 } },
      { id: 'hobbit_round_cottage_door', label: 'Round Hobbit Cottage Door', locationContext: 'both', paletteFamily: 'residential', primaryColor: '#2d7a47', brickColor: '#9e503b', params: { doorStyle: 'hobbit_round_cottage_door', width: 1.68, height: 2.1, depth: 0.32, openAngleDeg: 22 } },
      { id: 'art_deco_brass_lobby_door', label: 'Art Deco Brass Lobby Doors', locationContext: 'both', paletteFamily: 'modern_corporate', stoneColor: '#272b33', brassColor: '#d9b154', params: { doorStyle: 'art_deco_brass_lobby_door', width: 1.95, height: 2.85, openAngleDeg: 20 } },
      { id: 'spanish_courtyard_arch_gate_door', label: 'Spanish Courtyard Arch Gate', locationContext: 'both', paletteFamily: 'heritage_brick', primaryColor: '#ebd9bd', woodColor: '#5c341d', params: { doorStyle: 'spanish_courtyard_arch_gate_door', width: 1.72, height: 2.58, openAngleDeg: 18 } },
      { id: 'egyptian_temple_stone_portal_door', label: 'Egyptian Temple Stone Portal', locationContext: 'both', paletteFamily: 'heritage_brick', stoneColor: '#c7a472', brassColor: '#dcb44a', params: { doorStyle: 'egyptian_temple_stone_portal_door', width: 2.1, height: 2.95, depth: 0.42, openAngleDeg: 28 } },
      { id: 'ornate_wrought_iron_estate_gate', label: 'Wrought-Iron Estate Gate', locationContext: 'exterior', paletteFamily: 'heritage_brick', brickColor: '#914132', darkMetalColor: '#1f2328', params: { doorStyle: 'ornate_wrought_iron_estate_gate', width: 2.8, height: 2.45, depth: 0.38, openAngleDeg: 25 } },
      { id: 'speakeasy_peephole_alley_door', label: 'Speakeasy Peephole Alley Door', locationContext: 'both', paletteFamily: 'industrial_alley', brickColor: '#7b352a', darkMetalColor: '#24292e', params: { doorStyle: 'speakeasy_peephole_alley_door', width: 1.18, height: 2.24, openAngleDeg: 12 } }
    ],
    buildGeometry: dhsBuildOrnateHistoricFantasyDoors
  });

  registerObjectFamily({
    id: 'security_vault_scifi_doors',
    categoryId: '31_architecture_structural',
    categories: ['31_architecture_structural', '20_futuristic', '22_police_municipal', '24_labs_research', 'office_public_interiors'],
    subcategory: 'Doors, Gates & Entryways',
    subcategories: ['Doors, Gates & Entryways'],
    label: 'Security, Bank Vault & Sci-Fi Doors',
    description: 'Massive circular bank vault doors, barred prison cell doors, submarine watertight bulkheads, biometric keycard doors, chevron airlocks, iris portals, blast doors, and laser containment gates.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing'],
    locationContext: 'interior',
    architecturalStyle: 'futuristic',
    sizeClass: 'large',
    functionalRole: 'infrastructure',
    environmentTags: ['superhero_base', 'police_station', 'laboratory', 'industrial_interior', 'office'],
    tags: ['vault_door', 'bank_vault', 'prison_cell', 'bulkhead', 'airlock', 'iris_door', 'blast_door', 'laser_door', 'snap'],
    materialSlots: ['primary', 'secondary', 'frame', 'chrome', 'brass', 'concrete', 'darkMetal', 'glass', 'warningYellow', 'signalRed', 'signalGreen', 'holoEnergy', 'neonGlow'],
    schema: [
      { group: 'Security & Sci-Fi Door Setup', tab: 'structure' },
      {
        key: 'doorStyle',
        label: 'Security / Airlock Type',
        type: 'select',
        tab: 'structure',
        default: 'circular_bank_vault_door',
        options: [
          ['circular_bank_vault_door', 'Circular Bank Vault Door'],
          ['prison_steel_barred_cell_door', 'Prison Steel Barred Cell Door'],
          ['submarine_watertight_bulkhead_door', 'Submarine Watertight Bulkhead'],
          ['biometric_keycard_security_door', 'Biometric Keycard Security Door'],
          ['scifi_chevron_airlock_door', 'Sci-Fi Chevron Airlock Door'],
          ['scifi_iris_aperture_portal_door', 'Sci-Fi Iris Aperture Portal'],
          ['armored_bunker_blast_door', 'Armored Bunker Blast Door'],
          ['laser_energy_containment_door', 'Laser Energy Containment Door']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 1.1, max: 3.2, step: 0.05, unit: 'm', default: 1.85 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 2.0, max: 3.2, step: 0.05, unit: 'm', default: 2.45 },
      { key: 'depth', label: 'Bulkhead Depth', type: 'range', tab: 'structure', min: 0.22, max: 0.75, step: 0.02, unit: 'm', default: 0.38 },
      { key: 'openAmount', label: 'Door Open State', type: 'range', tab: 'details', min: 0, max: 1, step: 0.05, unit: 'ratio', default: 0.25 },
      { key: 'lampLit', label: 'Indicators & Fields Lit', type: 'toggle', tab: 'details', default: true }
    ],
    presets: [
      { id: 'circular_bank_vault_door', label: 'Circular Bank Vault Door', locationContext: 'interior', paletteFamily: 'modern_corporate', chromeColor: '#cdd5de', brassColor: '#d9ae4b', params: { doorStyle: 'circular_bank_vault_door', width: 2.15, height: 2.45, depth: 0.45, openAmount: 0.3 } },
      { id: 'prison_steel_barred_cell_door', label: 'Prison Steel Barred Cell Door', locationContext: 'interior', paletteFamily: 'industrial_alley', chromeColor: '#98a1ab', concreteColor: '#8d9299', params: { doorStyle: 'prison_steel_barred_cell_door', width: 1.45, height: 2.38, openAmount: 0.35 } },
      { id: 'submarine_watertight_bulkhead_door', label: 'Submarine Watertight Bulkhead', locationContext: 'interior', paletteFamily: 'industrial_alley', secondaryColor: '#566470', params: { doorStyle: 'submarine_watertight_bulkhead_door', width: 1.38, height: 2.35, openAmount: 0.3 } },
      { id: 'biometric_keycard_security_door', label: 'Biometric Keycard Security Door', locationContext: 'interior', paletteFamily: 'clean_medical_office', secondaryColor: '#3a4654', params: { doorStyle: 'biometric_keycard_security_door', width: 1.32, height: 2.38, openAmount: 0.25, lampLit: true } },
      { id: 'scifi_chevron_airlock_door', label: 'Sci-Fi Chevron Airlock Door', locationContext: 'interior', paletteFamily: 'futuristic_neon', secondaryColor: '#36414f', holoEnergyColor: '#4be8ff', params: { doorStyle: 'scifi_chevron_airlock_door', width: 1.95, height: 2.48, depth: 0.36, openAmount: 0.35, lampLit: true } },
      { id: 'scifi_iris_aperture_portal_door', label: 'Sci-Fi Iris Aperture Portal', locationContext: 'interior', paletteFamily: 'futuristic_neon', chromeColor: '#8894a3', holoEnergyColor: '#59f0ff', params: { doorStyle: 'scifi_iris_aperture_portal_door', width: 2.15, height: 2.48, depth: 0.4, openAmount: 0.4, lampLit: true } },
      { id: 'armored_bunker_blast_door', label: 'Armored Bunker Blast Door', locationContext: 'both', paletteFamily: 'industrial_alley', chromeColor: '#767f89', frameColor: '#484f57', params: { doorStyle: 'armored_bunker_blast_door', width: 2.25, height: 2.55, depth: 0.5, openAmount: 0.35, lampLit: true } },
      { id: 'laser_energy_containment_door', label: 'Laser Energy Containment Door', locationContext: 'interior', paletteFamily: 'futuristic_neon', holoEnergyColor: '#ff3870', neonGlowColor: '#ff528a', params: { doorStyle: 'laser_energy_containment_door', width: 1.75, height: 2.45, openAmount: 0.2, lampLit: true } }
    ],
    buildGeometry: dhsBuildSecurityVaultScifiDoors
  });
}

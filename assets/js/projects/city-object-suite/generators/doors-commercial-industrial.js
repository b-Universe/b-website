import { clamp } from '../utils.js';
import { registerObjectFamily } from '../core/registry.js';
import { objCreateSignPlane, objCreateScreenPlane } from '../geometry/primitives.js';

function dciPushDoorAnchors(meta, w, h, d) {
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

function dciAddHingedBox(b, hingeX, hingeZ, side, openAngleDeg, lx, ly, lz, bw, bh, bd, opts) {
  const dir = side === 'right' ? -1 : 1;
  const rad = (openAngleDeg * Math.PI) / 180;
  const signedLx = dir * lx;
  const rotY = -dir * openAngleDeg;
  const wx = hingeX + signedLx * Math.cos(rad) + lz * Math.sin(rad) * -dir;
  const wz = hingeZ + lx * Math.sin(rad) + lz * Math.cos(rad);
  b.addBox(wx, ly, wz, bw, bh, bd, { ...opts, rotYDeg: rotY });
}

function dciAddCommercialFrame(b, w, h, d, frameRole = 'chrome', jambW = 0.08, transomH = 0.32) {
  const openW = Math.max(0.5, w - jambW * 2);
  const clearTopY = h - transomH - 0.06;
  b.addBox(-w * 0.5 + jambW * 0.5, h * 0.5, 0, jambW, h, d, { materialRole: frameRole, layer: 'body' });
  b.addBox(w * 0.5 - jambW * 0.5, h * 0.5, 0, jambW, h, d, { materialRole: frameRole, layer: 'body' });
  b.addBox(0, h - 0.04, 0, w, 0.08, d + 0.02, { materialRole: frameRole, layer: 'body' });
  if (transomH > 0.14) {
    b.addBox(0, clearTopY + 0.03, 0, openW, 0.06, d + 0.015, { materialRole: frameRole, layer: 'body' });
  }
  b.addBox(0, 0.014, 0, openW, 0.028, d + 0.02, { materialRole: 'chrome', layer: 'detail' });
  return { openW, clearTopY, sillTop: 0.028 };
}

function dciBuildCommercialStorefrontDoors(group, cfg, b, mats, meta) {
  const style = cfg.doorStyle || 'glass_revolving_lobby_door';
  const w = clamp(cfg.width || 2.1, 1.1, 3.4);
  const h = clamp(cfg.height || 2.6, 2.1, 3.4);
  const d = clamp(cfg.depth || 0.24, 0.14, 2.4);
  const openAmt = clamp(cfg.openAmount ?? 0.35, 0, 1);
  const lampLit = cfg.lampLit !== false;
  meta.interaction = { interactable: true, actionType: 'commercial_entry_door', openAmount: openAmt };

  if (style === 'glass_revolving_lobby_door') {
    const radius = Math.min(w * 0.45, Math.max(0.88, w * 0.44));
    const canopyH = 0.24;
    const drumH = h - canopyH;
    // Overhead circular aluminum/brass drum canopy + base guide ring
    b.addCylinder(0, drumH + canopyH * 0.5, 0, radius + 0.08, radius + 0.08, canopyH, 24, 'y', 'brass', 'body', 0);
    b.addCylinder(0, drumH + 0.01, 0, radius - 0.04, radius - 0.04, 0.025, 20, 'y', lampLit ? 'lampGlow' : 'chrome', 'detail', 0);
    b.addBox(-w * 0.5 + 0.05, h * 0.5, 0, 0.1, h, 0.14, { materialRole: 'brass', layer: 'body' });
    b.addBox(w * 0.5 - 0.05, h * 0.5, 0, 0.1, h, 0.14, { materialRole: 'brass', layer: 'body' });
    b.addBox(0, h - canopyH * 0.5, 0, w, canopyH * 0.72, 0.18, { materialRole: 'brass', layer: 'detail' });

    // Curved segmented drum walls on left & right quadrants (leaving front +z & rear -z entry arcs open!)
    const segs = 5;
    for (const sideArc of [0, Math.PI]) {
      for (let i = 0; i < segs; i++) {
        const ang = sideArc - Math.PI * 0.28 + ((i + 0.5) / segs) * (Math.PI * 0.56);
        const px = Math.cos(ang) * radius;
        const pz = Math.sin(ang) * radius;
        const rotYDeg = (-ang * 180) / Math.PI + 90;
        const chordW = (radius * Math.PI * 0.56) / segs + 0.01;
        b.addBox(px, drumH * 0.5, pz, chordW, drumH - 0.08, 0.018, { materialRole: 'glass', layer: 'detail', rotYDeg });
        b.addBox(px, 0.05, pz, chordW, 0.1, 0.045, { materialRole: 'brass', layer: 'detail', rotYDeg });
        b.addBox(px, drumH - 0.04, pz, chordW, 0.08, 0.045, { materialRole: 'brass', layer: 'detail', rotYDeg });
      }
    }

    // Center rotating spindle column + 4 radial glass/brass revolving door wings
    const wingAngleDeg = 18 + openAmt * 90;
    b.addCylinder(0, drumH * 0.5, 0, 0.07, 0.07, drumH, 12, 'y', 'brass', 'body', 0);
    const wingW = radius - 0.09;
    for (let k = 0; k < 4; k++) {
      const aDeg = wingAngleDeg + k * 90;
      const rad = (aDeg * Math.PI) / 180;
      const cx = Math.cos(rad) * (0.07 + wingW * 0.5);
      const cz = Math.sin(rad) * (0.07 + wingW * 0.5);
      const rotYDeg = -aDeg;
      b.addBox(cx, drumH * 0.5, cz, wingW, drumH - 0.1, 0.016, { materialRole: 'glass', layer: 'detail', rotYDeg });
      b.addBox(cx, 0.07, cz, wingW, 0.11, 0.036, { materialRole: 'brass', layer: 'detail', rotYDeg });
      b.addBox(cx, drumH - 0.05, cz, wingW, 0.08, 0.036, { materialRole: 'brass', layer: 'detail', rotYDeg });
      const edgeX = Math.cos(rad) * (0.07 + wingW - 0.02);
      const edgeZ = Math.sin(rad) * (0.07 + wingW - 0.02);
      b.addBox(edgeX, drumH * 0.5, edgeZ, 0.036, drumH - 0.06, 0.036, { materialRole: 'brass', layer: 'detail', rotYDeg });
      const barX = Math.cos(rad) * (0.07 + wingW * 0.7);
      const barZ = Math.sin(rad) * (0.07 + wingW * 0.7);
      b.addBox(barX, 1.0, barZ, wingW * 0.52, 0.028, 0.065, { materialRole: 'chrome', layer: 'detail', rotYDeg });
    }

    if (lampLit) {
      meta.lightSources.push({
        id: 'revolving_canopy_glow',
        position: [0, drumH - 0.08, 0],
        color: '#ffe9b8',
        intensity: 0.9,
        range: 5.5,
        enabled: true
      });
    }
    dciPushDoorAnchors(meta, w, h, radius * 2);
    return;
  }

  if (style === 'automatic_sliding_mall_doors') {
    const frame = dciAddCommercialFrame(b, w, h, d, 'chrome', 0.07, 0.34);
    const doorH = frame.clearTopY - frame.sillTop - 0.01;
    const panelW = frame.openW * 0.255;

    // Motion sensor black pod in transom header with glowing status LED
    b.addBox(0, frame.clearTopY + 0.16, d * 0.5 + 0.03, 0.26, 0.07, 0.06, { materialRole: 'darkMetal', layer: 'detail' });
    b.addBox(0.08, frame.clearTopY + 0.16, d * 0.5 + 0.062, 0.025, 0.018, 0.01, { materialRole: lampLit ? 'signalGreen' : 'darkMetal', layer: 'detail' });
    b.addBox(0, frame.clearTopY + 0.17, 0, frame.openW, 0.22, 0.02, { materialRole: 'glass', layer: 'detail' });

    // Fixed outer glass sidelights
    for (const sx of [-1, 1]) {
      const fx = sx * (frame.openW * 0.5 - panelW * 0.5);
      b.addBox(fx, frame.sillTop + doorH * 0.5, -0.025, panelW - 0.04, doorH - 0.18, 0.016, { materialRole: 'glass', layer: 'detail' });
      b.addBox(fx, frame.sillTop + 0.055, -0.025, panelW, 0.11, 0.04, { materialRole: 'chrome', layer: 'body' });
      b.addBox(fx, frame.clearTopY - 0.045, -0.025, panelW, 0.09, 0.04, { materialRole: 'chrome', layer: 'body' });
      b.addBox(fx - sx * (panelW * 0.46), frame.sillTop + doorH * 0.5, -0.025, 0.045, doorH, 0.04, { materialRole: 'chrome', layer: 'body' });
    }

    // Center-parting twin automatic sliding glass doors
    const slideShift = openAmt * (panelW * 0.88);
    for (const sx of [-1, 1]) {
      const cx = sx * (panelW * 0.5 + slideShift);
      b.addBox(cx, frame.sillTop + doorH * 0.5, 0.028, panelW - 0.06, doorH - 0.16, 0.016, { materialRole: 'glass', layer: 'detail' });
      b.addBox(cx - panelW * 0.47, frame.sillTop + doorH * 0.5, 0.028, 0.048, doorH, 0.042, { materialRole: 'chrome', layer: 'body' });
      b.addBox(cx + panelW * 0.47, frame.sillTop + doorH * 0.5, 0.028, 0.048, doorH, 0.042, { materialRole: 'chrome', layer: 'body' });
      b.addBox(cx, frame.sillTop + 0.055, 0.028, panelW, 0.11, 0.042, { materialRole: 'chrome', layer: 'body' });
      b.addBox(cx, frame.clearTopY - 0.045, 0.028, panelW, 0.09, 0.042, { materialRole: 'chrome', layer: 'body' });
      // Etched safety stripe across glass middle
      b.addBox(cx, 1.05, 0.028, panelW - 0.08, 0.04, 0.022, { materialRole: 'whiteTrim', layer: 'detail' });
    }
    if (lampLit) {
      meta.lightSources.push({
        id: 'mall_door_sensor_led',
        position: [0, frame.clearTopY + 0.18, d * 0.5 + 0.12],
        color: '#80f5b5',
        intensity: 0.4,
        range: 2.5,
        enabled: true
      });
    }
    dciPushDoorAnchors(meta, w, h, d);
    return;
  }

  // Remaining commercial doors share clear aluminum/darkMetal frame & hinged leaf construction
  const useTransom = style === 'aluminum_storefront_double_doors' || style === 'cinema_padded_auditorium_door' || style === 'emergency_panic_fire_exit_door';
  const frameRole = style === 'aluminum_storefront_double_doors' || style === 'office_frameless_glass_suite_door'
    ? 'chrome'
    : (style === 'cinema_padded_auditorium_door' ? 'brass' : 'darkMetal');
  const frame = dciAddCommercialFrame(b, w, h, d, frameRole, 0.075, useTransom ? 0.34 : 0);
  const doorH = frame.clearTopY - frame.sillTop - 0.01;
  const openDeg = openAmt * 95;
  const hz = d * 0.22;

  if (style === 'aluminum_storefront_double_doors') {
    b.addBox(0, frame.clearTopY + 0.18, 0, frame.openW, 0.24, 0.018, { materialRole: 'glass', layer: 'detail' });
    objCreateSignPlane(group, 'Open', 0.42, 0.18, '#17232e', '#7dffb2', {
      x: 0,
      y: frame.clearTopY + 0.18,
      z: 0.022,
      lit: lampLit,
      doubleSided: true,
      backOffset: 0.044
    });

    const leafW = (frame.openW - 0.012) * 0.5;
    for (const side of ['left', 'right']) {
      const hx = side === 'left' ? -frame.openW * 0.5 : frame.openW * 0.5;
      dciAddHingedBox(b, hx, hz, side, openDeg, 0.045, frame.sillTop + doorH * 0.5, 0, 0.09, doorH, 0.046, { materialRole: 'chrome', layer: 'body' });
      dciAddHingedBox(b, hx, hz, side, openDeg, leafW - 0.045, frame.sillTop + doorH * 0.5, 0, 0.09, doorH, 0.046, { materialRole: 'chrome', layer: 'body' });
      dciAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, frame.sillTop + 0.12, 0, leafW, 0.24, 0.046, { materialRole: 'chrome', layer: 'body' });
      dciAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, frame.sillTop + doorH - 0.055, 0, leafW, 0.11, 0.046, { materialRole: 'chrome', layer: 'body' });
      dciAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, frame.sillTop + doorH * 0.53, 0, Math.max(0.14, leafW - 0.18), doorH - 0.36, 0.016, { materialRole: 'glass', layer: 'detail' });
      // Tubular commercial push bar + vertical pull handle
      dciAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, 0.96, 0.045, leafW * 0.78, 0.032, 0.035, { materialRole: 'chrome', layer: 'detail' });
      dciAddHingedBox(b, hx, hz, side, openDeg, leafW - 0.12, 1.04, -0.045, 0.028, 0.28, 0.035, { materialRole: 'chrome', layer: 'detail' });
    }
  } else if (style === 'hospital_double_swing_doors') {
    const leafW = (frame.openW - 0.012) * 0.5;
    for (const side of ['left', 'right']) {
      const hx = side === 'left' ? -frame.openW * 0.5 : frame.openW * 0.5;
      // Split panel around circular/octagonal porthole window
      dciAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, frame.sillTop + doorH * 0.32, 0, leafW, doorH * 0.64, 0.05, { materialRole: 'primary', layer: 'body' });
      dciAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, frame.sillTop + doorH * 0.91, 0, leafW, doorH * 0.18, 0.05, { materialRole: 'primary', layer: 'body' });
      dciAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.22, frame.sillTop + doorH * 0.73, 0, leafW * 0.44, doorH * 0.18, 0.05, { materialRole: 'primary', layer: 'body' });
      dciAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.78, frame.sillTop + doorH * 0.73, 0, leafW * 0.44, doorH * 0.18, 0.05, { materialRole: 'primary', layer: 'body' });
      dciAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, frame.sillTop + doorH * 0.73, 0, leafW * 0.28, doorH * 0.18, 0.016, { materialRole: 'glass', layer: 'detail' });
      // Heavy stainless lower kickplate + rubber impact bumper + push plate
      dciAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, frame.sillTop + 0.18, 0.028, leafW * 0.94, 0.34, 0.012, { materialRole: 'chrome', layer: 'detail' });
      dciAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, frame.sillTop + 0.55, 0.032, leafW * 0.92, 0.14, 0.022, { materialRole: 'rubber', layer: 'detail' });
      dciAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.76, 1.05, 0.03, 0.11, 0.36, 0.014, { materialRole: 'chrome', layer: 'detail' });
    }
  } else if (style === 'stainless_restaurant_kitchen_door') {
    const leafW = (frame.openW - 0.012) * 0.5;
    for (const side of ['left', 'right']) {
      const hx = side === 'left' ? -frame.openW * 0.5 : frame.openW * 0.5;
      dciAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, frame.sillTop + doorH * 0.33, 0, leafW, doorH * 0.66, 0.044, { materialRole: 'chrome', layer: 'body' });
      dciAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, frame.sillTop + doorH * 0.92, 0, leafW, doorH * 0.16, 0.044, { materialRole: 'chrome', layer: 'body' });
      dciAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.22, frame.sillTop + doorH * 0.75, 0, leafW * 0.44, doorH * 0.18, 0.044, { materialRole: 'chrome', layer: 'body' });
      dciAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.78, frame.sillTop + doorH * 0.75, 0, leafW * 0.44, doorH * 0.18, 0.044, { materialRole: 'chrome', layer: 'body' });
      dciAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, frame.sillTop + doorH * 0.75, 0, leafW * 0.26, doorH * 0.18, 0.016, { materialRole: 'glass', layer: 'detail' });
      dciAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, frame.sillTop + 0.28, 0.026, leafW * 0.94, 0.5, 0.016, { materialRole: 'secondary', layer: 'detail' });
      dciAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, 0.98, 0.036, leafW * 0.85, 0.12, 0.022, { materialRole: 'rubber', layer: 'detail' });
    }
  } else if (style === 'cinema_padded_auditorium_door') {
    b.addBox(0, frame.clearTopY + 0.18, 0, frame.openW, 0.26, d, { materialRole: 'darkMetal', layer: 'body' });
    objCreateSignPlane(group, 'Exit', 0.46, 0.18, '#2b0909', '#ff5454', {
      x: 0,
      y: frame.clearTopY + 0.18,
      z: d * 0.5 + 0.008,
      lit: lampLit,
      doubleSided: true,
      backOffset: d + 0.016
    });
    const leafW = (frame.openW - 0.012) * 0.5;
    for (const side of ['left', 'right']) {
      const hx = side === 'left' ? -frame.openW * 0.5 : frame.openW * 0.5;
      dciAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, frame.sillTop + doorH * 0.5, 0, leafW, doorH, 0.068, { materialRole: 'safetyRed', layer: 'body' });
      // Quilted tufted acoustic cushions + brass stud trim & panic bar
      for (let r = 0; r < 3; r++) {
        dciAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, frame.sillTop + doorH * (0.2 + r * 0.28), 0.038, leafW * 0.72, doorH * 0.2, 0.018, { materialRole: 'upholstery', layer: 'detail' });
      }
      dciAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, 0.96, 0.056, leafW * 0.82, 0.04, 0.042, { materialRole: 'brass', layer: 'detail' });
      dciAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, frame.sillTop + doorH * 0.78, 0.045, 0.08, 0.14, 0.025, { materialRole: 'glass', layer: 'detail' });
    }
  } else if (style === 'office_frameless_glass_suite_door') {
    const leafW = (frame.openW - 0.012) * 0.5;
    for (const side of ['left', 'right']) {
      const hx = side === 'left' ? -frame.openW * 0.5 : frame.openW * 0.5;
      // Full tempered glass leaf with minimal chrome patch clamps + long brushed ladder pull
      dciAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, frame.sillTop + doorH * 0.5, 0, leafW, doorH, 0.016, { materialRole: 'glass', layer: 'detail' });
      dciAddHingedBox(b, hx, hz, side, openDeg, 0.06, frame.sillTop + 0.045, 0, 0.12, 0.09, 0.036, { materialRole: 'chrome', layer: 'body' });
      dciAddHingedBox(b, hx, hz, side, openDeg, 0.06, frame.sillTop + doorH - 0.045, 0, 0.12, 0.09, 0.036, { materialRole: 'chrome', layer: 'body' });
      dciAddHingedBox(b, hx, hz, side, openDeg, leafW * 0.5, 1.05, 0, leafW - 0.04, 0.24, 0.02, { materialRole: 'whiteTrim', layer: 'detail' });
      dciAddHingedBox(b, hx, hz, side, openDeg, leafW - 0.1, 1.12, 0.04, 0.028, 0.78, 0.04, { materialRole: 'chrome', layer: 'detail' });
      dciAddHingedBox(b, hx, hz, side, openDeg, leafW - 0.1, 1.12, -0.04, 0.028, 0.78, 0.04, { materialRole: 'chrome', layer: 'detail' });
    }
  } else {
    // emergency_panic_fire_exit_door: single wide safety-red steel door with crash bar, hydraulic arm & lit Fire Exit sign
    b.addBox(0, frame.clearTopY + 0.18, 0, frame.openW, 0.26, d, { materialRole: 'darkMetal', layer: 'body' });
    objCreateSignPlane(group, 'Fire Exit', 0.62, 0.19, '#1f0b0b', '#ff5959', {
      x: 0,
      y: frame.clearTopY + 0.18,
      z: d * 0.5 + 0.008,
      lit: lampLit,
      doubleSided: true,
      backOffset: d + 0.016
    });
    const hx = -frame.openW * 0.5;
    const leafW = frame.openW - 0.012;
    dciAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, frame.sillTop + doorH * 0.5, 0, leafW, doorH, 0.056, { materialRole: 'safetyRed', layer: 'body' });
    // Narrow wired glass vision slit + chrome panic push bar + top hydraulic closer arm
    dciAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.75, frame.sillTop + doorH * 0.7, 0.01, 0.15, 0.42, 0.03, { materialRole: 'glass', layer: 'detail' });
    dciAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, 0.96, 0.056, leafW * 0.86, 0.058, 0.048, { materialRole: 'chrome', layer: 'detail' });
    dciAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.28, frame.sillTop + doorH - 0.09, 0.048, 0.26, 0.055, 0.045, { materialRole: 'chrome', layer: 'detail' });
    dciAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, frame.sillTop + 0.12, 0.032, leafW * 0.94, 0.22, 0.012, { materialRole: 'darkMetal', layer: 'detail' });
    if (lampLit) {
      meta.lightSources.push({
        id: 'fire_exit_header_sign',
        position: [0, frame.clearTopY + 0.18, d * 0.5 + 0.14],
        color: '#ff6666',
        intensity: 0.55,
        range: 3.5,
        enabled: true
      });
    }
  }

  dciPushDoorAnchors(meta, w, h, d);
}

function dciBuildIndustrialGarageUtilityDoors(group, cfg, b, mats, meta) {
  const style = cfg.doorStyle || 'sectional_residential_garage_door';
  const w = clamp(cfg.width || 2.8, 1.0, 5.0);
  const h = clamp(cfg.height || 2.65, 2.1, 4.2);
  const d = clamp(cfg.depth || 0.28, 0.16, 0.9);
  const openAmt = clamp(cfg.openAmount ?? 0.3, 0, 1);
  const lampLit = cfg.lampLit !== false;
  meta.interaction = { interactable: true, actionType: 'industrial_utility_door', openAmount: openAmt };

  if (style === 'sectional_residential_garage_door') {
    const jambW = 0.11;
    const openW = Math.max(0.8, w - jambW * 2);
    const doorH = h - 0.14;
    b.addBox(-w * 0.5 + jambW * 0.5, h * 0.5, 0, jambW, h, d, { materialRole: 'whiteTrim', layer: 'body' });
    b.addBox(w * 0.5 - jambW * 0.5, h * 0.5, 0, jambW, h, d, { materialRole: 'whiteTrim', layer: 'body' });
    b.addBox(0, h - 0.07, 0, w, 0.14, d + 0.03, { materialRole: 'whiteTrim', layer: 'body' });
    // Interior vertical & ceiling overhead tracks
    for (const sx of [-1, 1]) {
      const tx = sx * (openW * 0.5 + 0.02);
      b.addBox(tx, doorH * 0.5, -d * 0.45, 0.04, doorH, 0.045, { materialRole: 'chrome', layer: 'detail' });
      b.addBox(tx, doorH + 0.02, -0.75, 0.04, 0.045, 1.35, { materialRole: 'chrome', layer: 'detail' });
    }

    const panelCount = 4;
    const secH = doorH / panelCount;
    const travel = openAmt * (doorH * 0.85);
    const cols = Math.max(2, Math.round(openW / 0.72));
    for (let s = 0; s < panelCount; s++) {
      const rawY = (s + 0.5) * secH + travel;
      if (rawY <= doorH - secH * 0.35) {
        b.addBox(0, rawY, -0.02, openW, secH - 0.015, 0.048, { materialRole: 'primary', layer: 'body' });
        for (let c = 0; c < cols; c++) {
          const px = -openW * 0.5 + ((c + 0.5) / cols) * openW;
          const isGlass = s === panelCount - 1;
          b.addBox(px, rawY, 0.01, openW / cols - 0.09, secH * 0.58, isGlass ? 0.018 : 0.018, {
            materialRole: isGlass ? 'glass' : 'whiteTrim',
            layer: 'detail'
          });
        }
      } else {
        // Section has rounded the top radius onto the horizontal ceiling overhead tracks
        const overZ = -(rawY - (doorH - secH * 0.35));
        b.addBox(0, doorH - 0.03, overZ - 0.18, openW, 0.048, secH - 0.015, { materialRole: 'primary', layer: 'body' });
      }
    }
    dciPushDoorAnchors(meta, w, h, d);
    return;
  }

  if (style === 'industrial_corrugated_rollup_door' || style === 'loading_dock_bay_door_seal') {
    const isDock = style === 'loading_dock_bay_door_seal';
    const jambW = isDock ? 0.18 : 0.12;
    const openW = Math.max(0.8, w - jambW * 2);
    const coilR = 0.22;
    const doorTopY = h - coilR * 2 - 0.04;

    // Steel side guide channels + overhead cylindrical roll-up coil drum housing
    b.addBox(-w * 0.5 + jambW * 0.5, h * 0.5, 0, jambW, h, d, { materialRole: isDock ? 'rubber' : 'darkMetal', layer: 'body' });
    b.addBox(w * 0.5 - jambW * 0.5, h * 0.5, 0, jambW, h, d, { materialRole: isDock ? 'rubber' : 'darkMetal', layer: 'body' });
    b.addBox(0, h - coilR - 0.02, 0, w, coilR * 2 + 0.04, d + 0.18, { materialRole: isDock ? 'rubber' : 'frame', layer: 'body' });
    b.addCylinder(0, h - coilR - 0.02, 0.02, coilR * 0.82, coilR * 0.82, openW, 14, 'x', 'chrome', 'detail', 0);

    // Rolled-down corrugated slats from openBottomY to doorTopY
    const openBottomY = openAmt * (doorTopY * 0.86);
    const activeH = Math.max(0.18, doorTopY - openBottomY);
    const slatCount = Math.max(3, Math.round(activeH / 0.14));
    for (let s = 0; s < slatCount; s++) {
      const sy = openBottomY + ((s + 0.5) / slatCount) * activeH;
      b.addBox(0, sy, 0, openW, activeH / slatCount - 0.008, 0.036, { materialRole: s === 0 ? 'warningYellow' : 'secondary', layer: 'body' });
    }

    if (isDock) {
      // Laminated rubber dock bumper blocks + Dock bay sign + Red/Green traffic light box
      for (const sx of [-1, 1]) {
        b.addBox(sx * (openW * 0.5 + 0.09), 0.26, d * 0.5 + 0.08, 0.18, 0.42, 0.18, { materialRole: 'rubber', layer: 'detail' });
      }
      objCreateSignPlane(group, 'Bay 04', 0.48, 0.18, '#f5c733', '#161a1f', {
        x: 0,
        y: h - 0.16,
        z: d * 0.5 + 0.12
      });
      b.addBox(w * 0.5 + 0.12, h * 0.72, d * 0.5 + 0.08, 0.16, 0.34, 0.14, { materialRole: 'warningYellow', layer: 'detail' });
      b.addCylinder(w * 0.5 + 0.12, h * 0.72 + 0.07, d * 0.5 + 0.16, 0.042, 0.042, 0.02, 10, 'z', openAmt > 0.5 ? 'darkMetal' : 'signalRed', 'detail', 0);
      b.addCylinder(w * 0.5 + 0.12, h * 0.72 - 0.07, d * 0.5 + 0.16, 0.042, 0.042, 0.02, 10, 'z', openAmt > 0.5 ? 'signalGreen' : 'darkMetal', 'detail', 0);
      if (lampLit) {
        meta.lightSources.push({
          id: 'dock_traffic_signal',
          position: [w * 0.5 + 0.12, h * 0.72, d * 0.5 + 0.24],
          color: openAmt > 0.5 ? '#59ff9a' : '#ff5252',
          intensity: 0.6,
          range: 3.5,
          enabled: true
        });
      }
    } else {
      // Protective yellow safety guard bollards + manual chain hoist loop
      for (const sx of [-1, 1]) {
        b.addCylinder(sx * (w * 0.5 + 0.14), 0.48, d * 0.5 + 0.18, 0.065, 0.065, 0.96, 12, 'y', 'warningYellow', 'detail', 0);
      }
      b.addCylinder(w * 0.5 - 0.06, doorTopY * 0.55, d * 0.5 + 0.06, 0.012, 0.012, doorTopY * 0.82, 8, 'y', 'chrome', 'detail', 0);
    }
    dciPushDoorAnchors(meta, w, h, d);
    return;
  }

  if (style === 'pvc_industrial_strip_curtain_door') {
    const jambW = 0.09;
    const openW = Math.max(0.7, w - jambW * 2);
    const doorH = h - 0.14;
    b.addBox(-w * 0.5 + jambW * 0.5, h * 0.5, 0, jambW, h, d, { materialRole: 'chrome', layer: 'body' });
    b.addBox(w * 0.5 - jambW * 0.5, h * 0.5, 0, jambW, h, d, { materialRole: 'chrome', layer: 'body' });
    b.addBox(0, h - 0.07, 0, w, 0.14, d + 0.04, { materialRole: 'chrome', layer: 'body' });

    // Row of overlapping hanging flexible PVC thermal strips parted near center by openAmt
    const stripCount = Math.max(6, Math.round(openW * 5));
    const stripW = (openW / stripCount) * 1.15;
    for (let i = 0; i < stripCount; i++) {
      const frac = (i + 0.5) / stripCount - 0.5;
      const sx = frac * openW * (1 - openAmt * 0.42) + Math.sign(frac || 1) * openAmt * openW * 0.22;
      const swingRotX = Math.sin(i * 1.7 + openAmt * 3) * (6 + openAmt * 18);
      const sz = (i % 2 === 0 ? 0.012 : -0.012);
      b.addBox(sx, doorH * 0.5, sz, stripW, doorH - 0.04, 0.01, {
        materialRole: (i === 0 || i === stripCount - 1) ? 'warningYellow' : 'glass',
        layer: 'detail',
        rotXDeg: swingRotX
      });
    }
    dciPushDoorAnchors(meta, w, h, d);
    return;
  }

  if (style === 'aircraft_hangar_bifold_door') {
    const jambW = 0.16;
    const openW = Math.max(1.2, w - jambW * 2);
    const doorH = h - 0.22;
    const halfH = doorH * 0.5;
    const foldRad = openAmt * 1.18;
    b.addBox(-w * 0.5 + jambW * 0.5, h * 0.5, 0, jambW, h, d, { materialRole: 'frame', layer: 'body' });
    b.addBox(w * 0.5 - jambW * 0.5, h * 0.5, 0, jambW, h, d, { materialRole: 'frame', layer: 'body' });
    b.addBox(0, h - 0.11, 0, w, 0.22, d + 0.06, { materialRole: 'frame', layer: 'body' });

    // Bi-fold upper leaf folding outward + lower leaf hanging downward from mid-hinge
    const upY = doorH - (halfH * 0.5) * Math.cos(foldRad);
    const upZ = (halfH * 0.5) * Math.sin(foldRad);
    const hingeY = doorH - halfH * Math.cos(foldRad);
    const hingeZ = halfH * Math.sin(foldRad);
    const lowY = hingeY - (halfH * 0.5) * Math.cos(foldRad);
    const lowZ = hingeZ - (halfH * 0.5) * Math.sin(foldRad);

    b.addBox(0, upY, upZ, openW, halfH, 0.08, { materialRole: 'secondary', layer: 'body', rotXDeg: -(foldRad * 180) / Math.PI });
    b.addBox(0, lowY, lowZ, openW, halfH, 0.08, { materialRole: 'secondary', layer: 'body', rotXDeg: (foldRad * 180) / Math.PI });
    // Structural steel ribs + warning yellow hazard bottom beam
    const ribs = Math.max(3, Math.round(openW / 0.8));
    for (let r = 0; r < ribs; r++) {
      const rx = -openW * 0.44 + (r / Math.max(1, ribs - 1)) * (openW * 0.88);
      b.addBox(rx, upY, upZ, 0.06, halfH, 0.11, { materialRole: 'darkMetal', layer: 'detail', rotXDeg: -(foldRad * 180) / Math.PI });
    }
    b.addBox(0, Math.max(0.08, lowY - (halfH * 0.44) * Math.cos(foldRad)), lowZ - (halfH * 0.44) * Math.sin(foldRad), openW, 0.14, 0.1, {
      materialRole: 'warningYellow',
      layer: 'detail',
      rotXDeg: (foldRad * 180) / Math.PI
    });
    dciPushDoorAnchors(meta, w, h, d);
    return;
  }

  // Hinged utility/freezer/chainlink doors
  const frame = dciAddCommercialFrame(b, w, h, d, style === 'walk_in_freezer_cooler_door' ? 'chrome' : 'darkMetal', 0.09, 0);
  const doorH = frame.clearTopY - frame.sillTop - 0.01;
  const openDeg = openAmt * 95;
  const hx = -frame.openW * 0.5;
  const hz = d * 0.25;
  const leafW = frame.openW - 0.015;

  if (style === 'walk_in_freezer_cooler_door') {
    // Thick insulated stainless door with 3 heavy cam-lift hinges, latch & glowing temp readout
    dciAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, frame.sillTop + doorH * 0.5, 0, leafW, doorH, 0.11, { materialRole: 'chrome', layer: 'body' });
    dciAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, frame.sillTop + doorH * 0.5, -0.056, leafW + 0.03, doorH + 0.02, 0.02, { materialRole: 'rubber', layer: 'detail' });
    for (const frac of [0.18, 0.5, 0.82]) {
      dciAddHingedBox(b, hx, hz, 'left', openDeg, 0.1, frame.sillTop + doorH * frac, 0.065, 0.2, 0.055, 0.03, { materialRole: 'secondary', layer: 'detail' });
    }
    dciAddHingedBox(b, hx, hz, 'left', openDeg, leafW - 0.1, 1.0, 0.075, 0.07, 0.24, 0.06, { materialRole: 'darkMetal', layer: 'detail' });
    dciAddHingedBox(b, hx, hz, 'left', openDeg, leafW - 0.1, 1.0, -0.075, 0.075, 0.075, 0.055, { materialRole: 'safetyRed', layer: 'detail' });
    b.addBox(w * 0.5 + 0.09, h * 0.68, d * 0.5 + 0.02, 0.18, 0.14, 0.05, { materialRole: 'darkMetal', layer: 'detail' });
    objCreateScreenPlane(group, 'terminal', 0.13, 0.08, '#6ef7ff', 'clean', 42, {
      x: w * 0.5 + 0.09,
      y: h * 0.68,
      z: d * 0.5 + 0.048
    });
  } else if (style === 'heavy_chainlink_security_gate_door') {
    // Tubular steel perimeter frame + vertical/diagonal wire-mesh bars + padlock hasp
    dciAddHingedBox(b, hx, hz, 'left', openDeg, 0.025, frame.sillTop + doorH * 0.5, 0, 0.05, doorH, 0.045, { materialRole: 'chrome', layer: 'body' });
    dciAddHingedBox(b, hx, hz, 'left', openDeg, leafW - 0.025, frame.sillTop + doorH * 0.5, 0, 0.05, doorH, 0.045, { materialRole: 'chrome', layer: 'body' });
    dciAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, frame.sillTop + 0.025, 0, leafW, 0.05, 0.045, { materialRole: 'chrome', layer: 'body' });
    dciAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, frame.sillTop + doorH - 0.025, 0, leafW, 0.05, 0.045, { materialRole: 'chrome', layer: 'body' });
    dciAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, frame.sillTop + doorH * 0.5, 0, leafW * 1.15, 0.036, 0.03, { materialRole: 'chrome', layer: 'detail', rotZDeg: 52 });
    const bars = Math.max(5, Math.round(leafW * 7));
    for (let i = 1; i < bars; i++) {
      dciAddHingedBox(b, hx, hz, 'left', openDeg, (i / bars) * leafW, frame.sillTop + doorH * 0.5, 0, 0.012, doorH - 0.08, 0.012, { materialRole: 'secondary', layer: 'detail' });
    }
    for (let r = 1; r <= 5; r++) {
      dciAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, frame.sillTop + (r / 6) * doorH, 0, leafW - 0.08, 0.012, 0.012, { materialRole: 'secondary', layer: 'detail' });
    }
    dciAddHingedBox(b, hx, hz, 'left', openDeg, leafW - 0.06, 1.0, 0.035, 0.06, 0.09, 0.04, { materialRole: 'brass', layer: 'detail' });
  } else {
    // rooftop_steel_utility_hatch_door
    dciAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, frame.sillTop + doorH * 0.5, 0, leafW, doorH, 0.055, { materialRole: 'secondary', layer: 'body' });
    for (let lv = 0; lv < 5; lv++) {
      dciAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, frame.sillTop + 0.18 + lv * 0.055, 0.028, leafW * 0.62, 0.024, 0.02, { materialRole: 'darkMetal', layer: 'detail', rotXDeg: 28 });
    }
    dciAddHingedBox(b, hx, hz, 'left', openDeg, leafW - 0.08, 0.98, 0.042, 0.11, 0.028, 0.04, { materialRole: 'chrome', layer: 'detail' });
    dciAddHingedBox(b, hx, hz, 'left', openDeg, leafW * 0.5, frame.sillTop + doorH * 0.72, 0.032, Math.min(0.45, leafW * 0.58), 0.14, 0.008, { materialRole: 'warningYellow', layer: 'detail' });
    objCreateSignPlane(group, 'Authorized Only', 0.42, 0.12, '#f5c733', '#15191d', {
      x: 0,
      y: h - 0.045,
      z: d * 0.5 + 0.025
    });
  }

  dciPushDoorAnchors(meta, w, h, d);
}

export function registerDoorsCommercialIndustrialFamilies() {
  registerObjectFamily({
    id: 'commercial_storefront_doors',
    categoryId: '31_architecture_structural',
    categories: ['31_architecture_structural', '09_commercial', 'office_public_interiors', '25_malls_libraries'],
    subcategory: 'Doors, Gates & Entryways',
    subcategories: ['Doors, Gates & Entryways'],
    label: 'Commercial, Storefront & Lobby Doors',
    description: 'Revolving glass lobby drums, automatic sliding mall doors, storefront push-bar double doors, hospital porthole doors, kitchen swing doors, padded cinema doors, frameless office suites, and fire exits.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing'],
    locationContext: 'both',
    architecturalStyle: 'commercial',
    sizeClass: 'large',
    functionalRole: 'infrastructure',
    environmentTags: ['commercial', 'mall', 'lobby', 'office', 'clinic'],
    tags: ['storefront_door', 'revolving_door', 'automatic_door', 'fire_exit', 'hospital_door', 'cinema_door', 'snap'],
    materialSlots: ['primary', 'secondary', 'chrome', 'brass', 'glass', 'darkMetal', 'rubber', 'safetyRed', 'upholstery', 'whiteTrim', 'lampGlow', 'signalGreen'],
    schema: [
      { group: 'Commercial Door Setup', tab: 'structure' },
      {
        key: 'doorStyle',
        label: 'Commercial Door Type',
        type: 'select',
        tab: 'structure',
        default: 'glass_revolving_lobby_door',
        options: [
          ['glass_revolving_lobby_door', 'Glass Revolving Lobby Door'],
          ['automatic_sliding_mall_doors', 'Automatic Sliding Mall Doors'],
          ['aluminum_storefront_double_doors', 'Aluminum Storefront Double Doors'],
          ['hospital_double_swing_doors', 'Hospital Porthole Double Doors'],
          ['stainless_restaurant_kitchen_door', 'Stainless Kitchen Chef Door'],
          ['cinema_padded_auditorium_door', 'Padded Cinema Auditorium Doors'],
          ['office_frameless_glass_suite_door', 'Frameless Glass Office Suite Door'],
          ['emergency_panic_fire_exit_door', 'Emergency Panic Fire Exit Door']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 1.1, max: 3.4, step: 0.05, unit: 'm', default: 2.1 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 2.1, max: 3.4, step: 0.05, unit: 'm', default: 2.6 },
      { key: 'depth', label: 'Frame Depth', type: 'range', tab: 'structure', min: 0.14, max: 2.4, step: 0.02, unit: 'm', default: 0.24 },
      { key: 'openAmount', label: 'Open / Rotation State', type: 'range', tab: 'details', min: 0, max: 1, step: 0.05, unit: 'ratio', default: 0.35 },
      { key: 'lampLit', label: 'Header / Exit Lights Lit', type: 'toggle', tab: 'details', default: true }
    ],
    presets: [
      { id: 'glass_revolving_lobby_door', label: 'Glass Revolving Lobby Door', locationContext: 'both', paletteFamily: 'modern_corporate', glassColor: '#c9ecff', params: { doorStyle: 'glass_revolving_lobby_door', width: 2.6, height: 2.75, depth: 2.1, openAmount: 0.25, lampLit: true } },
      { id: 'automatic_sliding_mall_doors', label: 'Automatic Sliding Mall Doors', locationContext: 'both', paletteFamily: 'modern_corporate', glassColor: '#cdeeff', params: { doorStyle: 'automatic_sliding_mall_doors', width: 3.0, height: 2.75, openAmount: 0.55, lampLit: true } },
      { id: 'aluminum_storefront_double_doors', label: 'Aluminum Storefront Double Doors', locationContext: 'both', paletteFamily: 'modern_corporate', glassColor: '#d0effc', params: { doorStyle: 'aluminum_storefront_double_doors', width: 2.1, height: 2.65, openAmount: 0.3, lampLit: true } },
      { id: 'hospital_double_swing_doors', label: 'Hospital Porthole Double Doors', locationContext: 'interior', paletteFamily: 'clean_medical_office', primaryColor: '#e2ebf0', params: { doorStyle: 'hospital_double_swing_doors', width: 2.2, height: 2.45, openAmount: 0.25 } },
      { id: 'stainless_restaurant_kitchen_door', label: 'Stainless Kitchen Chef Door', locationContext: 'interior', paletteFamily: 'modern_corporate', chromeColor: '#cfd7df', params: { doorStyle: 'stainless_restaurant_kitchen_door', width: 1.85, height: 2.32, openAmount: 0.28 } },
      { id: 'cinema_padded_auditorium_door', label: 'Padded Cinema Auditorium Doors', locationContext: 'interior', paletteFamily: 'vibrant_arcade', safetyRedColor: '#8d1d24', upholsteryColor: '#691218', params: { doorStyle: 'cinema_padded_auditorium_door', width: 2.05, height: 2.65, openAmount: 0.25, lampLit: true } },
      { id: 'office_frameless_glass_suite_door', label: 'Frameless Glass Office Suite Door', locationContext: 'interior', paletteFamily: 'clean_medical_office', glassColor: '#c6eaff', params: { doorStyle: 'office_frameless_glass_suite_door', width: 1.95, height: 2.55, openAmount: 0.32 } },
      { id: 'emergency_panic_fire_exit_door', label: 'Emergency Panic Fire Exit Door', locationContext: 'both', paletteFamily: 'industrial_alley', safetyRedColor: '#b82522', params: { doorStyle: 'emergency_panic_fire_exit_door', width: 1.25, height: 2.45, openAmount: 0.22, lampLit: true } }
    ],
    buildGeometry: dciBuildCommercialStorefrontDoors
  });

  registerObjectFamily({
    id: 'industrial_garage_utility_doors',
    categoryId: '31_architecture_structural',
    categories: ['31_architecture_structural', '11_industrial', '10_residential', '26_trades_plumbing_electrical'],
    subcategory: 'Doors, Gates & Entryways',
    subcategories: ['Doors, Gates & Entryways'],
    label: 'Garage, Roll-Up, Dock & Utility Doors',
    description: 'Sectional garage doors, steel roll-up shutters, cushioned loading dock seals, walk-in freezer doors, Pvc strip curtains, chainlink gates, hangar bi-folds, and steel utility doors.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing'],
    locationContext: 'both',
    architecturalStyle: 'industrial',
    sizeClass: 'large',
    functionalRole: 'infrastructure',
    environmentTags: ['industrial_interior', 'warehouse', 'garage', 'electrical_room', 'plumbing_mechanical'],
    tags: ['garage_door', 'rollup_door', 'loading_dock', 'freezer_door', 'strip_curtain', 'hangar_door', 'snap'],
    materialSlots: ['primary', 'secondary', 'frame', 'chrome', 'darkMetal', 'rubber', 'warningYellow', 'safetyRed', 'glass', 'whiteTrim', 'signalRed', 'signalGreen', 'brass'],
    schema: [
      { group: 'Industrial Door Parameters', tab: 'structure' },
      {
        key: 'doorStyle',
        label: 'Door Mechanism Type',
        type: 'select',
        tab: 'structure',
        default: 'sectional_residential_garage_door',
        options: [
          ['sectional_residential_garage_door', 'Sectional Overhead Garage Door'],
          ['industrial_corrugated_rollup_door', 'Corrugated Steel Roll-Up Door'],
          ['loading_dock_bay_door_seal', 'Loading Dock Bay Seal & Signal'],
          ['walk_in_freezer_cooler_door', 'Walk-In Cooler / Freezer Door'],
          ['pvc_industrial_strip_curtain_door', 'Pvc Industrial Strip Curtain'],
          ['heavy_chainlink_security_gate_door', 'Chainlink Cage Security Gate'],
          ['aircraft_hangar_bifold_door', 'Bi-Fold Hangar & Workshop Door'],
          ['rooftop_steel_utility_hatch_door', 'Louvered Steel Utility Door']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 1.0, max: 5.0, step: 0.1, unit: 'm', default: 2.8 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 2.1, max: 4.2, step: 0.05, unit: 'm', default: 2.65 },
      { key: 'depth', label: 'Frame Depth', type: 'range', tab: 'structure', min: 0.16, max: 0.9, step: 0.02, unit: 'm', default: 0.28 },
      { key: 'openAmount', label: 'Lift / Fold / Swing Open', type: 'range', tab: 'details', min: 0, max: 1, step: 0.05, unit: 'ratio', default: 0.3 },
      { key: 'lampLit', label: 'Indicator Signals Lit', type: 'toggle', tab: 'details', default: true }
    ],
    presets: [
      { id: 'sectional_residential_garage_door', label: 'Sectional Overhead Garage Door', locationContext: 'both', paletteFamily: 'residential', primaryColor: '#ebeff2', params: { doorStyle: 'sectional_residential_garage_door', width: 2.9, height: 2.55, openAmount: 0.3 } },
      { id: 'industrial_corrugated_rollup_door', label: 'Corrugated Steel Roll-Up Door', locationContext: 'both', paletteFamily: 'industrial_alley', secondaryColor: '#8d969f', params: { doorStyle: 'industrial_corrugated_rollup_door', width: 3.1, height: 3.3, openAmount: 0.35 } },
      { id: 'loading_dock_bay_door_seal', label: 'Loading Dock Bay Seal & Signal', locationContext: 'both', paletteFamily: 'industrial_alley', secondaryColor: '#7b848e', params: { doorStyle: 'loading_dock_bay_door_seal', width: 3.2, height: 3.25, depth: 0.42, openAmount: 0.55, lampLit: true } },
      { id: 'walk_in_freezer_cooler_door', label: 'Walk-In Cooler / Freezer Door', locationContext: 'interior', paletteFamily: 'clean_medical_office', chromeColor: '#d0d8e0', params: { doorStyle: 'walk_in_freezer_cooler_door', width: 1.35, height: 2.35, depth: 0.24, openAmount: 0.25 } },
      { id: 'pvc_industrial_strip_curtain_door', label: 'Pvc Industrial Strip Curtain', locationContext: 'interior', paletteFamily: 'industrial_alley', glassColor: '#dcf2f7', params: { doorStyle: 'pvc_industrial_strip_curtain_door', width: 2.3, height: 2.65, openAmount: 0.25 } },
      { id: 'heavy_chainlink_security_gate_door', label: 'Chainlink Cage Security Gate', locationContext: 'both', paletteFamily: 'industrial_alley', chromeColor: '#b5bec7', params: { doorStyle: 'heavy_chainlink_security_gate_door', width: 1.45, height: 2.35, openAmount: 0.35 } },
      { id: 'aircraft_hangar_bifold_door', label: 'Bi-Fold Hangar & Workshop Door', locationContext: 'both', paletteFamily: 'industrial_alley', secondaryColor: '#69727b', params: { doorStyle: 'aircraft_hangar_bifold_door', width: 4.4, height: 3.6, depth: 0.36, openAmount: 0.4 } },
      { id: 'rooftop_steel_utility_hatch_door', label: 'Louvered Steel Utility Door', locationContext: 'both', paletteFamily: 'industrial_alley', secondaryColor: '#68717a', params: { doorStyle: 'rooftop_steel_utility_hatch_door', width: 1.15, height: 2.25, openAmount: 0.22 } }
    ],
    buildGeometry: dciBuildIndustrialGarageUtilityDoors
  });
}

import { clamp } from '../utils.js';
import { registerObjectFamily } from '../core/registry.js';

function ctsAddDiningChair(b, cx, cz, rotYDeg, roleWood = 'wood', roleSeat = 'upholstery', isArmchair = false) {
  const rad = (rotYDeg * Math.PI) / 180;
  const rot = (lx, lz) => [
    cx + lx * Math.cos(rad) + lz * Math.sin(rad),
    cz - lx * Math.sin(rad) + lz * Math.cos(rad)
  ];
  for (const [lx, lz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) {
    const [wx, wz] = rot(lx, lz);
    b.addCylinder(wx, 0.22, wz, 0.018, 0.014, 0.44, 7, 'y', roleWood, 'body');
  }
  b.addChamferBox(cx, 0.455, cz, 0.44, 0.04, 0.44, 0.012, { materialRole: roleSeat, layer: 'body', rotYDeg });
  for (let i = -2; i <= 2; i++) {
    const [bx, bz] = rot(i * 0.072, -0.19);
    b.addCylinder(bx, 0.68, bz, 0.012, 0.012, 0.43, 6, 'y', roleWood, 'detail');
  }
  const [crx, crz] = rot(0, -0.19);
  b.addBox(crx, 0.9, crz, 0.44, 0.055, 0.04, { materialRole: roleWood, layer: 'body', rotYDeg });
  if (isArmchair) {
    for (const side of [-1, 1]) {
      const [ax, az] = rot(side * 0.21, 0.02);
      b.addBox(ax, 0.64, az, 0.036, 0.03, 0.38, { materialRole: roleWood, layer: 'detail', rotYDeg });
      const [px, pz] = rot(side * 0.21, 0.17);
      b.addCylinder(px, 0.54, pz, 0.014, 0.014, 0.18, 7, 'y', roleWood, 'detail');
    }
  }
}

function ctsBuildCabinetryBarsStorage(group, cfg, b, mats, meta) {
  const mode = cfg.cabinetStyle || 'corner_diagonal_cabinet';
  const w = clamp(cfg.width || 1.12, 0.55, 2.2);
  const h = clamp(cfg.height || 1.98, 0.78, 2.45);
  const d = clamp(cfg.depth || 0.68, 0.36, 1.05);
  const lit = cfg.lampLit !== false;
  meta.interaction = { interactable: true, actionType: 'open_cabinetry' };

  if (mode === 'corner_diagonal_cabinet') {
    b.addBox(0, 0.05, 0, w * 0.88, 0.1, d * 0.88, { materialRole: 'darkMetal', layer: 'body', rotYDeg: 45 });
    b.addChamferBox(0, 0.47, 0, w, 0.76, d * 0.95, 0.18, { materialRole: 'wood', layer: 'body' });
    b.addChamferBox(0, 0.87, 0.02, w + 0.05, 0.048, d + 0.04, 0.19, { materialRole: 'stone', layer: 'detail' });
    b.addBox(0, 0.47, d * 0.48, w * 0.46, 0.64, 0.025, { materialRole: 'primary', layer: 'detail' });
    b.addCylinder(w * 0.16, 0.64, d * 0.505, 0.012, 0.012, 0.024, 8, 'z', 'brass', 'detail');
    // Upper corner vitrine cabinet
    b.addChamferBox(0, 1.62, -d * 0.16, w * 0.82, 0.82, d * 0.62, 0.15, { materialRole: 'wood', layer: 'body' });
    b.addBox(0, 1.62, d * 0.155, w * 0.44, 0.68, 0.016, { materialRole: 'glass', layer: 'detail' });
    b.addBox(0, 2.04, -d * 0.16, w * 0.86, 0.055, d * 0.66, { materialRole: 'wood', layer: 'detail' });
    return;
  }

  if (mode === 'tall_pull_out_pantry') {
    b.addBox(0, h * 0.5, -0.04, w, h, d * 0.92, { materialRole: 'wood', layer: 'body' });
    b.addBox(-w * 0.25, h * 0.5, d * 0.43, w * 0.46, h - 0.1, 0.028, { materialRole: 'primary', layer: 'detail' });
    // Pulled-out pantry rack frame right side
    const px = w * 0.24;
    b.addBox(px, h * 0.5, d * 0.76, w * 0.44, h - 0.1, 0.028, { materialRole: 'primary', layer: 'detail' });
    b.addBox(px, h * 0.48, d * 0.44, 0.025, h - 0.22, d * 0.6, { materialRole: 'chrome', layer: 'detail' });
    for (let s = 0; s < 4; s++) {
      const sy = 0.28 + s * 0.42;
      b.addBox(px, sy, d * 0.46, w * 0.34, 0.022, d * 0.54, { materialRole: 'wood', layer: 'detail' });
      b.addCylinder(px - 0.06, sy + 0.08, d * 0.42, 0.036, 0.036, 0.12, 8, 'y', 'glass', 'detail');
      b.addCylinder(px + 0.05, sy + 0.08, d * 0.54, 0.032, 0.032, 0.11, 8, 'y', 'safetyRed', 'detail');
    }
    return;
  }

  if (mode === 'wine_cubby_microwave_hutch') {
    b.addBox(0, 0.44, 0, w, 0.88, d, { materialRole: 'wood', layer: 'body' });
    b.addBox(0, 0.9, 0.02, w + 0.04, 0.045, d + 0.04, { materialRole: 'stone', layer: 'detail' });
    // Grid of wine cubbies bottom center
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        const bx = -w * 0.34 + c * (w * 0.225);
        const by = 0.24 + r * 0.18;
        b.addBox(bx, by, d * 0.48, w * 0.17, 0.12, 0.04, { materialRole: 'darkMetal', layer: 'detail' });
        if ((r + c) % 2 === 0) {
          b.addCylinder(bx, by, d * 0.44, 0.026, 0.036, 0.26, 8, 'z', 'signalGreen', 'detail');
        }
      }
    }
    // Upper hutch microwave alcove
    b.addBox(0, 1.54, -d * 0.1, w, 0.92, d * 0.64, { materialRole: 'wood', layer: 'body' });
    b.addBox(0, 1.24, 0.02, w * 0.56, 0.34, 0.36, { materialRole: 'chrome', layer: 'detail' });
    b.addBox(-0.06, 1.24, 0.205, w * 0.34, 0.22, 0.015, { materialRole: 'glass', layer: 'detail' });
    return;
  }

  if (mode === 'wrought_iron_bakers_rack') {
    b.addSupportLegs(0, 0, h, w * 0.92, d * 0.86, 0.026, 'darkMetal', 0);
    b.addBox(0, 0.86, 0, w, 0.048, d, { materialRole: 'wood', layer: 'body' });
    b.addBox(0, 0.26, 0, w * 0.92, 0.028, d * 0.86, { materialRole: 'darkMetal', layer: 'detail' });
    b.addBox(0, 1.38, -d * 0.16, w * 0.92, 0.032, d * 0.5, { materialRole: 'wood', layer: 'detail' });
    b.addBox(0, 1.72, -d * 0.18, w * 0.92, 0.028, d * 0.42, { materialRole: 'darkMetal', layer: 'detail' });
    // Decorative top scroll arc + pots
    b.addPrismRing(0, h, -d * 0.42, w * 0.38, w * 0.34, 0.022, 12, 'z', 'darkMetal', 'detail');
    b.addCylinder(-w * 0.25, 0.96, 0, 0.095, 0.095, 0.14, 12, 'y', 'copper', 'detail');
    b.addCylinder(w * 0.22, 1.46, -d * 0.16, 0.05, 0.06, 0.14, 10, 'y', 'whiteTrim', 'detail');
    return;
  }

  if (mode === 'midcentury_buffet_sideboard') {
    b.addSupportLegs(0, 0, 0.24, w * 0.88, d * 0.78, 0.038, 'wood', 0);
    b.addChamferBox(0, 0.56, 0, w, 0.64, d, 0.015, { materialRole: 'wood', layer: 'body' });
    b.addSlattedArray(-w * 0.3, 0.56, d * 0.505, w * 0.32, 6, 0.026, 0.54, 0.018, 'x', 'secondary', 'detail', 0);
    b.addDrawerStack(w * 0.24, 0.28, 0.01, w * 0.42, 0.56, d * 0.96, 3, { bodyRole: 'wood', frontRole: 'primary', handleRole: 'brass', handleStyle: 'knob' });
    b.addCylinder(-w * 0.24, 0.93, 0, 0.16, 0.09, 0.09, 12, 'y', 'whiteTrim', 'detail');
    return;
  }

  if (mode === 'illuminated_home_dry_bar') {
    b.addBox(0, 0.48, 0, w, 0.96, d, { materialRole: 'wood', layer: 'body' });
    b.addBox(0, 0.98, 0.06, w + 0.06, 0.055, d + 0.12, { materialRole: 'stone', layer: 'detail' });
    b.addPipeSegment(-w * 0.48, 0.16, d * 0.62, w * 0.48, 0.16, d * 0.62, 0.018, 8, 'brass', 'detail');
    b.addBox(0, 1.54, -d * 0.26, w, 1.12, d * 0.46, { materialRole: 'wood', layer: 'body' });
    b.addBox(0, 1.52, -d * 0.02, w * 0.88, 0.82, 0.016, { materialRole: 'glass', layer: 'detail' });
    b.addBox(0, 1.98, -d * 0.02, w * 0.82, 0.025, 0.06, { materialRole: lit ? 'lampGlow' : 'darkMetal', layer: 'detail' });
    // Bottles on lit bar shelf
    for (let i = -2; i <= 2; i++) {
      b.addCylinder(i * 0.14, 1.48, -d * 0.12, 0.016, 0.038, 0.22, 8, 'y', i % 2 === 0 ? 'signalAmber' : 'signalGreen', 'detail');
    }
    if (lit) {
      meta.lightSources.push({ id: 'dry_bar_sconce', type: 'point', positionMeters: [0, 1.88, 0.15], color: '#ffe3a8', intensity: 1.2, rangeMeters: 3.2, enabled: true });
    }
    return;
  }

  if (mode === 'rolling_brass_bar_cart') {
    b.addCasterWheels(0, 0, w * 0.82, d * 0.78, 0.042, 'rubber', 'brass', 0);
    b.addSupportLegs(0, 0.08, 0.82, w * 0.82, d * 0.78, 0.024, 'brass', 0);
    b.addBox(0, 0.24, 0, w * 0.88, 0.018, d * 0.82, { materialRole: 'glass', layer: 'detail' });
    b.addBox(0, 0.78, 0, w * 0.88, 0.018, d * 0.82, { materialRole: 'glass', layer: 'detail' });
    b.addPrismRing(0, 0.84, 0, 0.18, 0.17, 0.05, 4, 'y', 'brass', 'detail');
    b.addCylinder(-w * 0.2, 0.91, 0, 0.048, 0.055, 0.22, 10, 'y', 'glass', 'detail');
    b.addCylinder(w * 0.2, 0.88, 0, 0.035, 0.028, 0.16, 10, 'y', 'chrome', 'detail');
    return;
  }

  // glass_front_curio_cabinet
  b.addBox(0, 0.12, 0, w * 0.96, 0.24, d * 0.96, { materialRole: 'wood', layer: 'body' });
  b.addBox(0, 1.12, -d * 0.44, w * 0.94, 1.78, 0.04, { materialRole: 'wood', layer: 'body' });
  b.addSupportLegs(0, 0.24, 2.0, w * 0.88, d * 0.88, 0.045, 'wood', 0);
  b.addBox(0, 1.12, d * 0.44, w * 0.86, 1.72, 0.016, { materialRole: 'glass', layer: 'detail' });
  b.addBox(-w * 0.44, 1.12, 0, 0.016, 1.72, d * 0.84, { materialRole: 'glass', layer: 'detail' });
  b.addBox(w * 0.44, 1.12, 0, 0.016, 1.72, d * 0.84, { materialRole: 'glass', layer: 'detail' });
  for (const sy of [0.68, 1.12, 1.56]) {
    b.addBox(0, sy, 0, w * 0.84, 0.014, d * 0.8, { materialRole: 'glass', layer: 'detail' });
    b.addCylinder(-w * 0.16, sy + 0.08, 0, 0.06, 0.04, 0.14, 10, 'y', sy > 1.2 ? 'brass' : 'accent', 'detail');
  }
  b.addBox(0, 2.04, 0, w + 0.06, 0.08, d + 0.06, { materialRole: 'wood', layer: 'detail' });
}

function ctsBuildDiningFurnitureTabletop(group, cfg, b, mats, meta) {
  const mode = cfg.diningStyle || 'round_pedestal_dining_table';
  const w = clamp(cfg.width || 1.38, 0.42, 2.5);
  const h = clamp(cfg.height || 0.76, 0.24, 1.12);
  const d = clamp(cfg.depth || 1.18, 0.36, 1.85);
  meta.interaction = { interactable: true, actionType: 'sit_or_serve_dining' };

  if (mode === 'round_pedestal_dining_table') {
    const r = Math.min(w, d) * 0.5;
    b.addBox(0, 0.045, 0, r * 1.15, 0.09, 0.12, { materialRole: 'wood', layer: 'body' });
    b.addBox(0, 0.045, 0, 0.12, 0.09, r * 1.15, { materialRole: 'wood', layer: 'body' });
    b.addCylinder(0, h * 0.48, 0, 0.11, 0.17, h - 0.1, 12, 'y', 'wood', 'body');
    b.addCylinder(0, h - 0.025, 0, r, r, 0.05, 16, 'y', 'wood', 'body');
    b.addBox(0, h + 0.006, 0, r * 1.65, 0.008, 0.26, { materialRole: 'fabric', layer: 'detail' });
    return;
  }

  if (mode === 'farmhouse_trestle_dining_table') {
    for (const sx of [-w * 0.34, w * 0.34]) {
      b.addBox(sx, 0.04, 0, 0.1, 0.08, d * 0.78, { materialRole: 'wood', layer: 'body' });
      b.addBox(sx, h * 0.48, -d * 0.14, 0.08, h * 0.86, 0.08, { materialRole: 'wood', layer: 'body', rotXDeg: 18 });
      b.addBox(sx, h * 0.48, d * 0.14, 0.08, h * 0.86, 0.08, { materialRole: 'wood', layer: 'body', rotXDeg: -18 });
    }
    b.addBox(0, 0.24, 0, w * 0.74, 0.075, 0.075, { materialRole: 'wood', layer: 'detail' });
    b.addChamferBox(0, h - 0.032, 0, w, 0.064, d, 0.015, { materialRole: 'wood', layer: 'body' });
    return;
  }

  if (mode === 'retro_diner_booth_seating') {
    // Center chrome pedestal Formica diner table + dual facing padded booths
    b.addCylinder(0, 0.02, 0, 0.24, 0.26, 0.04, 12, 'y', 'chrome', 'body');
    b.addCylinder(0, 0.38, 0, 0.045, 0.045, 0.7, 10, 'y', 'chrome', 'body');
    b.addChamferBox(0, 0.74, 0, w * 0.72, 0.045, d * 0.48, 0.016, { materialRole: 'whiteTrim', layer: 'body' });
    b.addBox(0, 0.74, 0, w * 0.735, 0.025, d * 0.495, { materialRole: 'chrome', layer: 'detail' });
    for (const side of [-1, 1]) {
      const bz = side * (d * 0.42);
      b.addBox(0, 0.2, bz, w * 0.92, 0.4, d * 0.34, { materialRole: 'frame', layer: 'body' });
      b.addChamferBox(0, 0.44, bz, w * 0.92, 0.1, d * 0.36, 0.016, { materialRole: 'upholstery', layer: 'detail' });
      b.addBox(0, 0.72, bz + side * (d * 0.14), w * 0.92, 0.58, 0.11, { materialRole: 'upholstery', layer: 'body' });
      b.addSlattedArray(0, 0.74, bz + side * (d * 0.08), w * 0.76, 5, 0.035, 0.48, 0.018, 'x', 'whiteTrim', 'detail', 0);
    }
    return;
  }

  if (mode === 'breakfast_nook_corner_bench') {
    b.addBox(0, 0.42, -d * 0.38, w, 0.84, 0.42, { materialRole: 'wood', layer: 'body' });
    b.addBox(-w * 0.38, 0.42, 0.08, 0.42, 0.84, d * 0.76, { materialRole: 'wood', layer: 'body' });
    b.addBox(0, 0.46, -d * 0.32, w * 0.94, 0.07, 0.36, { materialRole: 'upholstery', layer: 'detail' });
    b.addBox(-w * 0.32, 0.46, 0.1, 0.36, 0.07, d * 0.68, { materialRole: 'upholstery', layer: 'detail' });
    b.addSupportLegs(w * 0.1, 0, 0.72, w * 0.48, d * 0.46, 0.05, 'wood', d * 0.12);
    b.addChamferBox(w * 0.1, 0.74, d * 0.12, w * 0.64, 0.048, d * 0.58, 0.014, { materialRole: 'wood', layer: 'body' });
    return;
  }

  if (mode === 'captains_bistro_dining_chairs') {
    ctsAddDiningChair(b, -w * 0.28, 0, 12, 'wood', 'upholstery', true);
    ctsAddDiningChair(b, w * 0.28, 0, -12, 'darkMetal', 'wood', false);
    return;
  }

  if (mode === 'wooden_baby_high_chair') {
    b.addBox(-0.18, 0.28, 0.02, 0.04, 0.56, 0.04, { materialRole: 'wood', layer: 'body', rotZDeg: -10 });
    b.addBox(0.18, 0.28, 0.02, 0.04, 0.56, 0.04, { materialRole: 'wood', layer: 'body', rotZDeg: 10 });
    b.addBox(0, 0.54, 0, 0.36, 0.045, 0.34, { materialRole: 'wood', layer: 'body' });
    b.addBox(0, 0.74, -0.15, 0.34, 0.38, 0.036, { materialRole: 'wood', layer: 'body' });
    b.addChamferBox(0, 0.72, 0.14, 0.44, 0.036, 0.24, 0.014, { materialRole: 'wood', layer: 'detail' });
    return;
  }

  if (mode === 'lazy_susan_tiered_cake_stand') {
    // Rotating turntable + 3-tier cake stand
    b.addCylinder(-w * 0.24, 0.015, 0, 0.16, 0.16, 0.018, 14, 'y', 'darkMetal', 'body');
    b.addCylinder(-w * 0.24, 0.032, 0, 0.2, 0.2, 0.022, 16, 'y', 'wood', 'body');
    b.addCylinder(-w * 0.26, 0.09, -0.04, 0.035, 0.035, 0.1, 8, 'y', 'safetyRed', 'detail');
    b.addCylinder(-w * 0.18, 0.085, 0.05, 0.03, 0.03, 0.09, 8, 'y', 'warningYellow', 'detail');

    const cx = w * 0.24;
    b.addCylinder(cx, 0.06, 0, 0.024, 0.055, 0.12, 10, 'y', 'chrome', 'body');
    b.addCylinder(cx, 0.13, 0, 0.16, 0.15, 0.018, 14, 'y', 'whiteTrim', 'detail');
    b.addCylinder(cx, 0.2, 0, 0.018, 0.022, 0.12, 10, 'y', 'chrome', 'body');
    b.addCylinder(cx, 0.265, 0, 0.12, 0.11, 0.018, 14, 'y', 'whiteTrim', 'detail');
    b.addCylinder(cx, 0.32, 0, 0.1, 0.1, 0.09, 12, 'y', 'glass', 'detail');
    return;
  }

  // formal_tabletop_dining_service
  b.addBox(0, 0.005, 0, w * 0.94, 0.01, d * 0.78, { materialRole: 'fabric', layer: 'body' });
  b.addCylinder(-w * 0.34, 0.06, 0, 0.05, 0.038, 0.1, 10, 'y', 'whiteTrim', 'detail');
  b.addBox(-w * 0.18, 0.035, 0.08, 0.12, 0.05, 0.075, { materialRole: 'whiteTrim', layer: 'detail' });
  b.addCylinder(-w * 0.04, 0.09, -0.06, 0.024, 0.03, 0.16, 8, 'y', 'wood', 'detail');
  b.addCylinder(0.03, 0.085, -0.06, 0.024, 0.03, 0.15, 8, 'y', 'darkMetal', 'detail');
  b.addCylinder(w * 0.16, 0.095, 0, 0.075, 0.065, 0.17, 12, 'y', 'chrome', 'detail');
  b.addCylinder(w * 0.32, 0.13, -0.04, 0.022, 0.036, 0.24, 9, 'y', 'signalGreen', 'detail');
  b.addCylinder(w * 0.38, 0.08, 0.07, 0.028, 0.018, 0.14, 10, 'y', 'glass', 'detail');
}

function ctsBuildAccentUtilityTables(group, cfg, b, mats, meta) {
  const mode = cfg.accentTableStyle || 'live_edge_coffee_table';
  const w = clamp(cfg.width || 1.24, 0.45, 2.2);
  const h = clamp(cfg.height || 0.48, 0.36, 1.55);
  const d = clamp(cfg.depth || 0.72, 0.36, 1.05);
  meta.interaction = { interactable: true, actionType: 'inspect_table_surface' };

  if (mode === 'live_edge_coffee_table') {
    for (const [lx, lz] of [[-w * 0.38, -d * 0.32], [w * 0.38, -d * 0.32], [-w * 0.38, d * 0.32], [w * 0.38, d * 0.32]]) {
      b.addPipeSegment(lx, 0, lz, lx * 0.88, h - 0.05, lz * 0.86, 0.014, 6, 'darkMetal', 'body');
    }
    b.addChamferBox(0, h - 0.03, 0, w, 0.06, d, 0.035, { materialRole: 'wood', layer: 'body' });
    b.addBox(0, h - 0.03, d * 0.45, w * 0.88, 0.058, 0.04, { materialRole: 'secondary', layer: 'detail' });
    b.addBox(-w * 0.22, h + 0.02, 0, 0.28, 0.04, 0.22, { materialRole: 'primary', layer: 'detail' });
    return;
  }

  if (mode === 'glass_top_coffee_table') {
    b.addBox(0, h * 0.48, 0, w * 0.56, h * 0.82, 0.05, { materialRole: 'wood', layer: 'body', rotYDeg: 32 });
    b.addBox(0, h * 0.48, 0, w * 0.56, h * 0.82, 0.05, { materialRole: 'brass', layer: 'body', rotYDeg: -32 });
    b.addBox(0, h - 0.014, 0, w, 0.028, d, { materialRole: 'glass', layer: 'detail' });
    return;
  }

  if (mode === 'steamer_trunk_coffee_table') {
    b.addBox(0, 0.04, 0, w * 0.94, 0.08, d * 0.9, { materialRole: 'darkMetal', layer: 'body' });
    b.addChamferBox(0, h * 0.5 + 0.04, 0, w, h - 0.08, d, 0.018, { materialRole: 'primary', layer: 'body' });
    for (const sx of [-w * 0.34, w * 0.34]) {
      b.addBox(sx, h * 0.52, 0, 0.065, h - 0.04, d + 0.02, { materialRole: 'wood', layer: 'detail' });
      b.addBox(sx, h * 0.54, d * 0.515, 0.055, 0.09, 0.022, { materialRole: 'brass', layer: 'detail' });
    }
    return;
  }

  if (mode === 'c_arm_drum_side_tables') {
    // C-shaped couch arm table left + fluted brass drum table right
    const cx = -w * 0.24;
    b.addBox(cx, 0.014, 0, 0.38, 0.028, 0.34, { materialRole: 'darkMetal', layer: 'body' });
    b.addBox(cx - 0.16, h * 0.5, 0, 0.032, h, 0.045, { materialRole: 'darkMetal', layer: 'body' });
    b.addBox(cx, h - 0.015, 0, 0.4, 0.03, 0.34, { materialRole: 'wood', layer: 'detail' });
    b.addCylinder(w * 0.26, h * 0.44, 0, 0.19, 0.2, h * 0.88, 12, 'y', 'copper', 'body');
    b.addCylinder(w * 0.26, h * 0.89, 0, 0.2, 0.2, 0.022, 12, 'y', 'brass', 'detail');
    return;
  }

  if (mode === 'marble_demilune_table') {
    for (const [lx, lz] of [[-w * 0.38, -d * 0.36], [w * 0.38, -d * 0.36], [0, d * 0.38]]) {
      b.addCylinder(lx, h * 0.48, lz, 0.024, 0.018, h - 0.05, 8, 'y', 'wood', 'body');
    }
    b.addBox(0, h - 0.028, -d * 0.14, w, 0.056, d * 0.62, { materialRole: 'stone', layer: 'body' });
    b.addCylinder(0, h - 0.028, -d * 0.14, w * 0.46, w * 0.46, 0.054, 12, 'y', 'stone', 'detail');
    return;
  }

  if (mode === 'folding_tv_tray_stand') {
    // Storage rack with stacked trays + 1 open tray table
    b.addSupportLegs(-w * 0.26, 0, 0.72, 0.38, 0.26, 0.026, 'wood', 0);
    for (let i = 0; i < 3; i++) {
      b.addBox(-w * 0.26, 0.44 + i * 0.02, -0.06 + i * 0.055, 0.48, 0.62, 0.022, { materialRole: 'wood', layer: 'detail', rotXDeg: 6 });
    }
    b.addBox(w * 0.24, 0.34, 0, 0.024, 0.68, 0.36, { materialRole: 'wood', layer: 'body', rotXDeg: 28 });
    b.addBox(w * 0.24, 0.34, 0, 0.024, 0.68, 0.36, { materialRole: 'wood', layer: 'body', rotXDeg: -28 });
    b.addBox(w * 0.24, 0.68, 0, 0.52, 0.028, 0.38, { materialRole: 'wood', layer: 'detail' });
    return;
  }

  if (mode === 'garage_steel_workbench') {
    b.addSupportLegs(0, 0, 0.88, w * 0.94, d * 0.88, 0.048, 'frame', 0);
    b.addBox(0, 0.2, 0, w * 0.92, 0.032, d * 0.84, { materialRole: 'darkMetal', layer: 'body' });
    b.addDrawerStack(0, 0.68, 0, w * 0.9, 0.2, d * 0.86, 2, { bodyRole: 'safetyRed', frontRole: 'safetyRed', handleRole: 'chrome' });
    b.addBox(0, 0.91, 0, w, 0.058, d, { materialRole: 'wood', layer: 'body' });
    b.addBox(0, 1.32, -d * 0.46, w, 0.76, 0.035, { materialRole: 'secondary', layer: 'body' });
    b.addBox(0, 1.72, -d * 0.32, w * 0.86, 0.05, 0.14, { materialRole: 'lampGlow', layer: 'detail' });
    return;
  }

  // cedar_garden_potting_bench
  b.addSupportLegs(0, 0, 0.88, w * 0.9, d * 0.84, 0.05, 'wood', 0);
  b.addSlattedArray(0, 0.24, 0, d * 0.72, 5, w * 0.88, 0.024, 0.08, 'z', 'wood', 'detail', 0);
  b.addBox(0, 0.89, 0, w, 0.04, d, { materialRole: 'wood', layer: 'body' });
  b.addBox(0, 0.96, -d * 0.46, w, 0.16, 0.032, { materialRole: 'wood', layer: 'detail' });
  b.addBox(0, 1.44, -d * 0.42, w, 0.03, 0.22, { materialRole: 'wood', layer: 'body' });
  b.addCylinder(-w * 0.28, 1.54, -d * 0.4, 0.065, 0.048, 0.14, 10, 'y', 'brick', 'detail');
  b.addCylinder(-w * 0.28, 1.63, -d * 0.4, 0.08, 0.055, 0.09, 8, 'y', 'foliage', 'detail');
}

function ctsBuildDisplayEntryCraftTables(group, cfg, b, mats, meta) {
  const mode = cfg.displayTableStyle || 'drop_leaf_craft_table';
  const w = clamp(cfg.width || 1.24, 0.34, 2.0);
  const h = clamp(cfg.height || 0.84, 0.1, 1.78);
  const d = clamp(cfg.depth || 0.68, 0.24, 1.0);
  const lit = cfg.lampLit !== false;
  meta.interaction = { interactable: true, actionType: 'inspect_display_station' };

  if (mode === 'drop_leaf_craft_table') {
    b.addDrawerStack(0, 0.04, 0, w * 0.44, 0.72, d * 0.88, 3, { bodyRole: 'whiteTrim', frontRole: 'secondary', handleRole: 'chrome' });
    b.addBox(0, 0.78, 0, w, 0.036, d, { materialRole: 'wood', layer: 'body' });
    b.addBox(0, 0.805, 0, w * 0.52, 0.01, d * 0.78, { materialRole: 'signalGreen', layer: 'detail' });
    b.addSupportLegs(-w * 0.36, 0, 0.76, 0.14, d * 0.65, 0.032, 'wood', 0);
    b.addSupportLegs(w * 0.36, 0, 0.76, 0.14, d * 0.65, 0.032, 'wood', 0);
    return;
  }

  if (mode === 'stainless_commercial_prep_table') {
    b.addSupportLegs(0, 0, h - 0.05, w * 0.92, d * 0.88, 0.042, 'chrome', 0);
    b.addBox(0, 0.22, 0, w * 0.9, 0.032, d * 0.84, { materialRole: 'chrome', layer: 'body' });
    b.addBox(0, h - 0.025, 0, w, 0.05, d, { materialRole: 'chrome', layer: 'body' });
    b.addBox(0, h + 0.06, -d * 0.48, w, 0.12, 0.03, { materialRole: 'chrome', layer: 'detail' });
    return;
  }

  if (mode === 'rolling_utility_medical_cart') {
    b.addCasterWheels(0, 0, w * 0.82, d * 0.78, 0.045, 'rubber', 'chrome', 0);
    b.addSupportLegs(0, 0.09, h, w * 0.84, d * 0.8, 0.026, 'chrome', 0);
    for (const ty of [0.22, 0.54, 0.84]) {
      b.addBox(0, ty, 0, w * 0.88, 0.035, d * 0.82, { materialRole: 'chrome', layer: 'body' });
    }
    b.addCylinder(-w * 0.16, 0.92, 0, 0.034, 0.034, 0.12, 10, 'y', 'glass', 'detail');
    b.addBox(w * 0.16, 0.875, 0, 0.22, 0.028, 0.14, { materialRole: 'chrome', layer: 'detail' });
    return;
  }

  if (mode === 'tiered_indoor_plant_stand') {
    b.addSupportLegs(0, 0, h, w * 0.72, d * 0.72, 0.024, 'darkMetal', 0);
    const tiers = [[-0.22, 0.28, 0.14], [0.22, 0.58, -0.1], [-0.14, 0.88, -0.14], [0.16, 1.16, 0.08]];
    for (const [tx, ty, tz] of tiers) {
      b.addBox(tx, ty, tz, 0.28, 0.024, 0.28, { materialRole: 'wood', layer: 'body' });
      b.addCylinder(tx, ty + 0.08, tz, 0.075, 0.055, 0.12, 10, 'y', 'brick', 'detail');
      b.addCylinder(tx, ty + 0.19, tz, 0.11, 0.075, 0.14, 9, 'y', 'foliage', 'detail');
    }
    return;
  }

  if (mode === 'leaning_ladder_bookcase') {
    for (const sx of [-w * 0.44, w * 0.44]) {
      b.addBox(sx, h * 0.5, 0, 0.036, h, 0.05, { materialRole: 'wood', layer: 'body', rotXDeg: 10 });
    }
    for (let s = 0; s < 4; s++) {
      const sy = 0.24 + s * 0.38;
      const sd = 0.46 - s * 0.065;
      const sz = 0.08 - s * 0.055;
      b.addBox(0, sy, sz, w * 0.88, 0.028, sd, { materialRole: 'wood', layer: 'body' });
      b.addBox(-w * 0.22, sy + 0.11, sz, 0.14, 0.19, 0.16, { materialRole: s % 2 === 0 ? 'accent' : 'safetyRed', layer: 'detail' });
    }
    return;
  }

  if (mode === 'museum_pedestal_vitrine') {
    const colH = h * 0.64;
    b.addBox(0, colH * 0.5, 0, w, colH, d, { materialRole: 'whiteTrim', layer: 'body' });
    b.addBox(0, colH + (h - colH) * 0.5, 0, w * 0.94, h - colH, d * 0.94, { materialRole: 'glass', layer: 'detail' });
    b.addCylinder(0, colH + 0.14, 0, 0.11, 0.07, 0.24, 12, 'y', 'brass', 'detail');
    if (lit) {
      b.addBox(0, h - 0.02, 0, w * 0.6, 0.014, d * 0.6, { materialRole: 'lampGlow', layer: 'detail' });
    }
    return;
  }

  if (mode === 'entryway_shoe_bench_umbrella') {
    const bx = -w * 0.14;
    const bw = w * 0.72;
    b.addBox(bx, 0.24, 0, bw, 0.44, d, { materialRole: 'wood', layer: 'body' });
    for (let c = 0; c < 3; c++) {
      b.addBox(bx + (c - 1) * (bw * 0.31), 0.22, d * 0.06, bw * 0.26, 0.34, d * 0.88, { materialRole: 'darkMetal', layer: 'detail' });
    }
    b.addChamferBox(bx, 0.49, 0, bw * 0.98, 0.065, d * 0.96, 0.018, { materialRole: 'upholstery', layer: 'detail' });
    // Cylindrical brass umbrella stand with closed umbrellas right
    const ux = w * 0.38;
    b.addCylinder(ux, 0.28, 0, 0.13, 0.13, 0.56, 12, 'y', 'brass', 'body');
    b.addCylinder(ux - 0.03, 0.42, 0.02, 0.016, 0.008, 0.76, 8, 'y', 'accent', 'detail');
    b.addCylinder(ux + 0.04, 0.4, -0.02, 0.016, 0.008, 0.72, 8, 'y', 'safetyRed', 'detail');
    return;
  }

  // bedroom_dresser_valet_tray (surface_placed)
  b.addBox(0, 0.022, 0, w, 0.044, d, { materialRole: 'wood', layer: 'body' });
  b.addBox(0, 0.04, 0, w * 0.88, 0.012, d * 0.82, { materialRole: 'upholstery', layer: 'detail' });
  b.addBox(-w * 0.22, 0.056, 0, 0.12, 0.022, 0.045, { materialRole: 'darkMetal', layer: 'detail' });
  b.addCylinder(w * 0.2, 0.056, -0.04, 0.028, 0.028, 0.02, 10, 'y', 'brass', 'detail');
  b.addPrismRing(w * 0.18, 0.055, 0.06, 0.022, 0.014, 0.008, 8, 'y', 'chrome', 'detail');
}

export function registerCabinetryTablesSurfacesFamilies() {
  registerObjectFamily({
    id: 'cabinetry_bars_storage',
    categoryId: '29_residential_household',
    categories: ['29_residential_household', '09_commercial'],
    subcategory: 'Beds, Dressers & Home Storage',
    subcategories: ['Beds, Dressers & Home Storage', 'Kitchen Appliances & Counters'],
    label: 'Specialty Cabinetry, Bars & Curios',
    description: 'Corner diagonal kitchen cabinets, pull-out pantries, wine cubby hutches, baker racks, buffet sideboards, illuminated dry bars, rolling brass bar carts, and glass curio cabinets.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing'],
    locationContext: 'interior',
    architecturalStyle: 'modern',
    sizeClass: 'large',
    functionalRole: 'storage',
    environmentTags: ['residential_interior', 'kitchen', 'dining_room', 'living_room'],
    tags: ['cabinetry', 'pantry', 'wine_rack', 'bakers_rack', 'buffet', 'dry_bar', 'bar_cart', 'curio'],
    materialSlots: ['primary', 'secondary', 'accent', 'frame', 'wood', 'stone', 'glass', 'chrome', 'brass', 'copper', 'darkMetal', 'whiteTrim', 'safetyRed', 'signalGreen', 'signalAmber', 'lampGlow'],
    schema: [
      { group: 'Cabinetry & Bar Unit', tab: 'structure' },
      {
        key: 'cabinetStyle',
        label: 'Unit Type',
        type: 'select',
        tab: 'structure',
        default: 'corner_diagonal_cabinet',
        options: [
          ['corner_diagonal_cabinet', 'Corner Diagonal Kitchen Cabinet'],
          ['tall_pull_out_pantry', 'Tall Pull-Out Pantry Cabinet'],
          ['wine_cubby_microwave_hutch', 'Wine Cubby & Microwave Hutch'],
          ['wrought_iron_bakers_rack', 'Wrought-Iron & Butcher Bakers Rack'],
          ['midcentury_buffet_sideboard', 'Mid-Century Buffet Sideboard'],
          ['illuminated_home_dry_bar', 'Illuminated Home Dry Bar Cabinet'],
          ['rolling_brass_bar_cart', 'Rolling Brass & Glass Bar Cart'],
          ['glass_front_curio_cabinet', 'Glass-Front Curio Display Cabinet']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.55, max: 2.2, step: 0.04, unit: 'm', default: 1.12 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 0.78, max: 2.45, step: 0.04, unit: 'm', default: 1.98 },
      { key: 'depth', label: 'Depth', type: 'range', tab: 'structure', min: 0.36, max: 1.05, step: 0.04, unit: 'm', default: 0.68 },
      { key: 'lampLit', label: 'Bar Sconce Lit', type: 'toggle', tab: 'details', default: true }
    ],
    presets: [
      { id: 'corner_diagonal_kitchen_cabinet', label: 'Corner Diagonal Kitchen Cabinet', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#8c5f35', stoneColor: '#d9dde2', params: { cabinetStyle: 'corner_diagonal_cabinet', width: 1.04, height: 2.15, depth: 0.92 } },
      { id: 'tall_pull_out_pantry_cabinet', label: 'Tall Pull-Out Pantry Cabinet', locationContext: 'interior', paletteFamily: 'clean_medical_office', woodColor: '#9c7144', primaryColor: '#e6e8ec', params: { cabinetStyle: 'tall_pull_out_pantry', width: 0.94, height: 2.18, depth: 0.68 } },
      { id: 'wine_cubby_microwave_hutch', label: 'Wine Cubby & Microwave Hutch', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#6b4423', stoneColor: '#cfd5dc', params: { cabinetStyle: 'wine_cubby_microwave_hutch', width: 1.16, height: 2.02, depth: 0.64 } },
      { id: 'wrought_iron_bakers_rack', label: 'Wrought-Iron & Butcher Bakers Rack', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#966436', params: { cabinetStyle: 'wrought_iron_bakers_rack', width: 0.96, height: 1.88, depth: 0.52 } },
      { id: 'midcentury_buffet_sideboard', label: 'Mid-Century Buffet Sideboard', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#754622', primaryColor: '#5c371c', params: { cabinetStyle: 'midcentury_buffet_sideboard', width: 1.62, height: 0.88, depth: 0.48 } },
      { id: 'illuminated_home_dry_bar', label: 'Illuminated Home Dry Bar Cabinet', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#54331b', stoneColor: '#363b42', params: { cabinetStyle: 'illuminated_home_dry_bar', width: 1.44, height: 2.12, depth: 0.68, lampLit: true } },
      { id: 'rolling_brass_bar_cart', label: 'Rolling Brass & Glass Bar Cart', locationContext: 'interior', paletteFamily: 'modern_corporate', glassColor: '#cde7f2', params: { cabinetStyle: 'rolling_brass_bar_cart', width: 0.84, height: 0.88, depth: 0.48 } },
      { id: 'glass_front_curio_cabinet', label: 'Glass-Front Curio Display Cabinet', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#663e1e', params: { cabinetStyle: 'glass_front_curio_cabinet', width: 0.98, height: 2.08, depth: 0.48 } }
    ],
    buildGeometry: ctsBuildCabinetryBarsStorage
  });

  registerObjectFamily({
    id: 'dining_furniture_tabletop',
    categoryId: '29_residential_household',
    categories: ['29_residential_household', '09_commercial'],
    subcategory: 'Dining, Coffee & Side Tables',
    subcategories: ['Dining, Coffee & Side Tables', 'Residential Chairs & Lounge Seating'],
    label: 'Dining Tables, Booths, Chairs & Tabletop',
    description: 'Round pedestal and farmhouse trestle tables, diner booths, breakfast nooks, captain & bistro chairs, wooden high chairs, Lazy Susans, cake stands, and formal dining service.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing', 'surface_placed'],
    locationContext: 'interior',
    architecturalStyle: 'modern',
    sizeClass: 'medium',
    functionalRole: 'furniture',
    environmentTags: ['residential_interior', 'dining_room', 'kitchen', 'commercial'],
    tags: ['dining', 'table', 'booth', 'high_chair', 'lazy_susan', 'cake_stand', 'tabletop'],
    materialSlots: ['primary', 'wood', 'upholstery', 'fabric', 'frame', 'chrome', 'glass', 'darkMetal', 'whiteTrim', 'safetyRed', 'warningYellow', 'signalGreen'],
    schema: [
      { group: 'Dining Piece', tab: 'structure' },
      {
        key: 'diningStyle',
        label: 'Piece Type',
        type: 'select',
        tab: 'structure',
        default: 'round_pedestal_dining_table',
        options: [
          ['round_pedestal_dining_table', 'Round Pedestal Dining Table'],
          ['farmhouse_trestle_dining_table', 'Farmhouse Trestle Dining Table'],
          ['retro_diner_booth_seating', 'Diner Style Padded Booth Set'],
          ['breakfast_nook_corner_bench', 'Breakfast Nook Corner Bench'],
          ['captains_bistro_dining_chairs', 'Captains & Metal Bistro Chairs'],
          ['wooden_baby_high_chair', 'Classic Wooden Baby High Chair'],
          ['lazy_susan_tiered_cake_stand', 'Lazy Susan & Tiered Cake Stand'],
          ['formal_tabletop_dining_service', 'Formal Tabletop Dinnerware Service']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.42, max: 2.5, step: 0.04, unit: 'm', default: 1.38 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 0.24, max: 1.12, step: 0.04, unit: 'm', default: 0.76 },
      { key: 'depth', label: 'Depth', type: 'range', tab: 'structure', min: 0.36, max: 1.85, step: 0.04, unit: 'm', default: 1.18 }
    ],
    presets: [
      { id: 'carved_round_pedestal_dining_table', label: 'Carved Round Pedestal Dining Table', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#7a4c28', fabricColor: '#c93b2b', params: { diningStyle: 'round_pedestal_dining_table', width: 1.32, height: 0.76, depth: 1.32 } },
      { id: 'farmhouse_trestle_dining_table', label: 'Farmhouse Trestle Dining Table', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#8c5c34', params: { diningStyle: 'farmhouse_trestle_dining_table', width: 2.15, height: 0.78, depth: 1.02 } },
      { id: 'retro_diner_booth_seating', label: 'Diner Style Padded Booth Set', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'retro_arcade_90s_bright', upholsteryColor: '#c42b2b', params: { diningStyle: 'retro_diner_booth_seating', width: 1.48, height: 1.02, depth: 1.64 } },
      { id: 'breakfast_nook_corner_bench', label: 'Breakfast Nook L-Corner Bench', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'clean_medical_office', woodColor: '#d9d4c7', upholsteryColor: '#4c7596', params: { diningStyle: 'breakfast_nook_corner_bench', width: 1.72, height: 0.86, depth: 1.56 } },
      { id: 'captains_bistro_dining_chairs', label: 'Captains & Metal Bistro Chairs', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#754b29', upholsteryColor: '#3a5746', params: { diningStyle: 'captains_bistro_dining_chairs', width: 1.16, height: 0.92, depth: 0.52 } },
      { id: 'wooden_baby_high_chair', label: 'Classic Wooden Baby High Chair', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#9c6c3e', params: { diningStyle: 'wooden_baby_high_chair', width: 0.5, height: 0.94, depth: 0.52 } },
      { id: 'lazy_susan_tiered_cake_stand', label: 'Lazy Susan & Tiered Cake Stand', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'clean_medical_office', woodColor: '#9e6b3b', params: { diningStyle: 'lazy_susan_tiered_cake_stand', width: 0.84, height: 0.38, depth: 0.44 } },
      { id: 'formal_tabletop_dining_service', label: 'Formal Tabletop Dinnerware Service', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'clean_medical_office', fabricColor: '#e6dfd3', params: { diningStyle: 'formal_tabletop_dining_service', width: 0.96, height: 0.28, depth: 0.42 } }
    ],
    buildGeometry: ctsBuildDiningFurnitureTabletop
  });

  registerObjectFamily({
    id: 'accent_utility_tables',
    categoryId: '29_residential_household',
    categories: ['29_residential_household', 'office_public_interiors'],
    subcategory: 'Dining, Coffee & Side Tables',
    subcategories: ['Dining, Coffee & Side Tables', 'Home Lighting, Decor & Clutter'],
    label: 'Accent Coffee, Utility & Work Tables',
    description: 'Live-edge wood coffee tables, glass-top modern tables, steamer trunks, C-arm & drum side tables, marble demi-lunes, Tv trays, garage workbenches, and cedar potting benches.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing'],
    locationContext: 'interior',
    architecturalStyle: 'modern',
    sizeClass: 'medium',
    functionalRole: 'furniture',
    environmentTags: ['residential_interior', 'living_room', 'garage', 'patio', 'office'],
    tags: ['coffee_table', 'live_edge', 'side_table', 'demilune', 'tv_tray', 'workbench', 'potting_bench'],
    materialSlots: ['primary', 'secondary', 'frame', 'wood', 'stone', 'glass', 'brass', 'copper', 'brick', 'foliage', 'darkMetal', 'chrome', 'safetyRed', 'lampGlow'],
    schema: [
      { group: 'Table Type', tab: 'structure' },
      {
        key: 'accentTableStyle',
        label: 'Table Style',
        type: 'select',
        tab: 'structure',
        default: 'live_edge_coffee_table',
        options: [
          ['live_edge_coffee_table', 'Live-Edge Wood Coffee Table'],
          ['glass_top_coffee_table', 'Glass-Top Geometric Coffee Table'],
          ['steamer_trunk_coffee_table', 'Vintage Steamer Trunk Coffee Table'],
          ['c_arm_drum_side_tables', 'C-Arm Couch & Drum Side Tables'],
          ['marble_demilune_table', 'Marble Demi-Lune Hallway Table'],
          ['folding_tv_tray_stand', 'Folding Tv Tray Tables & Rack'],
          ['garage_steel_workbench', 'Garage Steel Workbench & Pegboard'],
          ['cedar_garden_potting_bench', 'Cedar Garden Potting Bench']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.45, max: 2.2, step: 0.04, unit: 'm', default: 1.24 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 0.36, max: 1.55, step: 0.04, unit: 'm', default: 0.48 },
      { key: 'depth', label: 'Depth', type: 'range', tab: 'structure', min: 0.36, max: 1.05, step: 0.04, unit: 'm', default: 0.72 }
    ],
    presets: [
      { id: 'live_edge_wood_coffee_table', label: 'Live-Edge Wood Coffee Table', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#693d1f', secondaryColor: '#cfa778', params: { accentTableStyle: 'live_edge_coffee_table', width: 1.32, height: 0.44, depth: 0.74 } },
      { id: 'glass_top_modern_coffee_table', label: 'Glass-Top Geometric Coffee Table', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#784e2a', params: { accentTableStyle: 'glass_top_coffee_table', width: 1.26, height: 0.44, depth: 0.72 } },
      { id: 'steamer_trunk_coffee_table', label: 'Vintage Steamer Trunk Coffee Table', locationContext: 'interior', paletteFamily: 'modern_corporate', primaryColor: '#4f3524', woodColor: '#8f5e32', params: { accentTableStyle: 'steamer_trunk_coffee_table', width: 1.12, height: 0.46, depth: 0.64 } },
      { id: 'c_arm_and_drum_side_tables', label: 'C-Arm Couch & Drum Side Tables', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#8c5c34', params: { accentTableStyle: 'c_arm_drum_side_tables', width: 1.02, height: 0.62, depth: 0.46 } },
      { id: 'marble_demilune_hallway_table', label: 'Marble Demi-Lune Hallway Table', locationContext: 'interior', paletteFamily: 'clean_medical_office', stoneColor: '#e4e7eb', woodColor: '#4a3525', params: { accentTableStyle: 'marble_demilune_table', width: 1.08, height: 0.8, depth: 0.46 } },
      { id: 'folding_tv_tray_table_stand', label: 'Folding Tv Tray Tables & Rack', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#855730', params: { accentTableStyle: 'folding_tv_tray_stand', width: 1.16, height: 0.72, depth: 0.44 } },
      { id: 'garage_steel_workbench_pegboard', label: 'Garage Steel Workbench & Pegboard', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#9e7040', secondaryColor: '#b89462', params: { accentTableStyle: 'garage_steel_workbench', width: 1.64, height: 1.54, depth: 0.72 } },
      { id: 'cedar_garden_potting_bench', label: 'Cedar Garden Potting Bench', locationContext: 'both', paletteFamily: 'modern_corporate', woodColor: '#9c6334', params: { accentTableStyle: 'cedar_garden_potting_bench', width: 1.26, height: 1.48, depth: 0.62 } }
    ],
    buildGeometry: ctsBuildAccentUtilityTables
  });

  registerObjectFamily({
    id: 'display_entry_craft_tables',
    categoryId: '29_residential_household',
    categories: ['29_residential_household', 'office_public_interiors', 'medical_healthcare'],
    subcategory: 'Home Lighting, Decor & Clutter',
    subcategories: ['Home Lighting, Decor & Clutter', 'Beds, Dressers & Home Storage', 'Dining, Coffee & Side Tables'],
    label: 'Display Plinths, Entry Benches & Craft Carts',
    description: 'Drop-leaf craft tables, commercial stainless prep tables, rolling medical tray carts, tiered plant stands, ladder bookcases, museum plinths, shoe benches, and valet trays.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing', 'surface_placed'],
    locationContext: 'interior',
    architecturalStyle: 'modern',
    sizeClass: 'medium',
    functionalRole: 'furniture',
    environmentTags: ['residential_interior', 'living_room', 'lobby', 'clinic', 'bedroom'],
    tags: ['craft_table', 'prep_table', 'medical_cart', 'plant_stand', 'ladder_shelf', 'plinth', 'shoe_bench', 'valet_tray'],
    materialSlots: ['primary', 'secondary', 'accent', 'wood', 'glass', 'chrome', 'brass', 'upholstery', 'brick', 'foliage', 'darkMetal', 'whiteTrim', 'safetyRed', 'signalGreen', 'lampGlow'],
    schema: [
      { group: 'Display & Utility Piece', tab: 'structure' },
      {
        key: 'displayTableStyle',
        label: 'Piece Style',
        type: 'select',
        tab: 'structure',
        default: 'drop_leaf_craft_table',
        options: [
          ['drop_leaf_craft_table', 'Drop-Leaf Craft & Sewing Table'],
          ['stainless_commercial_prep_table', 'Stainless Commercial Kitchen Table'],
          ['rolling_utility_medical_cart', 'Rolling Medical & Utility Tray Cart'],
          ['tiered_indoor_plant_stand', 'Tiered Wood & Iron Plant Stand'],
          ['leaning_ladder_bookcase', 'Leaning A-Frame Ladder Bookcase'],
          ['museum_pedestal_vitrine', 'Museum Pedestal Display Plinth'],
          ['entryway_shoe_bench_umbrella', 'Entryway Shoe Bench & Umbrella Stand'],
          ['bedroom_dresser_valet_tray', 'Bedroom Valet Organizer Tray']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.34, max: 2.0, step: 0.04, unit: 'm', default: 1.24 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 0.1, max: 1.78, step: 0.04, unit: 'm', default: 0.84 },
      { key: 'depth', label: 'Depth', type: 'range', tab: 'structure', min: 0.24, max: 1.0, step: 0.04, unit: 'm', default: 0.68 },
      { key: 'lampLit', label: 'Display Light Lit', type: 'toggle', tab: 'details', default: true }
    ],
    presets: [
      { id: 'drop_leaf_craft_sewing_table', label: 'Drop-Leaf Craft & Sewing Table', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'clean_medical_office', woodColor: '#9c6e42', params: { displayTableStyle: 'drop_leaf_craft_table', width: 1.38, height: 0.8, depth: 0.68 } },
      { id: 'commercial_stainless_prep_table', label: 'Stainless Commercial Kitchen Table', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', params: { displayTableStyle: 'stainless_commercial_prep_table', width: 1.62, height: 0.9, depth: 0.76 } },
      { id: 'rolling_utility_medical_cart', label: 'Rolling Medical & Utility Tray Cart', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'clean_medical_office', params: { displayTableStyle: 'rolling_utility_medical_cart', width: 0.78, height: 0.94, depth: 0.48 } },
      { id: 'tiered_indoor_plant_stand', label: 'Tiered Wood & Iron Plant Stand', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#87582e', params: { displayTableStyle: 'tiered_indoor_plant_stand', width: 0.74, height: 1.24, depth: 0.44 } },
      { id: 'leaning_ladder_bookcase_shelf', label: 'Leaning A-Frame Ladder Bookcase', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#7a4f2b', params: { displayTableStyle: 'leaning_ladder_bookcase', width: 0.74, height: 1.68, depth: 0.5 } },
      { id: 'museum_pedestal_display_plinth', label: 'Museum Pedestal Display Plinth', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'clean_medical_office', params: { displayTableStyle: 'museum_pedestal_vitrine', width: 0.56, height: 1.56, depth: 0.56, lampLit: true } },
      { id: 'entryway_shoe_bench_umbrella_stand', label: 'Entryway Shoe Bench & Umbrella Stand', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#754b29', upholsteryColor: '#566b7a', params: { displayTableStyle: 'entryway_shoe_bench_umbrella', width: 1.34, height: 0.56, depth: 0.44 } },
      { id: 'bedroom_dresser_valet_tray', label: 'Bedroom Valet Organizer Tray', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#57361d', upholsteryColor: '#362d26', params: { displayTableStyle: 'bedroom_dresser_valet_tray', width: 0.36, height: 0.08, depth: 0.24 } }
    ],
    buildGeometry: ctsBuildDisplayEntryCraftTables
  });
}

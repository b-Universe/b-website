import { clamp } from '../utils.js';
import { registerObjectFamily } from '../core/registry.js';
import { objCreateSignPlane } from '../geometry/primitives.js';

function wtdAddShieldPlaque(b, cx, cy, cz, w, h, d, woodRole = 'wood', trimRole = 'brass') {
  b.addChamferBox(cx, cy + h * 0.08, cz + d * 0.5, w, h * 0.72, d, 0.02, { materialRole: woodRole, layer: 'body' });
  b.addTrapezoidBox(cx, cy - h * 0.34, cz + d * 0.5, w * 0.16, d, w * 0.92, d, h * 0.24, { materialRole: woodRole, layer: 'body' });
  b.addChamferBox(cx, cy + h * 0.08, cz + d * 0.22, w + 0.032, h * 0.74, d * 0.45, 0.022, { materialRole: trimRole, layer: 'detail' });
  b.addBox(cx, cy - h * 0.28, cz + d + 0.008, w * 0.44, 0.045, 0.012, { materialRole: trimRole, layer: 'detail' });
}

function wtdAddAntlerBranch(b, side, ox, oy, oz, scale = 1.0, role = 'whiteTrim') {
  const s = scale;
  const dir = side >= 0 ? 1 : -1;
  const p0 = [ox, oy, oz];
  const p1 = [ox + dir * 0.14 * s, oy + 0.1 * s, oz + 0.08 * s];
  const p2 = [ox + dir * 0.26 * s, oy + 0.22 * s, oz + 0.09 * s];
  const p3 = [ox + dir * 0.22 * s, oy + 0.34 * s, oz + 0.03 * s];

  b.addPipeSegment(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], 0.022 * s, 7, role, 'detail');
  b.addPipeSegment(p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], 0.018 * s, 7, role, 'detail');
  b.addPipeSegment(p2[0], p2[1], p2[2], p3[0], p3[1], p3[2], 0.013 * s, 7, role, 'detail');

  // Brow tine & upper tines
  b.addPipeSegment(p0[0] + dir * 0.05 * s, p0[1] + 0.03 * s, p0[2] + 0.03 * s, ox + dir * 0.08 * s, oy + 0.14 * s, oz + 0.15 * s, 0.011 * s, 6, role, 'detail');
  b.addPipeSegment(p1[0], p1[1], p1[2], p1[0] - dir * 0.02 * s, p1[1] + 0.14 * s, p1[2] + 0.08 * s, 0.012 * s, 6, role, 'detail');
  b.addPipeSegment(p2[0], p2[1], p2[2], p2[0] + dir * 0.07 * s, p2[1] + 0.12 * s, p2[2] + 0.05 * s, 0.01 * s, 6, role, 'detail');
}

function wtdAddButterfly(b, cx, cy, cz, wingSpan, rolePrimary = 'accent', roleTrim = 'primary') {
  const s = wingSpan;
  b.addBox(cx, cy, cz + 0.008, 0.01, s * 0.56, 0.012, { materialRole: 'darkMetal', layer: 'detail' });
  b.addBox(cx - s * 0.22, cy + s * 0.12, cz + 0.006, s * 0.38, s * 0.28, 0.006, { materialRole: rolePrimary, layer: 'detail', rotZDeg: 14 });
  b.addBox(cx + s * 0.22, cy + s * 0.12, cz + 0.006, s * 0.38, s * 0.28, 0.006, { materialRole: rolePrimary, layer: 'detail', rotZDeg: -14 });
  b.addBox(cx - s * 0.16, cy - s * 0.12, cz + 0.006, s * 0.26, s * 0.22, 0.006, { materialRole: roleTrim, layer: 'detail', rotZDeg: -18 });
  b.addBox(cx + s * 0.16, cy - s * 0.12, cz + 0.006, s * 0.26, s * 0.22, 0.006, { materialRole: roleTrim, layer: 'detail', rotZDeg: 18 });
}

function wtdAddLovingCup(b, cx, baseY, cz, h, cupRole = 'brass', plinthRole = 'wood') {
  const plinthH = h * 0.22;
  const stemH = h * 0.24;
  const bowlH = h * 0.42;
  const r = h * 0.22;
  b.addChamferBox(cx, baseY + plinthH * 0.5, cz, r * 1.6, plinthH, r * 1.6, 0.01, { materialRole: plinthRole, layer: 'body' });
  b.addBox(cx, baseY + plinthH * 0.5, cz + r * 0.81, r * 0.95, plinthH * 0.48, 0.008, { materialRole: 'brass', layer: 'detail' });
  b.addCylinder(cx, baseY + plinthH + stemH * 0.5, cz, r * 0.24, r * 0.42, stemH, 10, 'y', cupRole, 'body');
  b.addCylinder(cx, baseY + plinthH + stemH + bowlH * 0.5, cz, r * 0.92, r * 0.38, bowlH, 12, 'y', cupRole, 'body');
  b.addPrismRing(cx, baseY + plinthH + stemH + bowlH, cz, r * 0.96, r * 0.72, 0.018, 12, 'y', cupRole, 'detail');

  // Twin sweeping trophy handles
  for (const side of [-1, 1]) {
    const xIn = cx + side * r * 0.56;
    const xOut = cx + side * r * 1.24;
    const yBot = baseY + plinthH + stemH + bowlH * 0.26;
    const yTop = baseY + plinthH + stemH + bowlH * 0.88;
    b.addPipeSegment(xIn, yBot, cz, xOut, yBot + bowlH * 0.2, cz, 0.011, 6, cupRole, 'detail');
    b.addPipeSegment(xOut, yBot + bowlH * 0.2, cz, xOut, yTop - bowlH * 0.08, cz, 0.011, 6, cupRole, 'detail');
    b.addPipeSegment(xOut, yTop - bowlH * 0.08, cz, cx + side * r * 0.88, yTop, cz, 0.011, 6, cupRole, 'detail');
  }
}

function wtdBuildWallNoveltyTaxidermy(group, cfg, b, mats, meta) {
  const mode = cfg.mountStyle || 'singing_bass_plaque';
  const w = clamp(cfg.width || 0.58, 0.32, 1.35);
  const h = clamp(cfg.height || 0.48, 0.28, 1.15);
  const s = clamp((w + h) * 0.9, 0.55, 1.85);
  meta.interaction = { interactable: true, actionType: 'inspect_wall_trophy' };

  if (mode === 'singing_bass_plaque') {
    b.addChamferBox(0, 0, 0.016, w, h, 0.032, 0.04, { materialRole: 'wood', layer: 'body' });
    b.addChamferBox(0, 0, 0.028, w * 0.9, h * 0.86, 0.016, 0.032, { materialRole: 'secondary', layer: 'body' });
    b.addBox(0, -h * 0.34, 0.04, w * 0.42, 0.055, 0.012, { materialRole: 'brass', layer: 'detail' });
    b.addCylinder(w * 0.32, -h * 0.34, 0.042, 0.018, 0.018, 0.016, 8, 'z', 'safetyRed', 'detail');

    // Arched mounted largemouth bass silhouette
    b.addCylinder(-0.01, 0.03, 0.08, 0.058, 0.068, w * 0.54, 10, 'x', 'signalGreen', 'body');
    b.addCylinder(w * 0.16, 0.02, 0.095, 0.045, 0.062, 0.12, 9, 'x', 'signalGreen', 'body');
    b.addCylinder(-0.01, -0.004, 0.088, 0.038, 0.044, w * 0.42, 8, 'x', 'whiteTrim', 'detail');
    b.addBox(-w * 0.28, 0.035, 0.09, 0.11, 0.16, 0.016, { materialRole: 'foliage', layer: 'detail', rotZDeg: 18 });
    b.addBox(0.0, 0.1, 0.075, 0.16, 0.055, 0.014, { materialRole: 'foliage', layer: 'detail', rotZDeg: -8 });
    b.addBox(w * 0.23, 0.01, 0.115, 0.055, 0.045, 0.045, { materialRole: 'darkMetal', layer: 'detail', rotZDeg: -14 });
    b.addCylinder(w * 0.18, 0.055, 0.132, 0.014, 0.014, 0.012, 8, 'z', 'warningYellow', 'detail');
    objCreateSignPlane(group, 'Big Bass', w * 0.38, 0.042, '#c89b3c', '#201509', { x: 0, y: -h * 0.34, z: 0.048 });
    return;
  }

  if (mode === 'mounted_deer_antlers') {
    wtdAddShieldPlaque(b, 0, -0.04, 0, w * 0.68, h * 0.78, 0.036, 'wood', 'brass');
    b.addCylinder(0, -0.04, 0.095, 0.078 * s, 0.095 * s, 0.16 * s, 9, 'z', 'secondary', 'body');
    b.addTrapezoidBox(0, -0.05, 0.2 * s, 0.068 * s, 0.14 * s, 0.11 * s, 0.18 * s, 0.12 * s, { materialRole: 'secondary', layer: 'body', rotXDeg: 78 });
    b.addBox(0, -0.065, 0.265 * s, 0.045 * s, 0.035 * s, 0.032 * s, { materialRole: 'darkMetal', layer: 'detail' });
    for (const side of [-1, 1]) {
      b.addBox(side * 0.11 * s, 0.04 * s, 0.14 * s, 0.095 * s, 0.038 * s, 0.025 * s, { materialRole: 'secondary', layer: 'detail', rotZDeg: side * -26, rotYDeg: side * 24 });
      wtdAddAntlerBranch(b, side, side * 0.055 * s, 0.075 * s, 0.14 * s, s * 0.92, 'whiteTrim');
    }
    return;
  }

  if (mode === 'mounted_moose_head') {
    wtdAddShieldPlaque(b, 0, -0.06, 0, w * 0.64, h * 0.72, 0.04, 'wood', 'copper');
    b.addCylinder(0, -0.08, 0.11, 0.11 * s, 0.13 * s, 0.2 * s, 10, 'z', 'frame', 'body');
    b.addTrapezoidBox(0, -0.1, 0.24 * s, 0.1 * s, 0.16 * s, 0.13 * s, 0.2 * s, 0.16 * s, { materialRole: 'frame', layer: 'body', rotXDeg: 75 });
    b.addCylinder(0, -0.22 * s, 0.16 * s, 0.022 * s, 0.045 * s, 0.12 * s, 8, 'y', 'darkMetal', 'detail');
    // Broad palmate antlers + perimeter tines
    for (const side of [-1, 1]) {
      b.addPipeSegment(side * 0.06 * s, 0.02 * s, 0.15 * s, side * 0.17 * s, 0.09 * s, 0.16 * s, 0.025 * s, 7, 'whiteTrim', 'detail');
      b.addChamferBox(side * 0.27 * s, 0.17 * s, 0.14 * s, 0.22 * s, 0.14 * s, 0.028 * s, 0.015, { materialRole: 'whiteTrim', layer: 'body', rotZDeg: side * -22, rotYDeg: side * 18 });
      for (let t = 0; t < 4; t++) {
        const tx = side * (0.2 + t * 0.055) * s;
        const ty = (0.24 + (t % 2) * 0.04) * s;
        b.addCone(tx, ty, 0.15 * s, 0.015 * s, 0.075 * s, 6, 'whiteTrim', 'detail');
      }
    }
    return;
  }

  if (mode === 'mounted_blue_marlin') {
    b.addChamferBox(0, 0, 0.018, w * 0.92, h * 0.48, 0.036, 0.02, { materialRole: 'wood', layer: 'body' });
    b.addCylinder(-0.04 * w, 0.02, 0.085, 0.052, 0.068, w * 0.56, 10, 'x', 'accent', 'body');
    b.addCylinder(-0.04 * w, -0.01, 0.09, 0.032, 0.046, w * 0.46, 8, 'x', 'whiteTrim', 'detail');
    b.addPipeSegment(w * 0.23, 0.03, 0.092, w * 0.5, 0.035, 0.1, 0.012, 7, 'darkMetal', 'detail');
    // Tall dorsal sail & crescent tail
    b.addTrapezoidBox(0.04, 0.13, 0.085, 0.16, 0.014, 0.05, 0.012, 0.14, { materialRole: 'primary', layer: 'detail' });
    b.addBox(-w * 0.36, 0.11, 0.085, 0.045, 0.19, 0.014, { materialRole: 'primary', layer: 'detail', rotZDeg: 28 });
    b.addBox(-w * 0.36, -0.07, 0.085, 0.045, 0.17, 0.014, { materialRole: 'primary', layer: 'detail', rotZDeg: -28 });
    return;
  }

  if (mode === 'framed_butterfly_insect_case') {
    b.addBox(0, 0, 0.025, w, h, 0.05, { materialRole: 'wood', layer: 'body' });
    b.addBox(0, 0, 0.018, w - 0.06, h - 0.06, 0.016, { materialRole: 'whiteTrim', layer: 'body' });
    b.addBox(0, 0, 0.054, w - 0.055, h - 0.055, 0.01, { materialRole: 'glass', layer: 'detail' });
    wtdAddButterfly(b, -w * 0.22, h * 0.18, 0.026, 0.16, 'accent', 'primary');
    wtdAddButterfly(b, w * 0.22, h * 0.18, 0.026, 0.16, 'warningYellow', 'brass');
    wtdAddButterfly(b, -w * 0.2, -h * 0.18, 0.026, 0.15, 'safetyRed', 'copper');
    // Iridescent scarab beetle bottom right
    b.addCylinder(w * 0.22, -h * 0.18, 0.032, 0.032, 0.038, 0.085, 8, 'y', 'signalGreen', 'detail');
    return;
  }

  if (mode === 'wall_antique_ship_wheel') {
    const wheelR = Math.min(w, h) * 0.36;
    b.addPrismRing(0, 0, 0.045, wheelR, wheelR - 0.048, 0.038, 16, 'z', 'wood', 'body');
    b.addPrismRing(0, 0, 0.056, wheelR - 0.01, wheelR - 0.038, 0.022, 16, 'z', 'brass', 'detail');
    b.addCylinder(0, 0, 0.045, 0.072, 0.072, 0.055, 12, 'z', 'brass', 'detail');
    b.addCylinder(0, 0, 0.078, 0.038, 0.045, 0.025, 10, 'z', 'copper', 'detail');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      b.addPipeSegment(dx * 0.055, dy * 0.055, 0.045, dx * (wheelR + 0.11), dy * (wheelR + 0.11), 0.045, 0.015, 7, 'wood', 'detail');
      b.addCylinder(dx * (wheelR + 0.115), dy * (wheelR + 0.115), 0.045, 0.021, 0.016, 0.038, 7, 'z', 'brass', 'detail');
    }
    return;
  }

  if (mode === 'crossed_swords_shield') {
    for (const rot of [-38, 38]) {
      const rad = (rot * Math.PI) / 180;
      const dx = Math.sin(rad);
      const dy = Math.cos(rad);
      const len = Math.max(w, h) * 0.94;
      b.addBox(0, 0.02, 0.025, 0.028, len, 0.012, { materialRole: 'chrome', layer: 'detail', rotZDeg: rot });
      b.addBox(-dx * len * 0.34, -dy * len * 0.34 + 0.02, 0.032, 0.14, 0.02, 0.024, { materialRole: 'brass', layer: 'detail', rotZDeg: rot });
      b.addBox(-dx * len * 0.44, -dy * len * 0.44 + 0.02, 0.032, 0.026, 0.12, 0.024, { materialRole: 'wood', layer: 'detail', rotZDeg: rot });
      b.addCylinder(-dx * len * 0.51, -dy * len * 0.51 + 0.02, 0.032, 0.02, 0.02, 0.024, 8, 'z', 'brass', 'detail');
    }
    wtdAddShieldPlaque(b, 0, -0.02, 0.038, w * 0.52, h * 0.62, 0.035, 'primary', 'brass');
    b.addCylinder(0, 0.02, 0.082, 0.048, 0.062, 0.028, 10, 'z', 'brass', 'detail');
    return;
  }

  // antler_coat_key_rack
  b.addChamferBox(0, 0, 0.018, w, h * 0.38, 0.036, 0.015, { materialRole: 'wood', layer: 'body' });
  const hooks = 4;
  for (let i = 0; i < hooks; i++) {
    const hx = -w * 0.36 + (i / (hooks - 1)) * (w * 0.72);
    b.addCylinder(hx, 0, 0.048, 0.016, 0.018, 0.036, 8, 'z', 'brass', 'detail');
    b.addPipeSegment(hx, 0, 0.056, hx, 0.045, 0.11, 0.011, 6, i % 2 === 0 ? 'whiteTrim' : 'brass', 'detail');
    if (i === 1) {
      b.addPrismRing(hx, -0.035, 0.1, 0.02, 0.013, 0.008, 8, 'z', 'chrome', 'detail');
      b.addBox(hx, -0.075, 0.1, 0.014, 0.045, 0.006, { materialRole: 'brass', layer: 'detail' });
    }
  }
}

function wtdBuildTrophiesAwardsPlaques(group, cfg, b, mats, meta) {
  const mode = cfg.awardStyle || 'loving_cup_trio';
  const w = clamp(cfg.width || 0.62, 0.24, 1.35);
  const h = clamp(cfg.height || 0.48, 0.22, 1.2);
  meta.interaction = { interactable: true, actionType: 'inspect_trophy_award' };

  if (mode === 'loving_cup_trio') {
    wtdAddLovingCup(b, -w * 0.31, 0, 0, h * 0.78, 'copper', 'wood');
    wtdAddLovingCup(b, 0, 0, 0, h, 'brass', 'wood');
    wtdAddLovingCup(b, w * 0.31, 0, 0, h * 0.86, 'chrome', 'wood');
    return;
  }

  if (mode === 'bowling_sports_trophies') {
    // Left: Bowling pin trophy on black marble plinth
    b.addBox(-w * 0.28, 0.035, 0, 0.15, 0.07, 0.15, { materialRole: 'stone', layer: 'body' });
    b.addCylinder(-w * 0.28, 0.18, 0, 0.046, 0.036, 0.22, 10, 'y', 'whiteTrim', 'body');
    b.addCylinder(-w * 0.28, 0.24, 0, 0.04, 0.045, 0.025, 10, 'y', 'safetyRed', 'detail');
    b.addCylinder(-w * 0.28, 0.31, 0, 0.026, 0.032, 0.06, 10, 'y', 'whiteTrim', 'body');

    // Center: Tall column soccer trophy
    b.addChamferBox(0, 0.04, 0, 0.16, 0.08, 0.16, 0.01, { materialRole: 'wood', layer: 'body' });
    b.addCylinder(0, 0.21, 0, 0.028, 0.034, 0.26, 8, 'y', 'safetyRed', 'body');
    b.addBox(0, 0.35, 0, 0.11, 0.024, 0.11, { materialRole: 'brass', layer: 'detail' });
    b.addCylinder(0, 0.42, 0, 0.045, 0.045, 0.085, 10, 'x', 'brass', 'detail');

    // Right: Baseball slugger award
    b.addBox(w * 0.28, 0.035, 0, 0.15, 0.07, 0.15, { materialRole: 'stone', layer: 'body' });
    b.addCylinder(w * 0.28, 0.17, 0, 0.022, 0.026, 0.2, 8, 'y', 'brass', 'detail');
    b.addPipeSegment(w * 0.28, 0.22, 0.02, w * 0.34, 0.36, 0.05, 0.012, 7, 'brass', 'detail');
    return;
  }

  if (mode === 'championship_belt_rack') {
    b.addChamferBox(0, 0, 0.018, w, h * 0.56, 0.036, 0.015, { materialRole: 'wood', layer: 'body' });
    // Wide stitched leather strap + sculpted brass plates
    b.addBox(0, 0, 0.052, w * 0.9, h * 0.36, 0.028, { materialRole: 'darkMetal', layer: 'body' });
    b.addCylinder(0, 0, 0.074, h * 0.21, h * 0.21, 0.022, 8, 'z', 'brass', 'detail');
    b.addCylinder(0, 0, 0.088, 0.032, 0.032, 0.016, 8, 'z', 'safetyRed', 'detail');
    for (const sx of [-w * 0.22, w * 0.22, -w * 0.36, w * 0.36]) {
      b.addChamferBox(sx, 0, 0.072, w * 0.1, h * 0.24, 0.016, 0.01, { materialRole: 'brass', layer: 'detail' });
      b.addBox(sx, 0, 0.082, 0.018, 0.018, 0.01, { materialRole: 'chrome', layer: 'detail' });
    }
    return;
  }

  if (mode === 'framed_gold_record') {
    b.addBox(0, 0, 0.022, w, h, 0.044, { materialRole: 'frame', layer: 'body' });
    b.addBox(0, 0, 0.026, w - 0.05, h - 0.05, 0.014, { materialRole: 'darkMetal', layer: 'body' });
    b.addCylinder(0, h * 0.11, 0.038, w * 0.32, w * 0.32, 0.014, 16, 'z', 'brass', 'detail');
    b.addCylinder(0, h * 0.11, 0.046, w * 0.1, w * 0.1, 0.012, 12, 'z', 'safetyRed', 'detail');
    b.addBox(0, -h * 0.29, 0.042, w * 0.56, 0.072, 0.012, { materialRole: 'brass', layer: 'detail' });
    b.addBox(0, 0, 0.054, w - 0.045, h - 0.045, 0.008, { materialRole: 'glass', layer: 'detail' });
    return;
  }

  if (mode === 'employee_month_plaque') {
    b.addChamferBox(0, 0, 0.02, w, h, 0.04, 0.018, { materialRole: 'wood', layer: 'body' });
    b.addBox(0, h * 0.22, 0.044, w * 0.68, h * 0.3, 0.01, { materialRole: 'brass', layer: 'detail' });
    objCreateSignPlane(group, 'Employee Month', w * 0.62, h * 0.24, '#d9b44a', '#261a08', { x: 0, y: h * 0.22, z: 0.051 });
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        b.addBox((c - 1) * (w * 0.26), -h * 0.12 - r * (h * 0.16), 0.044, w * 0.21, h * 0.11, 0.01, { materialRole: 'brass', layer: 'detail' });
      }
    }
    return;
  }

  if (mode === 'medal_ribbon_shadow_box') {
    b.addBox(0, 0, 0.028, w, h, 0.056, { materialRole: 'wood', layer: 'body' });
    b.addBox(0, 0, 0.02, w - 0.055, h - 0.055, 0.016, { materialRole: 'secondary', layer: 'body' });
    // Triangular folded pennant left, 3 medals right
    b.addTrapezoidBox(-w * 0.2, h * 0.12, 0.036, w * 0.36, 0.026, 0.02, 0.026, h * 0.32, { materialRole: 'accent', layer: 'detail' });
    const roles = ['brass', 'chrome', 'copper'];
    const ribbons = ['safetyRed', 'accent', 'signalGreen'];
    for (let i = 0; i < 3; i++) {
      const mx = w * 0.06 + i * (w * 0.14);
      b.addBox(mx, h * 0.14, 0.035, 0.045, 0.14, 0.012, { materialRole: ribbons[i], layer: 'detail' });
      b.addCylinder(mx, 0.02, 0.04, 0.038, 0.038, 0.016, 10, 'z', roles[i], 'detail');
    }
    b.addBox(0, -h * 0.25, 0.036, w * 0.65, 0.055, 0.014, { materialRole: 'brass', layer: 'detail' });
    b.addBox(0, 0, 0.058, w - 0.05, h - 0.05, 0.008, { materialRole: 'glass', layer: 'detail' });
    return;
  }

  if (mode === 'crystal_award_novelty_check') {
    // Faceted crystal obelisk left
    b.addBox(-w * 0.28, 0.035, 0.04, 0.13, 0.07, 0.13, { materialRole: 'stone', layer: 'body' });
    b.addTrapezoidBox(-w * 0.28, 0.22, 0.04, 0.1, 0.075, 0.048, 0.042, 0.3, { materialRole: 'glass', layer: 'detail' });
    // Oversized charity prize check on small A-frame easel right
    b.addBox(w * 0.12, h * 0.45, -0.02, w * 0.62, h * 0.56, 0.024, { materialRole: 'whiteTrim', layer: 'body', rotXDeg: -10 });
    objCreateSignPlane(group, 'Grand Prize', w * 0.56, h * 0.48, '#eef5ea', '#1a5a3a', { x: w * 0.12, y: h * 0.45, z: -0.004, rotX: -0.174 });
    b.addPipeSegment(w * 0.12, h * 0.58, -0.04, w * 0.12, 0.01, -0.14, 0.012, 6, 'wood', 'body');
    return;
  }

  // framed_sports_jersey
  b.addBox(0, 0, 0.03, w, h, 0.06, { materialRole: 'frame', layer: 'body' });
  b.addBox(0, 0, 0.022, w - 0.06, h - 0.06, 0.016, { materialRole: 'darkMetal', layer: 'body' });
  b.addBox(0, -0.04, 0.036, w * 0.54, h * 0.68, 0.022, { materialRole: 'primary', layer: 'detail' });
  b.addBox(-w * 0.3, h * 0.17, 0.036, w * 0.18, h * 0.22, 0.022, { materialRole: 'primary', layer: 'detail', rotZDeg: 25 });
  b.addBox(w * 0.3, h * 0.17, 0.036, w * 0.18, h * 0.22, 0.022, { materialRole: 'primary', layer: 'detail', rotZDeg: -25 });
  b.addBox(0, h * 0.02, 0.05, w * 0.26, h * 0.24, 0.008, { materialRole: 'whiteTrim', layer: 'detail' });
  objCreateSignPlane(group, '24', w * 0.22, h * 0.22, '#f5f7fa', '#1e2736', { x: 0, y: h * 0.02, z: 0.056 });
  b.addBox(0, 0, 0.064, w - 0.05, h - 0.05, 0.008, { materialRole: 'glass', layer: 'detail' });
}

function wtdBuildWallSignsClocksArt(group, cfg, b, mats, meta) {
  const mode = cfg.wallArtStyle || 'neon_open_sign';
  const w = clamp(cfg.width || 0.88, 0.34, 1.55);
  const h = clamp(cfg.height || 0.64, 0.28, 1.3);
  const lit = cfg.lampLit !== false;
  const label = cfg.signText || 'Open Bar';
  meta.interaction = { interactable: true, actionType: 'inspect_wall_decor' };

  if (mode === 'neon_open_sign') {
    b.addBox(0, 0, 0.016, w, h, 0.028, { materialRole: 'darkMetal', layer: 'body' });
    b.addBox(0, h * 0.44, 0.044, w * 0.9, 0.024, 0.022, { materialRole: lit ? 'neonGlow' : 'glass', layer: 'detail' });
    b.addBox(0, -h * 0.44, 0.044, w * 0.9, 0.024, 0.022, { materialRole: lit ? 'neonGlow' : 'glass', layer: 'detail' });
    b.addBox(-w * 0.45, 0, 0.044, 0.024, h * 0.9, 0.022, { materialRole: lit ? 'safetyRed' : 'glass', layer: 'detail' });
    b.addBox(w * 0.45, 0, 0.044, 0.024, h * 0.9, 0.022, { materialRole: lit ? 'safetyRed' : 'glass', layer: 'detail' });
    objCreateSignPlane(group, label, w * 0.78, h * 0.62, '#101420', '#ff64d8', { x: 0, y: 0, z: 0.036, lit });
    if (lit) {
      meta.lightSources.push({ id: 'neon_wall_glow', type: 'point', positionMeters: [0, 0, 0.32], color: cfg.emissiveColor || '#ff5ed6', intensity: 1.4, rangeMeters: 4.0, enabled: true });
    }
    return;
  }

  if (mode === 'vintage_tin_signs') {
    // Route 66 style shield left + circular soda tin right
    wtdAddShieldPlaque(b, -w * 0.26, 0.04, 0, w * 0.38, h * 0.76, 0.018, 'whiteTrim', 'darkMetal');
    objCreateSignPlane(group, 'Route 66', w * 0.32, h * 0.52, '#f0ece1', '#1c232e', { x: -w * 0.26, y: 0.06, z: 0.02 });
    b.addCylinder(w * 0.24, 0, 0.015, h * 0.38, h * 0.38, 0.022, 16, 'z', 'safetyRed', 'body');
    b.addPrismRing(w * 0.24, 0, 0.022, h * 0.39, h * 0.34, 0.016, 16, 'z', 'whiteTrim', 'detail');
    objCreateSignPlane(group, 'Cola', h * 0.48, h * 0.28, '#c72626', '#ffffff', { x: w * 0.24, y: 0, z: 0.028 });
    return;
  }

  if (mode === 'cafe_menu_chalkboard') {
    b.addChamferBox(0, 0, 0.02, w, h, 0.04, 0.016, { materialRole: 'wood', layer: 'body' });
    objCreateSignPlane(group, label || 'Cafe Menu', w - 0.1, h - 0.12, '#1e2b24', '#eef2e6', { x: 0, y: 0.02, z: 0.042 });
    b.addBox(0, -h * 0.44, 0.068, w * 0.88, 0.036, 0.07, { materialRole: 'wood', layer: 'detail' });
    b.addBox(-0.14, -h * 0.405, 0.072, 0.08, 0.026, 0.036, { materialRole: 'darkMetal', layer: 'detail' });
    b.addCylinder(0.12, -h * 0.415, 0.072, 0.008, 0.008, 0.065, 6, 'x', 'whiteTrim', 'detail');
    return;
  }

  if (mode === 'pegboard_tool_organizer') {
    b.addBox(0, 0, 0.016, w, h, 0.032, { materialRole: 'frame', layer: 'body' });
    b.addBox(0, 0, 0.028, w - 0.05, h - 0.05, 0.012, { materialRole: 'secondary', layer: 'body' });
    // Mounted wrenches left
    for (let i = 0; i < 4; i++) {
      const wx = -w * 0.34 + i * 0.07;
      b.addBox(wx, 0.08 - i * 0.025, 0.045, 0.022, 0.22 - i * 0.025, 0.014, { materialRole: 'chrome', layer: 'detail' });
    }
    // Red-handled hammer & handsaw
    b.addBox(0.08, 0.04, 0.048, 0.026, 0.28, 0.02, { materialRole: 'wood', layer: 'detail' });
    b.addBox(0.08, 0.17, 0.048, 0.11, 0.036, 0.03, { materialRole: 'darkMetal', layer: 'detail' });
    b.addBox(0.28, 0.02, 0.046, 0.08, 0.34, 0.01, { materialRole: 'chrome', layer: 'detail' });
    b.addBox(0.28, 0.22, 0.048, 0.11, 0.085, 0.026, { materialRole: 'safetyRed', layer: 'detail' });
    // Plastic parts bins bottom
    b.addBox(-0.2, -h * 0.32, 0.085, 0.16, 0.09, 0.11, { materialRole: 'accent', layer: 'detail' });
    b.addBox(0.02, -h * 0.32, 0.085, 0.16, 0.09, 0.11, { materialRole: 'safetyRed', layer: 'detail' });
    return;
  }

  if (mode === 'cabinet_dartboard_set') {
    const cabW = w * 0.52;
    b.addBox(0, 0, 0.04, cabW, h, 0.08, { materialRole: 'wood', layer: 'body' });
    b.addBox(-cabW * 0.96, 0, 0.04, cabW * 0.92, h * 0.96, 0.024, { materialRole: 'wood', layer: 'body' });
    b.addBox(cabW * 0.96, 0, 0.04, cabW * 0.92, h * 0.96, 0.024, { materialRole: 'wood', layer: 'body' });
    b.addBox(-cabW * 0.96, 0, 0.056, cabW * 0.78, h * 0.82, 0.008, { materialRole: 'darkMetal', layer: 'detail' });
    b.addBox(cabW * 0.96, 0, 0.056, cabW * 0.78, h * 0.82, 0.008, { materialRole: 'darkMetal', layer: 'detail' });

    const r = Math.min(cabW, h) * 0.36;
    b.addCylinder(0, 0, 0.09, r, r, 0.036, 16, 'z', 'darkMetal', 'detail');
    b.addCylinder(0, 0, 0.096, r * 0.76, r * 0.76, 0.032, 16, 'z', 'whiteTrim', 'detail');
    b.addCylinder(0, 0, 0.102, r * 0.48, r * 0.48, 0.028, 16, 'z', 'signalGreen', 'detail');
    b.addCylinder(0, 0, 0.108, r * 0.16, r * 0.16, 0.024, 12, 'z', 'safetyRed', 'detail');
    b.addPipeSegment(0.06, 0.04, 0.11, 0.09, 0.06, 0.21, 0.008, 6, 'safetyRed', 'detail');
    b.addPipeSegment(-0.07, -0.03, 0.11, -0.09, -0.01, 0.21, 0.008, 6, 'signalGreen', 'detail');
    return;
  }

  if (mode === 'cuckoo_wall_clock') {
    b.addBox(0, 0.04, 0.075, w * 0.76, h * 0.54, 0.15, { materialRole: 'wood', layer: 'body' });
    b.addBox(-w * 0.22, h * 0.34, 0.085, w * 0.56, 0.035, 0.19, { materialRole: 'wood', layer: 'body', rotZDeg: 32 });
    b.addBox(w * 0.22, h * 0.34, 0.085, w * 0.56, 0.035, 0.19, { materialRole: 'wood', layer: 'body', rotZDeg: -32 });
    b.addCylinder(0, 0.02, 0.154, w * 0.22, w * 0.22, 0.024, 12, 'z', 'darkMetal', 'detail');
    b.addCylinder(0, 0.02, 0.16, w * 0.19, w * 0.19, 0.014, 12, 'z', 'whiteTrim', 'detail');
    b.addBox(0, 0.22, 0.165, 0.065, 0.045, 0.05, { materialRole: 'accent', layer: 'detail' });
    for (const px of [-0.07, 0.07]) {
      b.addPipeSegment(px, -h * 0.22, 0.065, px, -h * 0.56, 0.065, 0.006, 6, 'brass', 'detail');
      b.addCone(px, -h * 0.62, 0.065, 0.026, -0.09, 7, 'copper', 'detail');
    }
    b.addPipeSegment(0, -h * 0.22, 0.095, 0, -h * 0.46, 0.095, 0.008, 6, 'wood', 'detail');
    b.addCylinder(0, -h * 0.49, 0.095, 0.046, 0.046, 0.018, 10, 'z', 'brass', 'detail');
    return;
  }

  if (mode === 'sunburst_mirror_macrame') {
    const r = Math.min(w * 0.48, h) * 0.26;
    const mx = -w * 0.24;
    b.addCylinder(mx, 0.04, 0.024, r, r, 0.028, 16, 'z', 'brass', 'body');
    b.addCylinder(mx, 0.04, 0.038, r * 0.86, r * 0.86, 0.014, 16, 'z', 'glass', 'detail');
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const len = i % 2 === 0 ? r * 1.9 : r * 1.45;
      b.addPipeSegment(mx + Math.cos(a) * r, 0.04 + Math.sin(a) * r, 0.022, mx + Math.cos(a) * len, 0.04 + Math.sin(a) * len, 0.022, 0.008, 6, 'brass', 'detail');
    }
    // Macrame tapestry on oak dowel right
    const tx = w * 0.25;
    b.addCylinder(tx, h * 0.34, 0.024, 0.014, 0.014, w * 0.42, 8, 'x', 'wood', 'body');
    b.addBox(tx, 0.02, 0.024, w * 0.34, h * 0.56, 0.022, { materialRole: 'whiteTrim', layer: 'body' });
    b.addBox(tx, 0.06, 0.036, w * 0.2, w * 0.2, 0.014, { materialRole: 'fabric', layer: 'detail', rotZDeg: 45 });
    for (let k = -3; k <= 3; k++) {
      b.addCylinder(tx + k * 0.036, -h * 0.32, 0.024, 0.008, 0.005, 0.14, 6, 'y', 'whiteTrim', 'detail');
    }
    return;
  }

  // pushpin_world_map
  b.addChamferBox(0, 0, 0.018, w, h, 0.036, 0.016, { materialRole: 'wood', layer: 'body' });
  b.addBox(0, 0, 0.028, w - 0.07, h - 0.07, 0.014, { materialRole: 'secondary', layer: 'body' });
  // Simplified stylized landmasses + pushpin heads
  b.addBox(-w * 0.25, h * 0.1, 0.036, w * 0.18, h * 0.26, 0.008, { materialRole: 'foliage', layer: 'detail' });
  b.addBox(-w * 0.18, -h * 0.14, 0.036, w * 0.1, h * 0.2, 0.008, { materialRole: 'foliage', layer: 'detail' });
  b.addBox(w * 0.14, h * 0.08, 0.036, w * 0.32, h * 0.32, 0.008, { materialRole: 'foliage', layer: 'detail' });
  b.addBox(w * 0.28, -h * 0.18, 0.036, w * 0.12, h * 0.14, 0.008, { materialRole: 'foliage', layer: 'detail' });
  const pinCoords = [[-0.28, 0.14, 'safetyRed'], [-0.18, -0.08, 'warningYellow'], [0.06, 0.18, 'accent'], [0.24, 0.06, 'safetyRed'], [0.3, -0.16, 'signalGreen']];
  for (const [px, py, role] of pinCoords) {
    b.addCylinder(px * w, py * h, 0.048, 0.012, 0.012, 0.02, 7, 'z', role, 'detail');
  }
}

export function registerWallTrophiesDecorFamilies() {
  registerObjectFamily({
    id: 'wall_novelty_taxidermy',
    categoryId: '29_residential_household',
    categories: ['29_residential_household', '27_sims_everyday_misc'],
    subcategory: 'Wall Trophies, Plaques & Art',
    subcategories: ['Wall Trophies, Plaques & Art', 'Lobbies, Decor & Collectibles'],
    label: 'Wall Novelty & Taxidermy Mounts',
    description: 'Singing mounted bass plaques, deer antlers, moose head mounts, blue marlin fish, butterfly specimen cases, nautical ship wheels, crossed swords shields, and antler key racks.',
    attachmentProfile: 'wall_mounted',
    supportedAttachments: ['wall_mounted'],
    locationContext: 'interior',
    architecturalStyle: 'modern',
    sizeClass: 'small',
    functionalRole: 'decorative',
    environmentTags: ['residential_interior', 'living_room', 'game_room', 'recreation_room', 'commercial', 'entertainment_venue'],
    tags: ['wall_mounted', 'taxidermy', 'trophy', 'bass', 'antlers', 'moose', 'marlin', 'ship_wheel'],
    materialSlots: ['primary', 'secondary', 'accent', 'frame', 'wood', 'glass', 'chrome', 'brass', 'copper', 'whiteTrim', 'darkMetal', 'foliage', 'signalGreen', 'safetyRed'],
    schema: [
      { group: 'Wall Mount Type', tab: 'structure' },
      {
        key: 'mountStyle',
        label: 'Mount Type',
        type: 'select',
        tab: 'structure',
        default: 'singing_bass_plaque',
        options: [
          ['singing_bass_plaque', 'Singing Mounted Bass Plaque'],
          ['mounted_deer_antlers', 'Mounted Deer Antlers Plaque'],
          ['mounted_moose_head', 'Mounted Moose Head Trophy'],
          ['mounted_blue_marlin', 'Mounted Blue Marlin Trophy'],
          ['framed_butterfly_insect_case', 'Framed Butterfly & Insect Case'],
          ['wall_antique_ship_wheel', 'Antique Nautical Ship Wheel'],
          ['crossed_swords_shield', 'Crossed Swords Heraldic Shield'],
          ['antler_coat_key_rack', 'Wall Antler Coat & Key Rack']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.32, max: 1.35, step: 0.04, unit: 'm', default: 0.58 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 0.28, max: 1.15, step: 0.04, unit: 'm', default: 0.48 }
    ],
    presets: [
      { id: 'singing_mounted_bass_plaque', label: 'Singing Mounted Bass Plaque', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#7a4f2b', params: { mountStyle: 'singing_bass_plaque', width: 0.56, height: 0.38 } },
      { id: 'mounted_deer_antlers_plaque', label: 'Mounted Deer Head & Antlers', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#694022', secondaryColor: '#9c7856', params: { mountStyle: 'mounted_deer_antlers', width: 0.64, height: 0.68 } },
      { id: 'mounted_moose_head_trophy', label: 'Mounted Moose Head Trophy', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#54331b', frameColor: '#4f3a2a', params: { mountStyle: 'mounted_moose_head', width: 0.92, height: 0.78 } },
      { id: 'mounted_blue_marlin_plaque', label: 'Mounted Blue Marlin Trophy', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#6d4729', primaryColor: '#1b4b7a', accentColor: '#3687c9', params: { mountStyle: 'mounted_blue_marlin', width: 1.24, height: 0.52 } },
      { id: 'framed_butterfly_insect_case', label: 'Framed Butterfly & Insect Case', locationContext: 'interior', paletteFamily: 'clean_medical_office', woodColor: '#5c3c22', accentColor: '#2898d8', params: { mountStyle: 'framed_butterfly_insect_case', width: 0.58, height: 0.46 } },
      { id: 'wall_antique_ship_wheel', label: 'Antique Nautical Ship Wheel', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#6b4423', params: { mountStyle: 'wall_antique_ship_wheel', width: 0.78, height: 0.78 } },
      { id: 'crossed_swords_heraldic_shield', label: 'Crossed Swords & Heraldic Shield', locationContext: 'interior', paletteFamily: 'modern_corporate', primaryColor: '#8c2224', params: { mountStyle: 'crossed_swords_shield', width: 0.76, height: 0.82 } },
      { id: 'antler_coat_key_rack', label: 'Wall Antler Coat & Key Rack', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#7a5230', params: { mountStyle: 'antler_coat_key_rack', width: 0.68, height: 0.34 } }
    ],
    buildGeometry: wtdBuildWallNoveltyTaxidermy
  });

  registerObjectFamily({
    id: 'trophies_awards_plaques',
    categoryId: '29_residential_household',
    categories: ['29_residential_household', '27_sims_everyday_misc', 'office_public_interiors'],
    subcategory: 'Wall Trophies, Plaques & Art',
    subcategories: ['Wall Trophies, Plaques & Art', 'Lobbies, Decor & Collectibles'],
    label: 'Trophies, Awards & Framed Plaques',
    description: 'Loving cup trophy trios, bowling & sports figurine trophies, championship belt racks, gold records, Employee of the Month plaques, medal shadow boxes, crystal awards, and framed jerseys.',
    attachmentProfile: 'surface_placed',
    supportedAttachments: ['surface_placed', 'wall_mounted'],
    locationContext: 'interior',
    architecturalStyle: 'modern',
    sizeClass: 'small',
    functionalRole: 'decorative',
    environmentTags: ['residential_interior', 'office', 'lobby', 'game_room', 'recreation_room', 'gym'],
    tags: ['trophy', 'award', 'plaque', 'record', 'jersey', 'medal', 'championship', 'check'],
    materialSlots: ['primary', 'secondary', 'accent', 'frame', 'wood', 'glass', 'chrome', 'brass', 'copper', 'stone', 'darkMetal', 'whiteTrim', 'safetyRed', 'signalGreen'],
    schema: [
      { group: 'Trophy & Award Model', tab: 'structure' },
      {
        key: 'awardStyle',
        label: 'Award Type',
        type: 'select',
        tab: 'structure',
        default: 'loving_cup_trio',
        options: [
          ['loving_cup_trio', 'Gold, Silver & Bronze Loving Cups'],
          ['bowling_sports_trophies', 'Bowling & Sports Figurine Trophies'],
          ['championship_belt_rack', 'Championship Belt Wall Rack'],
          ['framed_gold_record', 'Framed Gold Record Plaque'],
          ['employee_month_plaque', 'Employee of the Month Plaque'],
          ['medal_ribbon_shadow_box', 'Medal & Ribbon Shadow Box'],
          ['crystal_award_novelty_check', 'Crystal Award & Novelty Check'],
          ['framed_sports_jersey', 'Framed Sports Jersey Display']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.24, max: 1.35, step: 0.04, unit: 'm', default: 0.62 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 0.22, max: 1.2, step: 0.04, unit: 'm', default: 0.48 }
    ],
    presets: [
      { id: 'loving_cup_trophy_trio', label: 'Gold, Silver & Bronze Loving Cups', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#4f3018', params: { awardStyle: 'loving_cup_trio', width: 0.64, height: 0.34 } },
      { id: 'bowling_sports_figurine_trophies', label: 'Bowling Pin & Sports Trophies', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#5c3b20', params: { awardStyle: 'bowling_sports_trophies', width: 0.62, height: 0.44 } },
      { id: 'championship_belt_wall_rack', label: 'Championship Belt Wall Rack', attachmentProfile: 'wall_mounted', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#694022', params: { awardStyle: 'championship_belt_rack', width: 1.08, height: 0.42 } },
      { id: 'framed_gold_platinum_record', label: 'Framed Gold & Platinum Record', attachmentProfile: 'wall_mounted', locationContext: 'interior', paletteFamily: 'modern_corporate', frameColor: '#22262e', params: { awardStyle: 'framed_gold_record', width: 0.56, height: 0.72 } },
      { id: 'employee_of_the_month_plaque', label: 'Employee of the Month Plaque', attachmentProfile: 'wall_mounted', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#6e4524', params: { awardStyle: 'employee_month_plaque', width: 0.52, height: 0.64 } },
      { id: 'medal_ribbon_shadow_box', label: 'Medal & Ribbon Shadow Box', attachmentProfile: 'wall_mounted', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#57331a', secondaryColor: '#24354d', accentColor: '#2972b8', params: { awardStyle: 'medal_ribbon_shadow_box', width: 0.68, height: 0.54 } },
      { id: 'crystal_award_novelty_check', label: 'Crystal Award & Novelty Check', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'clean_medical_office', glassColor: '#cceeff', woodColor: '#754c29', params: { awardStyle: 'crystal_award_novelty_check', width: 0.96, height: 0.48 } },
      { id: 'framed_sports_jersey_case', label: 'Framed Sports Jersey Display', attachmentProfile: 'wall_mounted', locationContext: 'interior', paletteFamily: 'modern_corporate', frameColor: '#22262e', primaryColor: '#1e50a2', params: { awardStyle: 'framed_sports_jersey', width: 0.84, height: 1.05 } }
    ],
    buildGeometry: wtdBuildTrophiesAwardsPlaques
  });

  registerObjectFamily({
    id: 'wall_signs_clocks_art',
    categoryId: '29_residential_household',
    categories: ['29_residential_household', '27_sims_everyday_misc', '09_commercial'],
    subcategory: 'Wall Trophies, Plaques & Art',
    subcategories: ['Wall Trophies, Plaques & Art', 'Hobbies, Music & Arts', 'Game Room & Breakroom Fun'],
    label: 'Wall Signs, Clocks & Decor Art',
    description: 'Neon bar open signs, vintage tin route & soda signs, cafe menu chalkboards, garage tool pegboards, cabinet dartboards, alpine cuckoo clocks, sunburst mirrors with macrame, and pushpin world maps.',
    attachmentProfile: 'wall_mounted',
    supportedAttachments: ['wall_mounted'],
    locationContext: 'interior',
    architecturalStyle: 'modern',
    sizeClass: 'medium',
    functionalRole: 'decorative',
    environmentTags: ['residential_interior', 'game_room', 'garage', 'commercial', 'living_room', 'dining_room'],
    tags: ['wall_mounted', 'neon', 'tin_sign', 'chalkboard', 'pegboard', 'dartboard', 'cuckoo_clock', 'sunburst', 'map'],
    materialSlots: ['primary', 'secondary', 'accent', 'frame', 'wood', 'glass', 'chrome', 'brass', 'copper', 'fabric', 'foliage', 'whiteTrim', 'darkMetal', 'neonGlow', 'safetyRed', 'warningYellow', 'signalGreen'],
    schema: [
      { group: 'Wall Art Style', tab: 'structure' },
      {
        key: 'wallArtStyle',
        label: 'Wall Art Type',
        type: 'select',
        tab: 'structure',
        default: 'neon_open_sign',
        options: [
          ['neon_open_sign', 'Neon Open & Beverage Sign'],
          ['vintage_tin_signs', 'Vintage Route 66 & Soda Tin Signs'],
          ['cafe_menu_chalkboard', 'Cafe Menu Chalkboard Frame'],
          ['pegboard_tool_organizer', 'Wall Pegboard Tool Organizer'],
          ['cabinet_dartboard_set', 'Wooden Cabinet Dartboard Set'],
          ['cuckoo_wall_clock', 'Alpine Chalet Cuckoo Clock'],
          ['sunburst_mirror_macrame', 'Sunburst Mirror & Macrame Art'],
          ['pushpin_world_map', 'Framed World Map With Pushpins']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.34, max: 1.55, step: 0.04, unit: 'm', default: 0.88 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 0.28, max: 1.3, step: 0.04, unit: 'm', default: 0.64 },
      { key: 'signText', label: 'Sign Text', type: 'text', tab: 'details', default: 'Open Bar', maxLength: 18 },
      { key: 'lampLit', label: 'Neon Illuminated', type: 'toggle', tab: 'details', default: true }
    ],
    presets: [
      { id: 'neon_open_bar_sign', label: 'Neon Open & Beverage Sign', locationContext: 'interior', paletteFamily: 'retro_arcade_90s_bright', emissiveColor: '#ff5ed6', params: { wallArtStyle: 'neon_open_sign', width: 0.78, height: 0.44, signText: 'Open Bar', lampLit: true } },
      { id: 'vintage_route66_tin_signs', label: 'Vintage Route 66 & Soda Tin Signs', locationContext: 'interior', paletteFamily: 'retro_arcade_90s_bright', params: { wallArtStyle: 'vintage_tin_signs', width: 0.98, height: 0.54 } },
      { id: 'cafe_menu_chalkboard_frame', label: 'Cafe Menu Chalkboard Frame', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#7a4e2a', params: { wallArtStyle: 'cafe_menu_chalkboard', width: 0.96, height: 0.68, signText: 'Cafe Menu' } },
      { id: 'garage_tool_pegboard_rack', label: 'Wall Pegboard Tool Organizer', locationContext: 'interior', paletteFamily: 'modern_corporate', secondaryColor: '#b58d58', accentColor: '#2b6cb0', params: { wallArtStyle: 'pegboard_tool_organizer', width: 1.05, height: 0.66 } },
      { id: 'wood_cabinet_dartboard_set', label: 'Wooden Cabinet Dartboard Set', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#693f1f', params: { wallArtStyle: 'cabinet_dartboard_set', width: 1.12, height: 0.72 } },
      { id: 'alpine_cuckoo_wall_clock', label: 'Alpine Chalet Cuckoo Clock', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#663c1e', accentColor: '#2d7a47', params: { wallArtStyle: 'cuckoo_wall_clock', width: 0.44, height: 0.72 } },
      { id: 'sunburst_mirror_macrame_art', label: 'Sunburst Mirror & Macrame Art', locationContext: 'interior', paletteFamily: 'modern_corporate', fabricColor: '#d9ccb8', woodColor: '#825732', params: { wallArtStyle: 'sunburst_mirror_macrame', width: 1.18, height: 0.74 } },
      { id: 'framed_pushpin_travel_map', label: 'Framed World Map With Pushpins', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#784f2b', secondaryColor: '#d8cfb8', accentColor: '#2974b8', params: { wallArtStyle: 'pushpin_world_map', width: 1.14, height: 0.72 } }
    ],
    buildGeometry: wtdBuildWallSignsClocksArt
  });
}

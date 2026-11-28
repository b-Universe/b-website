import { clamp } from '../utils.js';
import { registerObjectFamily } from '../core/registry.js';
import { objCreateSignPlane } from '../geometry/primitives.js';

function amsAddGlassDoor(b, cx, cy, cz, w, h, frameRole = 'chrome', handleAtTop = true) {
  b.addBox(cx, cy, cz, w, h, 0.026, { materialRole: frameRole, layer: 'body' });
  b.addBox(cx, cy, cz + 0.008, w * 0.76, h * 0.64, 0.014, { materialRole: 'glass', layer: 'detail' });
  const hy = handleAtTop ? cy + h * 0.41 : cy - h * 0.41;
  b.addCylinder(cx, hy, cz + 0.036, 0.011, 0.011, w * 0.72, 8, 'x', 'chrome', 'detail');
  b.addBox(cx - w * 0.3, hy, cz + 0.022, 0.018, 0.018, 0.026, { materialRole: 'darkMetal', layer: 'detail' });
  b.addBox(cx + w * 0.3, hy, cz + 0.022, 0.018, 0.018, 0.026, { materialRole: 'darkMetal', layer: 'detail' });
}

function amsBuildKitchenMajorAppliances(group, cfg, b, mats, meta) {
  const mode = cfg.majorKitchenStyle || 'pro_double_oven_gas_range';
  const w = clamp(cfg.width || 1.18, 0.48, 1.9);
  const h = clamp(cfg.height || 0.96, 0.68, 2.2);
  const d = clamp(cfg.depth || 0.74, 0.48, 1.35);
  const lit = cfg.lampLit !== false;
  meta.interaction = { interactable: true, actionType: 'operate_appliance' };

  if (mode === 'pro_double_oven_gas_range') {
    b.addBox(0, 0.04, 0, w * 0.96, 0.08, d * 0.92, { materialRole: 'darkMetal', layer: 'body' });
    b.addBox(0, 0.48, -0.01, w, 0.8, d * 0.96, { materialRole: 'chrome', layer: 'body' });
    // Twin oven doors side by side
    amsAddGlassDoor(b, -w * 0.24, 0.42, d * 0.49, w * 0.45, 0.56, 'chrome', true);
    amsAddGlassDoor(b, w * 0.24, 0.42, d * 0.49, w * 0.45, 0.56, 'chrome', true);
    // Bullnose dial panel + pro red knobs
    b.addBox(0, 0.81, d * 0.49, w, 0.13, 0.055, { materialRole: 'darkMetal', layer: 'detail' });
    for (let i = 0; i < 6; i++) {
      const kx = -w * 0.38 + i * (w * 0.152);
      b.addCylinder(kx, 0.81, d * 0.53, 0.022, 0.022, 0.025, 10, 'z', i % 3 === 0 ? 'safetyRed' : 'chrome', 'detail');
    }
    // 6 gas burners + cast-iron grates on top deck
    b.addBox(0, 0.9, 0, w, 0.036, d * 0.94, { materialRole: 'darkMetal', layer: 'body' });
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        const bx = (c - 1) * (w * 0.3);
        const bz = (r === 0 ? -1 : 1) * (d * 0.22);
        b.addCylinder(bx, 0.928, bz, 0.055, 0.062, 0.018, 10, 'y', 'darkMetal', 'detail');
        b.addBox(bx, 0.938, bz, w * 0.26, 0.014, d * 0.38, { materialRole: 'frame', layer: 'detail' });
      }
    }
    // High stainless backsplash shelf
    b.addBox(0, 1.12, -d * 0.45, w, 0.42, 0.055, { materialRole: 'chrome', layer: 'body' });
    b.addBox(0, 1.32, -d * 0.36, w, 0.024, 0.22, { materialRole: 'chrome', layer: 'detail' });
    return;
  }

  if (mode === 'built_in_wall_double_oven') {
    // Wall mounted flush at z = 0 extending into +z
    b.addBox(0, 0, d * 0.48, w, h, d * 0.96, { materialRole: 'chrome', layer: 'body' });
    b.addBox(0, h * 0.43, d * 0.97, w * 0.94, h * 0.1, 0.03, { materialRole: 'darkMetal', layer: 'detail' });
    b.addBox(0, h * 0.43, d * 0.99, w * 0.34, h * 0.045, 0.01, { materialRole: lit ? 'neonGlow' : 'darkMetal', layer: 'detail' });
    amsAddGlassDoor(b, 0, h * 0.18, d * 0.97, w * 0.9, h * 0.34, 'chrome', true);
    amsAddGlassDoor(b, 0, -h * 0.23, d * 0.97, w * 0.9, h * 0.34, 'chrome', true);
    b.addLouverGrille(0, -h * 0.44, d * 0.96, w * 0.86, 0.06, 3, 'z', 'darkMetal', 'detail');
    return;
  }

  if (mode === 'island_ceiling_range_hood') {
    // Ceiling mounted at y = 0 hanging down into -y
    b.addBox(0, -0.02, 0, w * 0.48, 0.04, d * 0.44, { materialRole: 'chrome', layer: 'body' });
    const flueH = Math.max(0.45, h * 0.72);
    b.addBox(0, -0.04 - flueH * 0.5, 0, w * 0.26, flueH, d * 0.28, { materialRole: 'chrome', layer: 'body' });
    const canopyY = -0.04 - flueH - 0.08;
    b.addTrapezoidBox(0, canopyY, 0, w, d, w * 0.28, d * 0.3, 0.16, { materialRole: 'chrome', layer: 'body' });
    b.addBox(0, canopyY - 0.095, 0, w, 0.045, d, { materialRole: 'chrome', layer: 'detail' });
    b.addBox(0, canopyY - 0.095, d * 0.51, 0.22, 0.025, 0.012, { materialRole: 'darkMetal', layer: 'detail' });
    for (const bx of [-w * 0.28, 0, w * 0.28]) {
      b.addBox(bx, canopyY - 0.11, 0, w * 0.24, 0.018, d * 0.68, { materialRole: 'darkMetal', layer: 'detail' });
    }
    b.addBox(-w * 0.34, canopyY - 0.115, -d * 0.32, 0.08, 0.012, 0.08, { materialRole: lit ? 'lampGlow' : 'glass', layer: 'detail' });
    b.addBox(w * 0.34, canopyY - 0.115, -d * 0.32, 0.08, 0.012, 0.08, { materialRole: lit ? 'lampGlow' : 'glass', layer: 'detail' });
    if (lit) {
      meta.lightSources.push({ id: 'hood_task_light', type: 'point', positionMeters: [0, canopyY - 0.25, 0], color: '#fff2d0', intensity: 1.25, rangeMeters: 3.4, enabled: true });
    }
    return;
  }

  if (mode === 'undercounter_nugget_ice_maker') {
    b.addBox(0, 0.04, 0, w * 0.94, 0.08, d * 0.9, { materialRole: 'darkMetal', layer: 'body' });
    b.addBox(0, h * 0.5 + 0.04, 0, w, h - 0.08, d, { materialRole: 'chrome', layer: 'body' });
    b.addBox(0, h * 0.54, d * 0.51, w * 0.92, h * 0.74, 0.026, { materialRole: 'chrome', layer: 'detail' });
    b.addCylinder(0, h * 0.82, d * 0.545, 0.011, 0.011, w * 0.72, 8, 'x', 'chrome', 'detail');
    b.addLouverGrille(0, 0.1, d * 0.51, w * 0.88, 0.12, 4, 'z', 'darkMetal', 'detail');
    b.addBox(w * 0.32, h * 0.92, d * 0.51, 0.035, 0.018, 0.012, { materialRole: lit ? 'holoEnergy' : 'darkMetal', layer: 'detail' });
    return;
  }

  if (mode === 'deep_garage_chest_freezer') {
    b.addBox(0, 0.03, 0, w * 0.95, 0.06, d * 0.92, { materialRole: 'darkMetal', layer: 'body' });
    b.addChamferBox(0, h * 0.44 + 0.03, 0, w, h * 0.84, d, 0.018, { materialRole: 'whiteTrim', layer: 'body' });
    b.addChamferBox(0, h - 0.04, 0, w + 0.015, 0.08, d + 0.015, 0.015, { materialRole: 'whiteTrim', layer: 'detail' });
    b.addBox(0, h - 0.04, d * 0.515, 0.24, 0.036, 0.024, { materialRole: 'darkMetal', layer: 'detail' });
    b.addCylinder(0.18, h * 0.84, d * 0.505, 0.014, 0.014, 0.016, 8, 'z', 'chrome', 'detail');
    b.addBox(-w * 0.36, 0.14, d * 0.505, 0.04, 0.02, 0.01, { materialRole: lit ? 'signalGreen' : 'darkMetal', layer: 'detail' });
    b.addLouverGrille(w * 0.505, 0.22, 0, d * 0.48, 0.24, 5, 'x', 'darkMetal', 'detail');
    return;
  }

  if (mode === 'upright_frost_free_freezer') {
    b.addBox(0, 0.04, 0, w * 0.94, 0.08, d * 0.9, { materialRole: 'darkMetal', layer: 'body' });
    b.addBox(0, h * 0.5 + 0.04, 0, w, h - 0.08, d, { materialRole: 'whiteTrim', layer: 'body' });
    b.addChamferBox(0, h * 0.54, d * 0.51, w * 0.96, h * 0.86, 0.045, 0.014, { materialRole: 'whiteTrim', layer: 'detail' });
    b.addCylinder(w * 0.38, h * 0.54, d * 0.56, 0.014, 0.014, h * 0.58, 8, 'y', 'chrome', 'detail');
    b.addBox(0, h * 0.78, d * 0.535, 0.18, 0.075, 0.012, { materialRole: 'darkMetal', layer: 'detail' });
    b.addLouverGrille(0, 0.08, d * 0.5, w * 0.9, 0.09, 3, 'z', 'darkMetal', 'detail');
    return;
  }

  if (mode === 'commercial_twin_deep_fryer') {
    b.addSupportLegs(0, 0, 0.16, w * 0.84, d * 0.82, 0.04, 'chrome', 0);
    b.addBox(0, 0.55, 0, w, 0.78, d, { materialRole: 'chrome', layer: 'body' });
    b.addBox(0, 1.08, -d * 0.45, w, 0.34, 0.06, { materialRole: 'chrome', layer: 'body' });
    b.addBox(0, 0.94, 0, w * 0.86, 0.04, d * 0.76, { materialRole: 'warningYellow', layer: 'detail' });
    // Dual wire fry baskets with colored grip handles
    for (const bx of [-w * 0.24, w * 0.24]) {
      b.addBox(bx, 0.99, d * 0.04, w * 0.36, 0.12, d * 0.44, { materialRole: 'darkMetal', layer: 'detail' });
      b.addPipeSegment(bx, 1.02, d * 0.26, bx, 1.07, d * 0.56, 0.014, 6, 'chrome', 'detail');
      b.addCylinder(bx, 1.08, d * 0.58, 0.02, 0.018, 0.14, 8, 'z', bx < 0 ? 'safetyRed' : 'accent', 'detail');
    }
    b.addBox(0, 0.5, d * 0.51, w * 0.9, 0.56, 0.024, { materialRole: 'chrome', layer: 'detail' });
    return;
  }

  // brick_deck_pizza_oven
  b.addBox(0, 0.42, 0, w, 0.84, d, { materialRole: 'stone', layer: 'body' });
  b.addBox(0, 0.32, d * 0.1, w * 0.62, 0.48, d * 0.68, { materialRole: 'darkMetal', layer: 'body' });
  // Stacked split logs in base niche
  for (let i = 0; i < 4; i++) {
    b.addCylinder(-w * 0.18 + i * 0.11, 0.14, d * 0.24, 0.042, 0.045, 0.32, 7, 'z', 'wood', 'detail');
  }
  b.addBox(0, 0.87, d * 0.04, w + 0.06, 0.06, d + 0.08, { materialRole: 'stone', layer: 'detail' });
  // Dome oven chamber in brick
  b.addCylinder(0, 1.15, -0.02, w * 0.44, w * 0.48, 0.52, 12, 'y', 'brick', 'body');
  b.addBox(0, 1.1, d * 0.36, w * 0.46, 0.32, 0.24, { materialRole: 'brick', layer: 'body' });
  b.addBox(0, 1.04, d * 0.48, w * 0.32, 0.2, 0.04, { materialRole: lit ? 'signalAmber' : 'darkMetal', layer: 'detail' });
  b.addCylinder(0, 1.66, -0.06, 0.11, 0.12, 0.54, 10, 'y', 'darkMetal', 'body');
  b.addCylinder(0, 1.94, -0.06, 0.15, 0.15, 0.03, 10, 'y', 'copper', 'detail');
  if (lit) {
    meta.lightSources.push({ id: 'oven_hearth_glow', type: 'point', positionMeters: [0, 1.05, d * 0.52], color: '#ff8a24', intensity: 1.5, rangeMeters: 3.6, enabled: true });
  }
}

function amsBuildLaundryUtilityAppliances(group, cfg, b, mats, meta) {
  const mode = cfg.laundryUtilityStyle || 'pedestal_washer_dryer_pair';
  const w = clamp(cfg.width || 1.48, 0.5, 2.0);
  const h = clamp(cfg.height || 1.32, 0.36, 2.15);
  const d = clamp(cfg.depth || 0.76, 0.24, 1.05);
  const lit = cfg.lampLit !== false;
  meta.interaction = { interactable: true, actionType: 'operate_utility' };

  if (mode === 'pedestal_washer_dryer_pair') {
    const unitW = w * 0.47;
    for (const side of [-1, 1]) {
      const ux = side * (w * 0.255);
      // Storage pedestal + front load unit
      b.addDrawerStack(ux, 0, 0, unitW, 0.36, d, 1, { bodyRole: 'primary', frontRole: 'secondary', handleRole: 'chrome' });
      b.addBox(ux, 0.82, 0, unitW, 0.9, d, { materialRole: 'primary', layer: 'body' });
      b.addPrismRing(ux, 0.8, d * 0.515, 0.24, 0.19, 0.045, 16, 'z', 'chrome', 'detail');
      b.addCylinder(ux, 0.8, d * 0.52, 0.185, 0.185, 0.03, 16, 'z', 'glass', 'detail');
      b.addBox(ux, 1.18, d * 0.51, unitW * 0.92, 0.12, 0.025, { materialRole: 'darkMetal', layer: 'detail' });
      b.addCylinder(ux, 1.18, d * 0.535, 0.028, 0.028, 0.024, 10, 'z', 'chrome', 'detail');
      b.addBox(ux - unitW * 0.3, 1.18, d * 0.528, 0.08, 0.025, 0.01, { materialRole: lit ? 'holoEnergy' : 'darkMetal', layer: 'detail' });
    }
    return;
  }

  if (mode === 'top_load_agitator_washer') {
    b.addBox(0, 0.45, 0, w, 0.9, d, { materialRole: 'whiteTrim', layer: 'body' });
    b.addBox(0, 0.915, 0.04, w * 0.84, 0.03, d * 0.72, { materialRole: 'chrome', layer: 'detail' });
    b.addCylinder(0, 0.92, 0.04, w * 0.28, w * 0.28, 0.02, 14, 'y', 'glass', 'detail');
    b.addTrapezoidBox(0, 1.0, -d * 0.39, w, 0.18, w, 0.08, 0.18, { materialRole: 'whiteTrim', layer: 'body' });
    b.addCylinder(0, 1.01, -d * 0.34, 0.032, 0.032, 0.03, 10, 'z', 'chrome', 'detail');
    b.addCylinder(-w * 0.28, 1.01, -d * 0.34, 0.02, 0.02, 0.024, 8, 'z', 'darkMetal', 'detail');
    b.addCylinder(w * 0.28, 1.01, -d * 0.34, 0.02, 0.02, 0.024, 8, 'z', 'darkMetal', 'detail');
    return;
  }

  if (mode === 'utility_laundry_sink') {
    b.addSupportLegs(0, 0, 0.48, w * 0.86, d * 0.78, 0.034, 'frame', 0);
    b.addBox(0, 0.68, 0, w, 0.4, d, { materialRole: 'whiteTrim', layer: 'body' });
    b.addBox(0, 0.72, 0.03, w * 0.86, 0.34, d * 0.78, { materialRole: 'secondary', layer: 'detail' });
    b.addCylinder(0, 0.96, -d * 0.38, 0.024, 0.028, 0.16, 10, 'y', 'chrome', 'detail');
    b.addPipeSegment(0, 1.04, -d * 0.38, 0, 1.18, -d * 0.22, 0.015, 8, 'chrome', 'detail');
    b.addPipeSegment(0, 1.18, -d * 0.22, 0, 1.04, -d * 0.06, 0.015, 8, 'chrome', 'detail');
    b.addCylinder(0, 0.34, 0, 0.026, 0.026, 0.26, 8, 'y', 'darkMetal', 'detail');
    return;
  }

  if (mode === 'tankless_wall_water_heater') {
    b.addChamferBox(0, 0, d * 0.5, w, h, d, 0.018, { materialRole: 'whiteTrim', layer: 'body' });
    b.addBox(0, 0.08, d + 0.008, w * 0.38, 0.09, 0.014, { materialRole: 'darkMetal', layer: 'detail' });
    b.addBox(0, 0.08, d + 0.014, w * 0.24, 0.045, 0.008, { materialRole: lit ? 'signalAmber' : 'darkMetal', layer: 'detail' });
    b.addCylinder(0, h * 0.5 + 0.08, d * 0.45, 0.065, 0.065, 0.16, 10, 'y', 'chrome', 'detail');
    for (let i = -1; i <= 1; i++) {
      b.addPipeSegment(i * 0.09, -h * 0.5, d * 0.45, i * 0.09, -h * 0.5 - 0.16, d * 0.45, 0.016, 8, i === 0 ? 'warningYellow' : 'copper', 'detail');
    }
    return;
  }

  if (mode === 'central_vacuum_wall_unit') {
    b.addBox(0, 0, 0.02, w * 0.65, h * 0.65, 0.035, { materialRole: 'frame', layer: 'body' });
    b.addCylinder(0, h * 0.16, d * 0.56, w * 0.4, w * 0.4, h * 0.46, 12, 'y', 'chrome', 'body');
    b.addCylinder(0, -h * 0.18, d * 0.56, w * 0.41, w * 0.38, h * 0.42, 12, 'y', 'accent', 'body');
    b.addCylinder(0, 0.04, d * 0.96, 0.042, 0.042, 0.06, 10, 'z', 'darkMetal', 'detail');
    b.addPipeSegment(0, 0.04, d * 0.98, w * 0.46, -0.18, d * 0.72, 0.022, 8, 'darkMetal', 'detail');
    return;
  }

  if (mode === 'retro_garage_beer_fridge') {
    b.addSupportLegs(0, 0, 0.07, w * 0.8, d * 0.74, 0.042, 'chrome', 0);
    b.addChamferBox(0, h * 0.5 + 0.035, 0, w, h - 0.07, d, 0.055, { materialRole: 'safetyRed', layer: 'body' });
    b.addChamferBox(0, h * 0.52, d * 0.5, w * 0.94, h * 0.84, 0.055, 0.038, { materialRole: 'safetyRed', layer: 'detail' });
    b.addBox(0, h * 0.82, d * 0.535, w * 0.32, 0.032, 0.014, { materialRole: 'chrome', layer: 'detail' });
    b.addBox(w * 0.34, h * 0.56, d * 0.545, 0.036, 0.22, 0.048, { materialRole: 'chrome', layer: 'detail' });
    return;
  }

  if (mode === 'home_furnace_water_softener') {
    // Furnace left + Water Softener resin tank right
    b.addBox(-w * 0.22, h * 0.44, 0, w * 0.48, h * 0.88, d, { materialRole: 'frame', layer: 'body' });
    b.addLouverGrille(-w * 0.22, h * 0.68, d * 0.51, w * 0.36, 0.2, 5, 'z', 'darkMetal', 'detail');
    b.addCylinder(-w * 0.22, h * 0.98, 0, 0.08, 0.08, 0.22, 10, 'y', 'chrome', 'body');
    b.addCylinder(w * 0.28, h * 0.38, 0, 0.16, 0.16, h * 0.76, 12, 'y', 'accent', 'body');
    b.addBox(w * 0.28, h * 0.82, 0, 0.16, 0.14, 0.18, { materialRole: 'darkMetal', layer: 'detail' });
    return;
  }

  // indoor_mini_split_ac_head (wall_mounted at z >= 0)
  b.addChamferBox(0, 0, d * 0.48, w, h, d, 0.028, { materialRole: 'whiteTrim', layer: 'body' });
  b.addBox(0, -h * 0.28, d * 0.92, w * 0.88, 0.036, 0.048, { materialRole: 'secondary', layer: 'detail', rotXDeg: 24 });
  b.addBox(w * 0.32, 0.02, d * 0.98, 0.085, 0.028, 0.01, { materialRole: lit ? 'holoEnergy' : 'darkMetal', layer: 'detail' });
}

function amsBuildSmallKitchenAppliances(group, cfg, b, mats, meta) {
  const mode = cfg.smallApplianceStyle || 'food_processor_immersion_blender';
  const w = clamp(cfg.width || 0.48, 0.24, 1.05);
  const h = clamp(cfg.height || 0.36, 0.18, 0.58);
  const lit = cfg.lampLit !== false;
  meta.interaction = { interactable: true, actionType: 'use_small_appliance' };

  if (mode === 'food_processor_immersion_blender') {
    b.addBox(-w * 0.22, 0.065, 0, 0.18, 0.13, 0.2, { materialRole: 'chrome', layer: 'body' });
    b.addCylinder(-w * 0.22, 0.21, 0, 0.082, 0.08, 0.16, 12, 'y', 'glass', 'detail');
    b.addCylinder(-w * 0.22, 0.31, 0, 0.084, 0.084, 0.025, 12, 'y', 'darkMetal', 'detail');
    b.addCylinder(-w * 0.22, 0.36, 0, 0.024, 0.026, 0.08, 8, 'y', 'glass', 'detail');
    // Immersion wand stand right
    b.addCylinder(w * 0.24, 0.015, 0, 0.065, 0.07, 0.03, 10, 'y', 'darkMetal', 'body');
    b.addCylinder(w * 0.24, 0.18, 0, 0.022, 0.022, 0.32, 8, 'y', 'chrome', 'detail');
    b.addCylinder(w * 0.24, 0.28, 0, 0.028, 0.028, 0.14, 8, 'y', 'primary', 'body');
    return;
  }

  if (mode === 'countertop_convection_fryer') {
    b.addBox(-w * 0.2, h * 0.44, 0, w * 0.56, h * 0.88, 0.32, { materialRole: 'chrome', layer: 'body' });
    b.addBox(-w * 0.25, h * 0.42, 0.165, w * 0.38, h * 0.56, 0.015, { materialRole: 'glass', layer: 'detail' });
    b.addBox(-w * 0.25, h * 0.42, 0.15, w * 0.34, 0.01, 0.18, { materialRole: lit ? 'signalAmber' : 'darkMetal', layer: 'detail' });
    b.addCylinder(w * 0.28, h * 0.46, 0, 0.13, 0.11, h * 0.86, 12, 'y', 'darkMetal', 'body');
    b.addBox(w * 0.28, 0.16, 0.13, 0.032, 0.11, 0.035, { materialRole: 'chrome', layer: 'detail' });
    return;
  }

  if (mode === 'panini_press_indoor_grill') {
    b.addChamferBox(0, 0.045, 0, w * 0.82, 0.075, 0.32, 0.014, { materialRole: 'darkMetal', layer: 'body' });
    b.addBox(0, 0.088, 0, w * 0.72, 0.022, 0.25, { materialRole: 'frame', layer: 'detail' });
    b.addChamferBox(0, 0.16, -0.02, w * 0.82, 0.055, 0.3, 0.014, { materialRole: 'chrome', layer: 'body', rotXDeg: -16 });
    b.addCylinder(0, 0.13, 0.2, 0.014, 0.014, w * 0.64, 8, 'x', 'safetyRed', 'detail');
    return;
  }

  if (mode === 'electric_griddle_waffle_maker') {
    b.addBox(-w * 0.18, 0.04, 0, w * 0.58, 0.055, 0.32, { materialRole: 'darkMetal', layer: 'body' });
    b.addBox(-w * 0.18, 0.07, 0, w * 0.5, 0.018, 0.26, { materialRole: 'frame', layer: 'detail' });
    b.addCylinder(w * 0.28, 0.07, 0, 0.11, 0.11, 0.095, 12, 'y', 'chrome', 'body');
    b.addBox(w * 0.28, 0.125, 0.13, 0.06, 0.025, 0.07, { materialRole: 'darkMetal', layer: 'detail' });
    return;
  }

  if (mode === 'bread_maker_ice_cream_maker') {
    b.addChamferBox(-w * 0.22, 0.17, 0, 0.24, 0.34, 0.28, 0.018, { materialRole: 'chrome', layer: 'body' });
    b.addBox(-w * 0.22, 0.34, -0.01, 0.18, 0.025, 0.18, { materialRole: 'glass', layer: 'detail' });
    b.addCylinder(w * 0.22, 0.14, 0, 0.12, 0.11, 0.28, 14, 'y', 'whiteTrim', 'body');
    b.addCylinder(w * 0.22, 0.295, 0, 0.115, 0.115, 0.03, 14, 'y', 'glass', 'detail');
    return;
  }

  if (mode === 'fondue_pot_electric_wok') {
    b.addCylinder(-w * 0.24, 0.05, 0, 0.09, 0.1, 0.08, 10, 'y', 'darkMetal', 'body');
    b.addCylinder(-w * 0.24, 0.14, 0, 0.11, 0.09, 0.11, 12, 'y', 'copper', 'body');
    b.addPipeSegment(-w * 0.28, 0.18, 0, -w * 0.38, 0.29, 0.04, 0.006, 5, 'safetyRed', 'detail');
    b.addCylinder(w * 0.22, 0.09, 0, 0.16, 0.09, 0.11, 12, 'y', 'darkMetal', 'body');
    b.addCylinder(w * 0.22, 0.17, 0, 0.05, 0.155, 0.055, 12, 'y', 'glass', 'detail');
    return;
  }

  if (mode === 'sous_vide_water_bath_dehydrator') {
    b.addBox(-w * 0.22, 0.11, 0, 0.24, 0.22, 0.2, { materialRole: 'glass', layer: 'detail' });
    b.addCylinder(-w * 0.14, 0.18, 0.04, 0.028, 0.028, 0.32, 10, 'y', 'chrome', 'body');
    b.addCylinder(w * 0.24, 0.16, 0, 0.14, 0.14, 0.3, 12, 'y', 'whiteTrim', 'body');
    for (let t = 0; t < 4; t++) {
      b.addPrismRing(w * 0.24, 0.08 + t * 0.055, 0, 0.144, 0.135, 0.016, 12, 'y', 'glass', 'detail');
    }
    return;
  }

  // coffee_grinder_kettle_carbonator
  b.addBox(-w * 0.34, 0.16, 0, 0.12, 0.32, 0.16, { materialRole: 'darkMetal', layer: 'body' });
  b.addCone(-w * 0.34, 0.36, 0, 0.06, -0.09, 10, 'glass', 'detail');
  b.addCylinder(-w * 0.12, 0.09, 0, 0.07, 0.085, 0.18, 12, 'y', 'darkMetal', 'body');
  b.addPipeSegment(-w * 0.06, 0.05, 0, 0.0, 0.18, 0, 0.008, 6, 'darkMetal', 'detail');
  b.addCylinder(0.08, 0.1, 0, 0.052, 0.052, 0.2, 12, 'y', 'glass', 'detail');
  b.addBox(0.24, 0.18, 0, 0.11, 0.36, 0.15, { materialRole: 'chrome', layer: 'body' });
  b.addChamferBox(w * 0.38, 0.14, 0, 0.16, 0.28, 0.2, 0.015, { materialRole: 'accent', layer: 'body' });
}

function amsBuildHouseholdCareAppliances(group, cfg, b, mats, meta) {
  const mode = cfg.careApplianceStyle || 'robotic_vacuum_dock';
  const w = clamp(cfg.width || 0.62, 0.24, 1.15);
  const h = clamp(cfg.height || 0.88, 0.26, 1.75);
  const lit = cfg.lampLit !== false;
  meta.interaction = { interactable: true, actionType: 'operate_home_care' };

  if (mode === 'robotic_vacuum_dock') {
    b.addBox(0, 0.11, -0.18, 0.26, 0.22, 0.11, { materialRole: 'darkMetal', layer: 'body' });
    b.addBox(0, 0.012, -0.08, 0.24, 0.024, 0.18, { materialRole: 'frame', layer: 'body' });
    b.addCylinder(0, 0.045, 0.05, 0.17, 0.17, 0.075, 16, 'y', 'primary', 'body');
    b.addCylinder(0, 0.092, 0.03, 0.042, 0.042, 0.025, 10, 'y', 'chrome', 'detail');
    b.addCylinder(0, 0.096, 0.03, 0.03, 0.03, 0.01, 10, 'y', lit ? 'holoEnergy' : 'darkMetal', 'detail');
    return;
  }

  if (mode === 'cordless_stick_vacuum_stand') {
    b.addCylinder(0, 0.015, 0, 0.15, 0.16, 0.03, 12, 'y', 'darkMetal', 'body');
    b.addCylinder(0, 0.62, -0.05, 0.016, 0.018, 1.22, 8, 'y', 'frame', 'body');
    b.addBox(0, 0.04, 0.08, 0.26, 0.055, 0.14, { materialRole: 'darkMetal', layer: 'body' });
    b.addCylinder(0, 0.46, 0.06, 0.02, 0.02, 0.78, 8, 'y', 'accent', 'detail');
    b.addCylinder(0, 0.94, 0.05, 0.06, 0.06, 0.2, 10, 'y', 'glass', 'detail');
    b.addBox(0, 1.08, 0.03, 0.09, 0.18, 0.14, { materialRole: 'chrome', layer: 'body' });
    return;
  }

  if (mode === 'upright_carpet_shampooer') {
    b.addBox(0, 0.06, 0.06, 0.34, 0.1, 0.24, { materialRole: 'darkMetal', layer: 'body' });
    b.addCylinder(0, 0.34, 0.01, 0.1, 0.11, 0.48, 12, 'y', 'glass', 'detail');
    b.addCylinder(0, 0.46, 0.02, 0.075, 0.075, 0.22, 10, 'y', 'safetyRed', 'body');
    b.addPipeSegment(0, 0.54, -0.04, 0, 1.08, -0.14, 0.02, 8, 'chrome', 'body');
    b.addBox(0, 1.08, -0.14, 0.16, 0.035, 0.04, { materialRole: 'darkMetal', layer: 'detail' });
    return;
  }

  if (mode === 'standing_garment_steamer') {
    b.addBox(0, 0.12, 0, 0.34, 0.2, 0.26, { materialRole: 'whiteTrim', layer: 'body' });
    b.addCylinder(0.08, 0.26, 0, 0.07, 0.07, 0.18, 10, 'y', 'glass', 'detail');
    b.addCylinder(-0.08, 0.76, -0.04, 0.016, 0.02, 1.38, 8, 'y', 'chrome', 'body');
    b.addBox(-0.08, 1.44, -0.04, 0.38, 0.03, 0.04, { materialRole: 'darkMetal', layer: 'detail' });
    b.addPipeSegment(0.08, 0.34, 0.02, 0.12, 1.12, 0.08, 0.016, 7, 'darkMetal', 'detail');
    return;
  }

  if (mode === 'oil_radiator_tower_heater') {
    b.addBox(-w * 0.24, 0.025, 0, 0.26, 0.03, 0.42, { materialRole: 'darkMetal', layer: 'body' });
    b.addSlattedArray(-w * 0.24, 0.34, 0, 0.38, 7, 0.14, 0.54, 0.022, 'z', 'whiteTrim', 'body', 0);
    b.addCylinder(w * 0.26, 0.42, 0, 0.095, 0.11, 0.84, 10, 'y', 'darkMetal', 'body');
    b.addLouverGrille(w * 0.26, 0.46, 0.095, 0.12, 0.56, 8, 'z', 'chrome', 'detail');
    return;
  }

  if (mode === 'ultrasonic_humidifier_purifier') {
    b.addCylinder(-w * 0.22, 0.34, 0, 0.14, 0.15, 0.68, 14, 'y', 'whiteTrim', 'body');
    b.addCylinder(-w * 0.22, 0.22, 0, 0.143, 0.143, 0.34, 14, 'y', 'darkMetal', 'detail');
    b.addCylinder(w * 0.24, 0.2, 0, 0.11, 0.12, 0.36, 12, 'y', 'glass', 'detail');
    b.addCone(w * 0.24, 0.44, 0, 0.11, 0.14, 12, 'whiteTrim', 'body');
    b.addCylinder(w * 0.24, 0.54, 0, 0.035, 0.015, 0.08, 8, 'y', lit ? 'holoEnergy' : 'glass', 'detail');
    return;
  }

  if (mode === 'hanging_uv_bug_zapper') {
    // Hanging down from y = 0 ceiling hook
    b.addPrismRing(0, -0.02, 0, 0.024, 0.014, 0.016, 8, 'z', 'chrome', 'detail');
    b.addPipeSegment(0, -0.03, 0, 0, -0.14, 0, 0.008, 6, 'chrome', 'detail');
    b.addCone(0, -0.19, 0, 0.15, 0.1, 10, 'darkMetal', 'body');
    b.addCylinder(0, -0.34, 0, 0.06, 0.06, 0.22, 10, 'y', lit ? 'neonGlow' : 'glass', 'detail');
    b.addPrismRing(0, -0.25, 0, 0.135, 0.12, 0.02, 12, 'y', 'chrome', 'detail');
    b.addPrismRing(0, -0.42, 0, 0.135, 0.12, 0.02, 12, 'y', 'chrome', 'detail');
    b.addCylinder(0, -0.45, 0, 0.13, 0.1, 0.04, 10, 'y', 'darkMetal', 'body');
    if (lit) {
      meta.lightSources.push({ id: 'uv_zapper_glow', type: 'point', positionMeters: [0, -0.34, 0], color: '#8f6cff', intensity: 1.3, rangeMeters: 3.2, enabled: true });
    }
    return;
  }

  // vintage_tabletop_sewing_machine
  b.addChamferBox(0, 0.03, 0, w * 0.92, 0.06, 0.24, 0.012, { materialRole: 'whiteTrim', layer: 'body' });
  b.addBox(w * 0.24, 0.16, 0, 0.1, 0.2, 0.12, { materialRole: 'whiteTrim', layer: 'body' });
  b.addChamferBox(0.02, 0.24, 0, w * 0.62, 0.095, 0.1, 0.016, { materialRole: 'whiteTrim', layer: 'body' });
  b.addBox(-w * 0.24, 0.15, 0, 0.065, 0.14, 0.07, { materialRole: 'chrome', layer: 'detail' });
  b.addCylinder(-w * 0.24, 0.08, 0, 0.008, 0.008, 0.07, 6, 'y', 'chrome', 'detail');
  b.addCylinder(w * 0.34, 0.22, 0, 0.048, 0.048, 0.028, 12, 'x', 'chrome', 'detail');
  b.addCylinder(0.08, 0.32, 0, 0.014, 0.014, 0.048, 8, 'y', 'safetyRed', 'detail');
  b.addBox(-w * 0.24, 0.064, 0.01, 0.14, 0.008, 0.12, { materialRole: 'fabric', layer: 'detail' });
}

export function registerAppliancesMajorSmallFamilies() {
  registerObjectFamily({
    id: 'kitchen_major_appliances',
    categoryId: '29_residential_household',
    categories: ['29_residential_household', '09_commercial'],
    subcategory: 'Kitchen Appliances & Counters',
    subcategories: ['Kitchen Appliances & Counters', 'Small & Utility Appliances'],
    label: 'Pro Kitchen Ranges, Ovens & Freezers',
    description: 'Double-oven gas ranges, built-in wall double ovens, island ceiling range hoods, under-counter ice makers, chest & upright freezers, commercial deep fryers, and brick pizza ovens.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing', 'wall_mounted', 'ceiling_mounted'],
    locationContext: 'interior',
    architecturalStyle: 'modern',
    sizeClass: 'medium',
    functionalRole: 'utility',
    environmentTags: ['residential_interior', 'kitchen', 'commercial', 'dining_room'],
    tags: ['appliance', 'oven', 'gas_range', 'range_hood', 'freezer', 'ice_maker', 'deep_fryer', 'pizza_oven'],
    materialSlots: ['primary', 'secondary', 'accent', 'frame', 'wood', 'glass', 'chrome', 'brass', 'copper', 'stone', 'brick', 'darkMetal', 'whiteTrim', 'safetyRed', 'warningYellow', 'signalGreen', 'signalAmber', 'holoEnergy', 'neonGlow', 'lampGlow'],
    schema: [
      { group: 'Major Kitchen Appliance', tab: 'structure' },
      {
        key: 'majorKitchenStyle',
        label: 'Appliance Type',
        type: 'select',
        tab: 'structure',
        default: 'pro_double_oven_gas_range',
        options: [
          ['pro_double_oven_gas_range', 'Pro Double-Oven Gas Range'],
          ['built_in_wall_double_oven', 'Built-In Wall Double Oven'],
          ['island_ceiling_range_hood', 'Island Ceiling Range Hood'],
          ['undercounter_nugget_ice_maker', 'Under-Counter Stainless Ice Maker'],
          ['deep_garage_chest_freezer', 'Deep Garage Chest Freezer'],
          ['upright_frost_free_freezer', 'Upright Frost-Free Freezer'],
          ['commercial_twin_deep_fryer', 'Commercial Twin Deep Fryer'],
          ['brick_deck_pizza_oven', 'Brick & Copper Deck Pizza Oven']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.48, max: 1.9, step: 0.04, unit: 'm', default: 1.18 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 0.68, max: 2.2, step: 0.04, unit: 'm', default: 0.96 },
      { key: 'depth', label: 'Depth', type: 'range', tab: 'structure', min: 0.48, max: 1.35, step: 0.04, unit: 'm', default: 0.74 },
      { key: 'lampLit', label: 'Indicators Lit', type: 'toggle', tab: 'details', default: true }
    ],
    presets: [
      { id: 'pro_double_oven_gas_range', label: 'Pro Double-Oven Gas Range', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', params: { majorKitchenStyle: 'pro_double_oven_gas_range', width: 1.24, height: 0.96, depth: 0.74 } },
      { id: 'built_in_wall_double_oven', label: 'Built-In Wall Double Oven', attachmentProfile: 'wall_mounted', locationContext: 'interior', paletteFamily: 'modern_corporate', params: { majorKitchenStyle: 'built_in_wall_double_oven', width: 0.78, height: 1.32, depth: 0.64, lampLit: true } },
      { id: 'island_ceiling_range_hood', label: 'Island Ceiling Range Hood', attachmentProfile: 'ceiling_mounted', locationContext: 'interior', paletteFamily: 'modern_corporate', params: { majorKitchenStyle: 'island_ceiling_range_hood', width: 1.12, height: 0.88, depth: 0.68, lampLit: true } },
      { id: 'undercounter_nugget_ice_maker', label: 'Under-Counter Stainless Ice Maker', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', params: { majorKitchenStyle: 'undercounter_nugget_ice_maker', width: 0.5, height: 0.86, depth: 0.62, lampLit: true } },
      { id: 'deep_garage_chest_freezer', label: 'Deep Garage Chest Freezer', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'clean_medical_office', params: { majorKitchenStyle: 'deep_garage_chest_freezer', width: 1.38, height: 0.88, depth: 0.72, lampLit: true } },
      { id: 'upright_frost_free_freezer', label: 'Upright Frost-Free Freezer', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'clean_medical_office', params: { majorKitchenStyle: 'upright_frost_free_freezer', width: 0.84, height: 1.78, depth: 0.76 } },
      { id: 'commercial_twin_deep_fryer', label: 'Commercial Twin Deep Fryer', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', params: { majorKitchenStyle: 'commercial_twin_deep_fryer', width: 0.56, height: 1.12, depth: 0.78 } },
      { id: 'brick_deck_pizza_oven', label: 'Brick & Copper Deck Pizza Oven', attachmentProfile: 'ground_standing', locationContext: 'both', paletteFamily: 'modern_corporate', brickColor: '#9c432e', stoneColor: '#666b72', params: { majorKitchenStyle: 'brick_deck_pizza_oven', width: 1.48, height: 1.98, depth: 1.24, lampLit: true } }
    ],
    buildGeometry: amsBuildKitchenMajorAppliances
  });

  registerObjectFamily({
    id: 'laundry_utility_appliances',
    categoryId: '29_residential_household',
    categories: ['29_residential_household', 'building_mechanical'],
    subcategory: 'Bathroom & Laundry Fixtures',
    subcategories: ['Bathroom & Laundry Fixtures', 'Small & Utility Appliances'],
    label: 'Laundry, Hvac & Utility Appliances',
    description: 'Pedestal washer/dryer pairs, top-load agitator washers, utility scrub sinks, tankless wall water heaters, central vacuums, retro beer fridges, furnaces, and mini-split Ac heads.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing', 'wall_mounted'],
    locationContext: 'interior',
    architecturalStyle: 'modern',
    sizeClass: 'medium',
    functionalRole: 'utility',
    environmentTags: ['residential_interior', 'laundry_room', 'utility_room', 'garage', 'plumbing_mechanical'],
    tags: ['laundry', 'washer', 'dryer', 'water_heater', 'central_vacuum', 'beer_fridge', 'furnace', 'mini_split'],
    materialSlots: ['primary', 'secondary', 'accent', 'frame', 'chrome', 'copper', 'glass', 'darkMetal', 'whiteTrim', 'safetyRed', 'warningYellow', 'signalAmber', 'holoEnergy'],
    schema: [
      { group: 'Laundry & Utility Unit', tab: 'structure' },
      {
        key: 'laundryUtilityStyle',
        label: 'Appliance Type',
        type: 'select',
        tab: 'structure',
        default: 'pedestal_washer_dryer_pair',
        options: [
          ['pedestal_washer_dryer_pair', 'Pedestal Washer & Dryer Pair'],
          ['top_load_agitator_washer', 'Top-Load Agitator Washer'],
          ['utility_laundry_sink', 'Deep Utility Laundry Tub & Faucet'],
          ['tankless_wall_water_heater', 'Tankless Wall Water Heater'],
          ['central_vacuum_wall_unit', 'Central Vacuum Wall Power Unit'],
          ['retro_garage_beer_fridge', 'Retro Rounded Garage Beer Fridge'],
          ['home_furnace_water_softener', 'Garage Furnace & Water Softener'],
          ['indoor_mini_split_ac_head', 'Indoor Mini-Split Ac Wall Unit']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.5, max: 2.0, step: 0.04, unit: 'm', default: 1.48 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 0.36, max: 2.15, step: 0.04, unit: 'm', default: 1.32 },
      { key: 'depth', label: 'Depth', type: 'range', tab: 'structure', min: 0.24, max: 1.05, step: 0.04, unit: 'm', default: 0.76 },
      { key: 'lampLit', label: 'Digital Display Lit', type: 'toggle', tab: 'details', default: true }
    ],
    presets: [
      { id: 'pedestal_washer_dryer_pair', label: 'Pedestal Washer & Dryer Pair', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', primaryColor: '#485666', secondaryColor: '#67788a', params: { laundryUtilityStyle: 'pedestal_washer_dryer_pair', width: 1.48, height: 1.28, depth: 0.78, lampLit: true } },
      { id: 'top_load_agitator_washer', label: 'Top-Load Agitator Washer', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'clean_medical_office', params: { laundryUtilityStyle: 'top_load_agitator_washer', width: 0.72, height: 1.08, depth: 0.72 } },
      { id: 'deep_utility_laundry_sink', label: 'Deep Utility Laundry Tub & Faucet', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'clean_medical_office', params: { laundryUtilityStyle: 'utility_laundry_sink', width: 0.68, height: 1.18, depth: 0.64 } },
      { id: 'tankless_wall_water_heater', label: 'Tankless Wall Water Heater', attachmentProfile: 'wall_mounted', locationContext: 'interior', paletteFamily: 'clean_medical_office', params: { laundryUtilityStyle: 'tankless_wall_water_heater', width: 0.5, height: 0.72, depth: 0.28, lampLit: true } },
      { id: 'central_vacuum_wall_unit', label: 'Central Vacuum Wall Power Unit', attachmentProfile: 'wall_mounted', locationContext: 'interior', paletteFamily: 'modern_corporate', accentColor: '#2563a8', params: { laundryUtilityStyle: 'central_vacuum_wall_unit', width: 0.52, height: 0.96, depth: 0.36 } },
      { id: 'retro_garage_beer_fridge', label: 'Retro Rounded Garage Beer Fridge', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'retro_arcade_90s_bright', params: { laundryUtilityStyle: 'retro_garage_beer_fridge', width: 0.72, height: 1.48, depth: 0.68 } },
      { id: 'home_furnace_water_softener', label: 'Garage Furnace & Water Softener', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', accentColor: '#26619c', params: { laundryUtilityStyle: 'home_furnace_water_softener', width: 1.26, height: 1.56, depth: 0.66 } },
      { id: 'indoor_mini_split_ac_head', label: 'Indoor Mini-Split Ac Wall Unit', attachmentProfile: 'wall_mounted', locationContext: 'interior', paletteFamily: 'clean_medical_office', params: { laundryUtilityStyle: 'indoor_mini_split_ac_head', width: 1.06, height: 0.36, depth: 0.25, lampLit: true } }
    ],
    buildGeometry: amsBuildLaundryUtilityAppliances
  });

  registerObjectFamily({
    id: 'small_kitchen_appliances',
    categoryId: '29_residential_household',
    categories: ['29_residential_household', '09_commercial'],
    subcategory: 'Small & Utility Appliances',
    subcategories: ['Small & Utility Appliances', 'Kitchen Appliances & Counters'],
    label: 'Countertop Small Kitchen Appliances',
    description: 'Food processors, air fryers, panini presses, electric griddles & waffle irons, bread & ice cream makers, fondue pots, sous-vide baths, kettles, French presses, and mini fridges.',
    attachmentProfile: 'surface_placed',
    supportedAttachments: ['surface_placed'],
    locationContext: 'interior',
    architecturalStyle: 'modern',
    sizeClass: 'small',
    functionalRole: 'utility',
    environmentTags: ['residential_interior', 'kitchen', 'breakroom', 'dining_room'],
    tags: ['small_appliance', 'countertop', 'blender', 'air_fryer', 'panini', 'waffle', 'kettle', 'mini_fridge'],
    materialSlots: ['primary', 'accent', 'frame', 'chrome', 'copper', 'glass', 'darkMetal', 'whiteTrim', 'safetyRed', 'signalAmber'],
    schema: [
      { group: 'Small Appliance Set', tab: 'structure' },
      {
        key: 'smallApplianceStyle',
        label: 'Appliance Set',
        type: 'select',
        tab: 'structure',
        default: 'food_processor_immersion_blender',
        options: [
          ['food_processor_immersion_blender', 'Food Processor & Immersion Blender'],
          ['countertop_convection_fryer', 'Countertop Convection & Air Fryer'],
          ['panini_press_indoor_grill', 'Panini Press & Contact Grill'],
          ['electric_griddle_waffle_maker', 'Electric Griddle & Waffle Maker'],
          ['bread_maker_ice_cream_maker', 'Bread Maker & Ice Cream Maker'],
          ['fondue_pot_electric_wok', 'Cast Fondue Pot & Electric Wok'],
          ['sous_vide_water_bath_dehydrator', 'Sous-Vide Water Tub & Dehydrator'],
          ['coffee_grinder_kettle_carbonator', 'Kettle, French Press & Carbonator Bar']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.24, max: 1.05, step: 0.04, unit: 'm', default: 0.48 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 0.18, max: 0.58, step: 0.02, unit: 'm', default: 0.36 },
      { key: 'lampLit', label: 'Power Indicator Lit', type: 'toggle', tab: 'details', default: true }
    ],
    presets: [
      { id: 'food_processor_immersion_blender', label: 'Food Processor & Immersion Blender', locationContext: 'interior', paletteFamily: 'modern_corporate', primaryColor: '#a62626', params: { smallApplianceStyle: 'food_processor_immersion_blender', width: 0.46, height: 0.38 } },
      { id: 'countertop_convection_fryer', label: 'Countertop Convection & Air Fryer', locationContext: 'interior', paletteFamily: 'modern_corporate', params: { smallApplianceStyle: 'countertop_convection_fryer', width: 0.72, height: 0.36, lampLit: true } },
      { id: 'panini_press_indoor_grill', label: 'Panini Press & Contact Grill', locationContext: 'interior', paletteFamily: 'modern_corporate', params: { smallApplianceStyle: 'panini_press_indoor_grill', width: 0.42, height: 0.22 } },
      { id: 'electric_griddle_waffle_maker', label: 'Electric Griddle & Waffle Maker', locationContext: 'interior', paletteFamily: 'modern_corporate', params: { smallApplianceStyle: 'electric_griddle_waffle_maker', width: 0.78, height: 0.22 } },
      { id: 'bread_maker_ice_cream_maker', label: 'Bread Maker & Ice Cream Maker', locationContext: 'interior', paletteFamily: 'clean_medical_office', params: { smallApplianceStyle: 'bread_maker_ice_cream_maker', width: 0.62, height: 0.36 } },
      { id: 'fondue_pot_electric_wok', label: 'Cast Fondue Pot & Electric Wok', locationContext: 'interior', paletteFamily: 'modern_corporate', params: { smallApplianceStyle: 'fondue_pot_electric_wok', width: 0.66, height: 0.3 } },
      { id: 'sous_vide_water_bath_dehydrator', label: 'Sous-Vide Water Tub & Dehydrator', locationContext: 'interior', paletteFamily: 'clean_medical_office', params: { smallApplianceStyle: 'sous_vide_water_bath_dehydrator', width: 0.64, height: 0.34 } },
      { id: 'coffee_grinder_kettle_carbonator', label: 'Kettle, French Press & Carbonator Bar', locationContext: 'interior', paletteFamily: 'modern_corporate', accentColor: '#25699e', params: { smallApplianceStyle: 'coffee_grinder_kettle_carbonator', width: 0.96, height: 0.42 } }
    ],
    buildGeometry: amsBuildSmallKitchenAppliances
  });

  registerObjectFamily({
    id: 'household_care_appliances',
    categoryId: '29_residential_household',
    categories: ['29_residential_household', 'office_public_interiors'],
    subcategory: 'Small & Utility Appliances',
    subcategories: ['Small & Utility Appliances', 'Home Lighting, Decor & Clutter'],
    label: 'Household Care, Vacuums & Comfort',
    description: 'Robotic vacuums with charging docks, cordless stick vacuums, carpet shampooers, garment steamers, oil radiators & tower heaters, Hepa purifiers, Uv bug zappers, and sewing machines.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing', 'surface_placed', 'hanging'],
    locationContext: 'interior',
    architecturalStyle: 'modern',
    sizeClass: 'small',
    functionalRole: 'utility',
    environmentTags: ['residential_interior', 'living_room', 'bedroom', 'laundry_room', 'garage'],
    tags: ['vacuum', 'shampooer', 'steamer', 'heater', 'humidifier', 'air_purifier', 'bug_zapper', 'sewing_machine'],
    materialSlots: ['primary', 'accent', 'frame', 'chrome', 'fabric', 'glass', 'darkMetal', 'whiteTrim', 'safetyRed', 'holoEnergy', 'neonGlow'],
    schema: [
      { group: 'Household Care Type', tab: 'structure' },
      {
        key: 'careApplianceStyle',
        label: 'Device Type',
        type: 'select',
        tab: 'structure',
        default: 'robotic_vacuum_dock',
        options: [
          ['robotic_vacuum_dock', 'Robotic Vacuum & Charging Dock'],
          ['cordless_stick_vacuum_stand', 'Cordless Stick Vacuum & Floor Stand'],
          ['upright_carpet_shampooer', 'Upright Deep Carpet Shampooer'],
          ['standing_garment_steamer', 'Standing Boutique Garment Steamer'],
          ['oil_radiator_tower_heater', 'Oil-Filled Radiator & Tower Heater'],
          ['ultrasonic_humidifier_purifier', 'Ultrasonic Humidifier & Hepa Purifier'],
          ['hanging_uv_bug_zapper', 'Hanging Uv Bug Zapper Lantern'],
          ['vintage_tabletop_sewing_machine', 'Classic Tabletop Sewing Machine']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.24, max: 1.15, step: 0.04, unit: 'm', default: 0.62 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 0.26, max: 1.75, step: 0.04, unit: 'm', default: 0.88 },
      { key: 'lampLit', label: 'Active Light On', type: 'toggle', tab: 'details', default: true }
    ],
    presets: [
      { id: 'robotic_vacuum_charging_dock', label: 'Robotic Vacuum & Charging Dock', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', primaryColor: '#252930', params: { careApplianceStyle: 'robotic_vacuum_dock', width: 0.44, height: 0.24, lampLit: true } },
      { id: 'cordless_stick_vacuum_stand', label: 'Cordless Stick Vacuum & Floor Stand', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', accentColor: '#6b3fa0', params: { careApplianceStyle: 'cordless_stick_vacuum_stand', width: 0.34, height: 1.24 } },
      { id: 'upright_carpet_shampooer', label: 'Upright Deep Carpet Shampooer', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', params: { careApplianceStyle: 'upright_carpet_shampooer', width: 0.38, height: 1.12 } },
      { id: 'standing_garment_steamer', label: 'Standing Boutique Garment Steamer', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'clean_medical_office', params: { careApplianceStyle: 'standing_garment_steamer', width: 0.44, height: 1.52 } },
      { id: 'oil_radiator_tower_heater', label: 'Oil-Filled Radiator & Tower Heater', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', params: { careApplianceStyle: 'oil_radiator_tower_heater', width: 0.72, height: 0.86 } },
      { id: 'ultrasonic_humidifier_air_purifier', label: 'Ultrasonic Humidifier & Hepa Purifier', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'clean_medical_office', params: { careApplianceStyle: 'ultrasonic_humidifier_purifier', width: 0.68, height: 0.72, lampLit: true } },
      { id: 'hanging_uv_bug_zapper', label: 'Hanging Uv Bug Zapper Lantern', attachmentProfile: 'hanging', locationContext: 'both', paletteFamily: 'modern_corporate', emissiveColor: '#8f6cff', params: { careApplianceStyle: 'hanging_uv_bug_zapper', width: 0.3, height: 0.52, lampLit: true } },
      { id: 'vintage_tabletop_sewing_machine', label: 'Classic Tabletop Sewing Machine', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'clean_medical_office', fabricColor: '#3a7a9e', params: { careApplianceStyle: 'vintage_tabletop_sewing_machine', width: 0.48, height: 0.36 } }
    ],
    buildGeometry: amsBuildHouseholdCareAppliances
  });
}

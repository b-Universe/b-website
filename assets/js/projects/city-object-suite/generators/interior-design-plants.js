import { clamp } from '../utils.js';
import { registerObjectFamily } from '../core/registry.js';

function idpAddPot(b, cx, botY, cz, rTop, rBot, h, potRole = 'whiteTrim', rimRole = null) {
  b.addCylinder(cx, botY + h * 0.5, cz, rTop, rBot, h, 12, 'y', potRole, 'body');
  b.addCylinder(cx, botY + h - 0.015, cz, rTop * 1.03, rTop * 1.03, 0.032, 12, 'y', rimRole || potRole, 'detail');
  b.addCylinder(cx, botY + h - 0.008, cz, rTop * 0.9, rTop * 0.9, 0.02, 12, 'y', 'darkMetal', 'detail');
}

function idpAddLeafCluster(b, cx, cy, cz, r = 0.14, h = 0.12, role = 'foliage') {
  b.addCylinder(cx, cy, cz, r * 0.78, r, h, 9, 'y', role, 'detail');
  b.addCylinder(cx, cy + h * 0.45, cz, r * 0.42, r * 0.72, h * 0.7, 8, 'y', role, 'detail');
}

function idpBuildTallFloorIndoorPlants(group, cfg, b, mats, meta) {
  const mode = cfg.floorPlantStyle || 'fiddle_leaf_fig_ceramic_planter';
  const w = clamp(cfg.width || 0.78, 0.42, 1.45);
  const h = clamp(cfg.height || 1.68, 0.85, 2.45);
  const d = clamp(cfg.depth || 0.74, 0.42, 1.25);
  meta.interaction = { interactable: true, actionType: 'water_indoor_plant' };

  if (mode === 'fiddle_leaf_fig_ceramic_planter') {
    b.addSupportLegs(0, 0, 0.24, 0.34, 0.34, 0.028, 'wood', 0);
    idpAddPot(b, 0, 0.14, 0, 0.22, 0.18, 0.36, 'whiteTrim', 'whiteTrim');
    b.addPipeSegment(0, 0.48, 0, -0.06, h * 0.72, 0.03, 0.024, 7, 'wood', 'body');
    b.addPipeSegment(-0.02, 0.72, 0, 0.14, h * 0.78, -0.05, 0.018, 7, 'wood', 'body');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const lx = Math.cos(a) * (w * 0.28);
      const lz = Math.sin(a) * (d * 0.28);
      const ly = h * 0.7 + (i % 3) * (h * 0.12);
      b.addBox(lx, ly, lz, 0.22, 0.022, 0.32, {
        materialRole: i % 2 === 0 ? 'foliage' : 'signalGreen',
        layer: 'detail',
        rotYDeg: (a * 180) / Math.PI,
        rotXDeg: -22
      });
    }
    return;
  }

  if (mode === 'monstera_deliciosa_woven_basket') {
    idpAddPot(b, 0, 0, 0, 0.23, 0.18, 0.36, 'secondary', 'wood');
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.2;
      const spread = 0.18 + (i % 2) * 0.14;
      const ly = 0.56 + (i % 3) * 0.18;
      const lx = Math.cos(a) * spread;
      const lz = Math.sin(a) * spread;
      b.addPipeSegment(0, 0.34, 0, lx, ly, lz, 0.012, 6, 'signalGreen', 'detail');
      b.addBox(lx * 1.15, ly + 0.02, lz * 1.15, 0.26, 0.018, 0.28, {
        materialRole: 'foliage',
        layer: 'detail',
        rotYDeg: (a * 180) / Math.PI,
        rotXDeg: 28
      });
    }
    return;
  }

  if (mode === 'tall_snake_plant_fluted_pot') {
    idpAddPot(b, 0, 0, 0, 0.21, 0.16, 0.42, 'stone', 'stone');
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const r = 0.04 + (i % 3) * 0.036;
      const bh = h * (0.48 + (i % 3) * 0.12);
      b.addTrapezoidBox(Math.cos(a) * r, 0.4 + bh * 0.5, Math.sin(a) * r, 0.068, 0.014, 0.018, 0.008, bh, {
        materialRole: i % 2 === 0 ? 'foliage' : 'signalGreen',
        layer: 'detail',
        rotYDeg: (a * 180) / Math.PI,
        rotZDeg: ((i % 2) * 2 - 1) * 7
      });
    }
    return;
  }

  if (mode === 'indoor_bird_of_paradise_planter') {
    idpAddPot(b, 0, 0, 0, 0.24, 0.2, 0.42, 'darkMetal', 'chrome');
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const tipX = Math.cos(a) * (w * 0.34);
      const tipZ = Math.sin(a) * (d * 0.34);
      const tipY = h * (0.68 + (i % 3) * 0.12);
      b.addPipeSegment(0, 0.4, 0, tipX, tipY, tipZ, 0.014, 6, 'foliage', 'detail');
      b.addBox(tipX, tipY + 0.04, tipZ, 0.16, 0.018, 0.46, {
        materialRole: 'foliage',
        layer: 'detail',
        rotYDeg: (a * 180) / Math.PI,
        rotXDeg: 38
      });
    }
    b.addCone(0.06, h * 0.78, 0.08, 0.045, 0.14, 6, 'safetyRed', 'detail', 'x');
    b.addCone(0.08, h * 0.81, 0.08, 0.028, 0.1, 6, 'warningYellow', 'detail');
    return;
  }

  if (mode === 'potted_olive_tree_terracotta') {
    idpAddPot(b, 0, 0, 0, 0.24, 0.17, 0.42, 'brick', 'brick');
    b.addPipeSegment(0, 0.4, 0, -0.05, h * 0.54, 0.02, 0.028, 7, 'wood', 'body');
    b.addPipeSegment(-0.05, h * 0.54, 0.02, 0.12, h * 0.76, -0.06, 0.018, 7, 'wood', 'body');
    b.addPipeSegment(-0.05, h * 0.54, 0.02, -0.18, h * 0.78, 0.08, 0.018, 7, 'wood', 'body');
    idpAddLeafCluster(b, 0.14, h * 0.82, -0.06, 0.22, 0.22, 'foliage');
    idpAddLeafCluster(b, -0.2, h * 0.84, 0.08, 0.2, 0.2, 'foliage');
    idpAddLeafCluster(b, 0, h * 0.92, 0.02, 0.24, 0.22, 'foliage');
    return;
  }

  if (mode === 'majesty_palm_brass_planter') {
    idpAddPot(b, 0, 0, 0, 0.22, 0.21, 0.4, 'brass', 'brass');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const lx = Math.cos(a) * (w * 0.38);
      const lz = Math.sin(a) * (d * 0.38);
      const ly = h * (0.72 + (i % 2) * 0.14);
      b.addPipeSegment(0, 0.4, 0, lx, ly, lz, 0.012, 6, 'foliage', 'detail');
      b.addSlattedArray(lx * 0.88, ly, lz * 0.88, 0.34, 6, 0.14, 0.014, 0.032, 'z', 'signalGreen', 'detail', 0);
    }
    return;
  }

  if (mode === 'rubber_tree_concrete_cylinder') {
    idpAddPot(b, 0, 0, 0, 0.21, 0.21, 0.44, 'concrete', 'stone');
    b.addCylinder(0, h * 0.54, 0, 0.024, 0.032, h * 0.72, 8, 'y', 'wood', 'body');
    for (let i = 0; i < 9; i++) {
      const a = i * 1.1;
      const ly = 0.58 + i * ((h - 0.68) / 8);
      b.addBox(Math.cos(a) * 0.14, ly, Math.sin(a) * 0.14, 0.18, 0.02, 0.24, {
        materialRole: i % 3 === 0 ? 'primary' : 'foliage',
        layer: 'detail',
        rotYDeg: (a * 180) / Math.PI,
        rotXDeg: 22
      });
    }
    return;
  }

  // indoor_bamboo_grove_trough
  b.addBox(0, 0.16, 0, w, 0.32, d * 0.56, { materialRole: 'wood', layer: 'body' });
  b.addBox(0, 0.3, 0, w * 0.92, 0.04, d * 0.48, { materialRole: 'stone', layer: 'detail' });
  const culms = 6;
  for (let i = 0; i < culms; i++) {
    const bx = -w * 0.36 + (i / (culms - 1)) * (w * 0.72);
    const bz = (i % 2 === 0 ? -1 : 1) * 0.08;
    const ch = h * (0.68 + (i % 3) * 0.12);
    b.addCylinder(bx, 0.3 + ch * 0.5, bz, 0.02, 0.024, ch, 8, 'y', 'signalGreen', 'body');
    idpAddLeafCluster(b, bx, 0.3 + ch, bz, 0.14, 0.14, 'foliage');
  }
}

function idpBuildTabletopShelfIndoorPlants(group, cfg, b, mats, meta) {
  const mode = cfg.tablePlantStyle || 'terracotta_succulent_trio_tray';
  const w = clamp(cfg.width || 0.46, 0.22, 0.95);
  const h = clamp(cfg.height || 0.34, 0.14, 0.65);
  meta.interaction = { interactable: true, actionType: 'tend_tabletop_plant' };

  if (mode === 'terracotta_succulent_trio_tray') {
    b.addBox(0, 0.015, 0, w, 0.03, 0.2, { materialRole: 'wood', layer: 'body' });
    for (let i = -1; i <= 1; i++) {
      const px = i * (w * 0.3);
      idpAddPot(b, px, 0.03, 0, 0.062, 0.048, 0.09, 'brick', 'brick');
      idpAddLeafCluster(b, px, 0.145, 0, 0.065, 0.065, i === 0 ? 'signalGreen' : 'foliage');
    }
    return;
  }

  if (mode === 'white_phalaenopsis_orchid_pot') {
    idpAddPot(b, 0, 0, 0, 0.11, 0.08, 0.14, 'whiteTrim', 'whiteTrim');
    for (const side of [-1, 1]) {
      b.addPipeSegment(side * 0.03, 0.13, 0, side * 0.08, h * 0.92, 0.04, 0.006, 5, 'wood', 'detail');
      b.addCylinder(side * 0.08, h * 0.88, 0.05, 0.045, 0.045, 0.02, 8, 'z', 'whiteTrim', 'detail');
      b.addCylinder(side * 0.08, h * 0.88, 0.062, 0.016, 0.016, 0.015, 6, 'z', 'safetyRed', 'detail');
    }
    return;
  }

  if (mode === 'sculpted_jade_bonsai_tree') {
    b.addBox(0, 0.035, 0, w * 0.72, 0.07, 0.22, { materialRole: 'accent', layer: 'body' });
    b.addPipeSegment(-0.04, 0.065, 0, 0.06, 0.2, 0.02, 0.024, 7, 'wood', 'body');
    b.addPipeSegment(0.06, 0.2, 0.02, -0.08, 0.3, -0.02, 0.018, 7, 'wood', 'body');
    idpAddLeafCluster(b, -0.09, 0.32, -0.02, 0.12, 0.07, 'foliage');
    idpAddLeafCluster(b, 0.1, 0.24, 0.02, 0.095, 0.06, 'signalGreen');
    return;
  }

  if (mode === 'potted_peace_lily_ceramic_bowl') {
    idpAddPot(b, 0, 0, 0, 0.14, 0.1, 0.15, 'whiteTrim', 'whiteTrim');
    idpAddLeafCluster(b, 0, 0.22, 0, 0.16, 0.14, 'foliage');
    for (const [fx, fz] of [[-0.05, 0.04], [0.06, -0.03], [0.0, 0.06]]) {
      b.addCylinder(fx, 0.28, fz, 0.014, 0.028, 0.095, 8, 'y', 'whiteTrim', 'detail');
      b.addCylinder(fx, 0.29, fz, 0.008, 0.008, 0.055, 6, 'y', 'warningYellow', 'detail');
    }
    return;
  }

  if (mode === 'kitchen_herb_garden_box') {
    b.addBox(0, 0.06, 0, w * 0.92, 0.12, 0.2, { materialRole: 'wood', layer: 'body' });
    for (let i = -1; i <= 1; i++) {
      const hx = i * (w * 0.28);
      b.addCylinder(hx, 0.09, 0, 0.058, 0.048, 0.1, 10, 'y', 'copper', 'detail');
      idpAddLeafCluster(b, hx, 0.19, 0, 0.078, 0.1, i === 0 ? 'signalGreen' : 'foliage');
    }
    return;
  }

  if (mode === 'glass_propagation_plant_station') {
    b.addBox(0, 0.015, 0, w, 0.03, 0.12, { materialRole: 'wood', layer: 'body' });
    b.addCylinder(-w * 0.44, 0.12, 0, 0.012, 0.012, 0.21, 8, 'y', 'wood', 'body');
    b.addCylinder(w * 0.44, 0.12, 0, 0.012, 0.012, 0.21, 8, 'y', 'wood', 'body');
    b.addBox(0, 0.2, 0, w * 0.94, 0.024, 0.065, { materialRole: 'wood', layer: 'body' });
    for (let i = 0; i < 4; i++) {
      const tx = -w * 0.27 + i * (w * 0.18);
      b.addCylinder(tx, 0.15, 0, 0.022, 0.022, 0.16, 10, 'y', 'glass', 'detail');
      b.addCylinder(tx, 0.25, 0, 0.032, 0.018, 0.065, 8, 'y', 'foliage', 'detail');
    }
    return;
  }

  if (mode === 'boston_fern_pedestal_urn') {
    b.addCylinder(0, 0.04, 0, 0.11, 0.13, 0.08, 12, 'y', 'stone', 'body');
    b.addCylinder(0, 0.16, 0, 0.16, 0.09, 0.18, 12, 'y', 'stone', 'body');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      b.addBox(Math.cos(a) * 0.16, 0.26, Math.sin(a) * 0.16, 0.12, 0.02, 0.24, {
        materialRole: 'foliage',
        layer: 'detail',
        rotYDeg: (a * 180) / Math.PI,
        rotXDeg: 32
      });
    }
    return;
  }

  // mini_cactus_geometric_planters
  for (let i = -1; i <= 1; i++) {
    const cx = i * (w * 0.3);
    b.addCylinder(cx, 0.045, 0, 0.065, 0.055, 0.09, 6, 'y', i === 0 ? 'whiteTrim' : 'stone', 'body');
    b.addCylinder(cx, 0.14 + Math.abs(i) * 0.02, 0, 0.036, 0.042, 0.12, 8, 'y', 'signalGreen', 'detail');
    b.addCylinder(cx, 0.21 + Math.abs(i) * 0.02, 0, 0.022, 0.01, 0.025, 6, 'y', 'safetyRed', 'detail');
  }
}

function idpBuildHangingAndWallIndoorPlants(group, cfg, b, mats, meta) {
  const mode = cfg.hangWallPlantStyle || 'macrame_hanging_pothos_planter';
  const w = clamp(cfg.width || 0.72, 0.34, 1.85);
  const h = clamp(cfg.height || 0.92, 0.4, 2.05);
  const lit = cfg.lampLit !== false;
  meta.interaction = { interactable: true, actionType: 'tend_vertical_garden' };

  if (mode === 'macrame_hanging_pothos_planter' || mode === 'brass_ring_hanging_string_of_pearls' || mode === 'hanging_fern_basket_chain') {
    const potY = -0.52;
    b.addPrismRing(0, -0.02, 0, 0.024, 0.014, 0.016, 8, 'z', 'brass', 'detail');
    b.addPipeSegment(0, -0.03, 0, 0, -0.18, 0, 0.008, 6, 'brass', 'detail');
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      b.addPipeSegment(0, -0.18, 0, Math.cos(a) * 0.15, potY + 0.08, Math.sin(a) * 0.15, 0.006, 5, mode === 'hanging_fern_basket_chain' ? 'darkMetal' : 'whiteTrim', 'detail');
    }
    if (mode === 'brass_ring_hanging_string_of_pearls') {
      b.addPrismRing(0, potY + 0.16, 0, 0.24, 0.22, 0.016, 16, 'z', 'brass', 'body');
    }
    idpAddPot(b, 0, potY - 0.08, 0, 0.16, 0.12, 0.16, mode === 'hanging_fern_basket_chain' ? 'wood' : 'whiteTrim');
    idpAddLeafCluster(b, 0, potY + 0.12, 0, 0.2, 0.14, 'foliage');
    for (let v = 0; v < 5; v++) {
      const a = (v / 5) * Math.PI * 2;
      b.addCylinder(Math.cos(a) * 0.15, potY - 0.1, Math.sin(a) * 0.15, 0.018, 0.008, 0.28, 7, 'y', 'signalGreen', 'detail');
    }
    meta.snapAnchors.push({ id: 'ceiling_hook', socketType: 'ceiling_hanger', position: [0, 0, 0], normal: [0, 1, 0] });
    return;
  }

  if (mode === 'living_moss_vertical_plant_wall' || mode === 'wall_mounted_ceramic_pocket_planters' || mode === 'wood_slat_trellis_ivy_wall') {
    b.addBox(0, 0, 0.02, w, h, 0.04, { materialRole: 'wood', layer: 'body' });
    if (mode === 'living_moss_vertical_plant_wall') {
      b.addBox(0, 0, 0.046, w * 0.9, h * 0.9, 0.025, { materialRole: 'foliage', layer: 'body' });
      for (let i = 0; i < 6; i++) {
        const mx = ((i % 3) - 1) * (w * 0.26);
        const my = (i < 3 ? 0.22 : -0.22) * h;
        b.addCylinder(mx, my, 0.075, 0.11, 0.14, 0.06, 9, 'z', i % 2 === 0 ? 'signalGreen' : 'foliage', 'detail');
      }
    } else if (mode === 'wall_mounted_ceramic_pocket_planters') {
      for (const [px, py] of [[-w * 0.28, h * 0.16], [w * 0.28, h * 0.1], [0, -h * 0.18]]) {
        b.addCylinder(px, py, 0.095, 0.095, 0.055, 0.16, 10, 'y', 'whiteTrim', 'body');
        idpAddLeafCluster(b, px, py + 0.12, 0.095, 0.1, 0.1, 'foliage');
      }
    } else {
      b.addSlattedArray(0, 0, 0.048, w * 0.84, 5, 0.025, h * 0.88, 0.018, 'x', 'wood', 'detail', 0);
      b.addPipeSegment(-w * 0.3, -h * 0.35, 0.065, w * 0.28, h * 0.34, 0.065, 0.014, 6, 'foliage', 'detail');
      idpAddLeafCluster(b, -w * 0.16, 0.1, 0.08, 0.14, 0.12, 'signalGreen');
      idpAddLeafCluster(b, w * 0.18, -0.08, 0.08, 0.14, 0.12, 'foliage');
    }
    meta.snapAnchors.push({ id: 'wall_back_mount', socketType: 'wall_mount_surface', position: [0, 0, 0], normal: [0, 0, -1] });
    return;
  }

  if (mode === 'indoor_moss_pole_climbing_plant') {
    idpAddPot(b, 0, 0, 0, 0.21, 0.17, 0.36, 'brick', 'brick');
    b.addCylinder(0, h * 0.56, 0, 0.045, 0.05, h * 0.82, 10, 'y', 'secondary', 'body');
    for (let i = 0; i < 6; i++) {
      const a = i * 1.1;
      const ly = 0.45 + i * ((h - 0.58) / 5);
      b.addBox(Math.cos(a) * 0.16, ly, Math.sin(a) * 0.16, 0.2, 0.02, 0.26, { materialRole: 'foliage', layer: 'detail', rotYDeg: (a * 180) / Math.PI, rotXDeg: 24 });
    }
    return;
  }

  // botanical_greenhouse_plant_shelf
  b.addSupportLegs(0, 0, h, w * 0.92, 0.38, 0.032, 'darkMetal', 0);
  const gap = (h - 0.24) / 3;
  for (let s = 0; s < 3; s++) {
    const sy = 0.16 + s * gap;
    b.addBox(0, sy, 0, w * 0.94, 0.024, 0.4, { materialRole: 'glass', layer: 'detail' });
    b.addBox(0, sy + gap - 0.035, 0, w * 0.78, 0.018, 0.04, { materialRole: lit ? 'lampGlow' : 'darkMetal', layer: 'detail' });
    idpAddPot(b, -w * 0.26, sy + 0.012, 0, 0.085, 0.065, 0.12, 'brick');
    idpAddLeafCluster(b, -w * 0.26, sy + 0.18, 0, 0.11, 0.1, 'foliage');
    idpAddPot(b, w * 0.24, sy + 0.012, 0, 0.085, 0.065, 0.12, 'whiteTrim');
    idpAddLeafCluster(b, w * 0.24, sy + 0.18, 0, 0.1, 0.1, 'signalGreen');
  }
  b.addBox(0, h, 0, w * 0.96, 0.036, 0.42, { materialRole: 'darkMetal', layer: 'body' });
}

export function registerInteriorDesignPlantsFamilies() {
  registerObjectFamily({
    id: 'tall_floor_indoor_plants',
    categoryId: '29_residential_household',
    categories: ['29_residential_household', 'office_public_interiors', '27_sims_everyday_misc'],
    subcategory: 'Indoor Plants & Botanicals',
    subcategories: ['Indoor Plants & Botanicals', 'Home Lighting, Decor & Clutter'],
    label: 'Tall Floor Plants & Interior Trees',
    description: 'Fiddle leaf figs, Monstera in woven baskets, fluted snake plants, Bird of Paradise, olive trees, brass majesty palms, concrete rubber trees, and bamboo room troughs.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing'],
    locationContext: 'interior',
    architecturalStyle: 'modern',
    sizeClass: 'medium',
    functionalRole: 'decorative',
    environmentTags: ['residential_interior', 'living_room', 'office', 'lobby', 'atrium', 'indoor_garden'],
    tags: ['plant', 'floor_plant', 'fiddle_leaf', 'monstera', 'olive_tree', 'palm', 'bamboo'],
    materialSlots: ['primary', 'secondary', 'wood', 'stone', 'concrete', 'brick', 'brass', 'chrome', 'darkMetal', 'whiteTrim', 'foliage', 'signalGreen', 'safetyRed', 'warningYellow'],
    schema: [
      { group: 'Floor Plant Species', tab: 'structure' },
      {
        key: 'floorPlantStyle',
        label: 'Plant Species',
        type: 'select',
        tab: 'structure',
        default: 'fiddle_leaf_fig_ceramic_planter',
        options: [
          ['fiddle_leaf_fig_ceramic_planter', 'Fiddle Leaf Fig In Ceramic Planter'],
          ['monstera_deliciosa_woven_basket', 'Monstera Deliciosa In Woven Basket'],
          ['tall_snake_plant_fluted_pot', 'Tall Snake Plant In Fluted Stone Pot'],
          ['indoor_bird_of_paradise_planter', 'Indoor Bird Of Paradise Blossom'],
          ['potted_olive_tree_terracotta', 'Potted Olive Tree In Terracotta'],
          ['majesty_palm_brass_planter', 'Majesty Palm In Brushed Brass Pot'],
          ['rubber_tree_concrete_cylinder', 'Rubber Tree In Concrete Cylinder'],
          ['indoor_bamboo_grove_trough', 'Indoor Zen Bamboo Grove Trough']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.42, max: 1.45, step: 0.04, unit: 'm', default: 0.78 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 0.85, max: 2.45, step: 0.05, unit: 'm', default: 1.68 },
      { key: 'depth', label: 'Depth', type: 'range', tab: 'structure', min: 0.42, max: 1.25, step: 0.04, unit: 'm', default: 0.74 }
    ],
    presets: [
      { id: 'fiddle_leaf_fig_ceramic_planter', label: 'Fiddle Leaf Fig In Ceramic Planter', locationContext: 'interior', paletteFamily: 'clean_medical_office', woodColor: '#7a4f2b', foliageColor: '#2d6e3e', params: { floorPlantStyle: 'fiddle_leaf_fig_ceramic_planter', width: 0.82, height: 1.78, depth: 0.82 } },
      { id: 'monstera_deliciosa_woven_basket', label: 'Monstera Deliciosa In Woven Basket', locationContext: 'interior', paletteFamily: 'modern_corporate', secondaryColor: '#b89462', foliageColor: '#29693b', params: { floorPlantStyle: 'monstera_deliciosa_woven_basket', width: 0.88, height: 1.24, depth: 0.86 } },
      { id: 'tall_snake_plant_fluted_pot', label: 'Tall Snake Plant In Fluted Stone Pot', locationContext: 'interior', paletteFamily: 'clean_medical_office', stoneColor: '#d9dde2', foliageColor: '#357845', params: { floorPlantStyle: 'tall_snake_plant_fluted_pot', width: 0.48, height: 1.18, depth: 0.48 } },
      { id: 'indoor_bird_of_paradise_planter', label: 'Indoor Bird Of Paradise Blossom', locationContext: 'interior', paletteFamily: 'modern_corporate', foliageColor: '#2a6b3e', params: { floorPlantStyle: 'indoor_bird_of_paradise_planter', width: 0.96, height: 1.88, depth: 0.92 } },
      { id: 'potted_olive_tree_terracotta', label: 'Potted Olive Tree In Terracotta', locationContext: 'interior', paletteFamily: 'modern_corporate', brickColor: '#b85c3a', foliageColor: '#668761', params: { floorPlantStyle: 'potted_olive_tree_terracotta', width: 0.86, height: 1.82, depth: 0.82 } },
      { id: 'majesty_palm_brass_planter', label: 'Majesty Palm In Brushed Brass Pot', locationContext: 'interior', paletteFamily: 'modern_corporate', foliageColor: '#2d7a42', params: { floorPlantStyle: 'majesty_palm_brass_planter', width: 1.05, height: 1.92, depth: 1.02 } },
      { id: 'rubber_tree_concrete_cylinder', label: 'Rubber Tree In Concrete Cylinder', locationContext: 'interior', paletteFamily: 'clean_medical_office', primaryColor: '#4f222a', foliageColor: '#214d31', params: { floorPlantStyle: 'rubber_tree_concrete_cylinder', width: 0.68, height: 1.56, depth: 0.68 } },
      { id: 'indoor_bamboo_grove_trough', label: 'Indoor Zen Bamboo Grove Trough', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#7a4f2b', foliageColor: '#3b8248', params: { floorPlantStyle: 'indoor_bamboo_grove_trough', width: 1.18, height: 1.96, depth: 0.46 } }
    ],
    buildGeometry: idpBuildTallFloorIndoorPlants
  });

  registerObjectFamily({
    id: 'tabletop_shelf_indoor_plants',
    categoryId: '29_residential_household',
    categories: ['29_residential_household', 'office_public_interiors'],
    subcategory: 'Indoor Plants & Botanicals',
    subcategories: ['Indoor Plants & Botanicals', 'Home Lighting, Decor & Clutter'],
    label: 'Tabletop Plants, Bonsai, Orchids & Propagations',
    description: 'Succulent trio trays, Phalaenopsis orchids, sculpted jade bonsai trees, peace lilies, kitchen herb planters, glass rooting propagation stands, Boston ferns, and mini geometric cacti.',
    attachmentProfile: 'surface_placed',
    supportedAttachments: ['surface_placed'],
    locationContext: 'interior',
    architecturalStyle: 'modern',
    sizeClass: 'small',
    functionalRole: 'decorative',
    environmentTags: ['residential_interior', 'living_room', 'kitchen', 'office', 'dining_room', 'indoor_garden'],
    tags: ['plant', 'bonsai', 'orchid', 'succulent', 'herb', 'cactus', 'propagation', 'tabletop'],
    materialSlots: ['accent', 'wood', 'stone', 'brick', 'copper', 'glass', 'whiteTrim', 'foliage', 'signalGreen', 'safetyRed', 'warningYellow'],
    schema: [
      { group: 'Tabletop Botanical', tab: 'structure' },
      {
        key: 'tablePlantStyle',
        label: 'Plant Style',
        type: 'select',
        tab: 'structure',
        default: 'terracotta_succulent_trio_tray',
        options: [
          ['terracotta_succulent_trio_tray', 'Terracotta Succulent Trio Tray'],
          ['white_phalaenopsis_orchid_pot', 'White Phalaenopsis Orchid Bowl'],
          ['sculpted_jade_bonsai_tree', 'Sculpted Jade Bonsai Tree'],
          ['potted_peace_lily_ceramic_bowl', 'Potted Peace Lily Ceramic Bowl'],
          ['kitchen_herb_garden_box', 'Kitchen Copper Herb Garden Box'],
          ['glass_propagation_plant_station', 'Glass Rooting Propagation Stand'],
          ['boston_fern_pedestal_urn', 'Boston Fern Classic Urn Planter'],
          ['mini_cactus_geometric_planters', 'Mini Geometric Cactus Set']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.22, max: 0.95, step: 0.04, unit: 'm', default: 0.46 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 0.14, max: 0.65, step: 0.04, unit: 'm', default: 0.34 }
    ],
    presets: [
      { id: 'terracotta_succulent_trio_tray', label: 'Terracotta Succulent Trio Tray', locationContext: 'interior', paletteFamily: 'modern_corporate', brickColor: '#b85d3a', woodColor: '#8c5c32', params: { tablePlantStyle: 'terracotta_succulent_trio_tray', width: 0.44, height: 0.2 } },
      { id: 'white_phalaenopsis_orchid_pot', label: 'White Phalaenopsis Orchid Bowl', locationContext: 'interior', paletteFamily: 'clean_medical_office', params: { tablePlantStyle: 'white_phalaenopsis_orchid_pot', width: 0.32, height: 0.52 } },
      { id: 'sculpted_jade_bonsai_tree', label: 'Sculpted Jade Bonsai Tree', locationContext: 'interior', paletteFamily: 'modern_corporate', accentColor: '#24667a', woodColor: '#5c381c', params: { tablePlantStyle: 'sculpted_jade_bonsai_tree', width: 0.38, height: 0.38 } },
      { id: 'potted_peace_lily_ceramic_bowl', label: 'Potted Peace Lily Ceramic Bowl', locationContext: 'interior', paletteFamily: 'clean_medical_office', foliageColor: '#266136', params: { tablePlantStyle: 'potted_peace_lily_ceramic_bowl', width: 0.34, height: 0.38 } },
      { id: 'kitchen_herb_garden_box', label: 'Kitchen Copper Herb Garden Box', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#8c5c32', foliageColor: '#367d42', params: { tablePlantStyle: 'kitchen_herb_garden_box', width: 0.48, height: 0.28 } },
      { id: 'glass_propagation_plant_station', label: 'Glass Rooting Propagation Stand', locationContext: 'interior', paletteFamily: 'clean_medical_office', glassColor: '#ccf0ff', woodColor: '#8c5c32', params: { tablePlantStyle: 'glass_propagation_plant_station', width: 0.46, height: 0.28 } },
      { id: 'boston_fern_pedestal_urn', label: 'Boston Fern Classic Urn Planter', locationContext: 'interior', paletteFamily: 'clean_medical_office', stoneColor: '#dfe3e8', foliageColor: '#368045', params: { tablePlantStyle: 'boston_fern_pedestal_urn', width: 0.44, height: 0.36 } },
      { id: 'mini_cactus_geometric_planters', label: 'Mini Geometric Cactus Set', locationContext: 'interior', paletteFamily: 'clean_medical_office', stoneColor: '#c9cfd6', params: { tablePlantStyle: 'mini_cactus_geometric_planters', width: 0.42, height: 0.24 } }
    ],
    buildGeometry: idpBuildTabletopShelfIndoorPlants
  });

  registerObjectFamily({
    id: 'hanging_and_wall_indoor_plants',
    categoryId: '29_residential_household',
    categories: ['29_residential_household', 'office_public_interiors', '27_sims_everyday_misc'],
    subcategory: 'Indoor Plants & Botanicals',
    subcategories: ['Indoor Plants & Botanicals', 'Wall Trophies, Plaques & Art', 'Home Lighting, Decor & Clutter'],
    label: 'Hanging Planters, Moss Walls & Plant Shelves',
    description: 'Macrame hanging pothos, brass-ring pearl planters, hanging fern baskets, living vertical moss walls, wall ceramic pockets, trellis ivy panels, moss pole climbers, and lighted glass plant shelves.',
    attachmentProfile: 'hanging',
    supportedAttachments: ['hanging', 'wall_mounted', 'ground_standing'],
    locationContext: 'interior',
    architecturalStyle: 'modern',
    sizeClass: 'medium',
    functionalRole: 'decorative',
    environmentTags: ['residential_interior', 'living_room', 'office', 'atrium', 'indoor_garden'],
    tags: ['plant', 'hanging_plant', 'macrame', 'moss_wall', 'plant_shelf', 'trellis', 'pothos'],
    materialSlots: ['secondary', 'wood', 'brick', 'brass', 'glass', 'darkMetal', 'whiteTrim', 'foliage', 'signalGreen', 'lampGlow'],
    schema: [
      { group: 'Vertical / Hanging Plant', tab: 'structure' },
      {
        key: 'hangWallPlantStyle',
        label: 'Display Type',
        type: 'select',
        tab: 'structure',
        default: 'macrame_hanging_pothos_planter',
        options: [
          ['macrame_hanging_pothos_planter', 'Macrame Hanging Pothos Planter'],
          ['brass_ring_hanging_string_of_pearls', 'Brass Ring String Of Pearls'],
          ['hanging_fern_basket_chain', 'Hanging Chain Fern Basket'],
          ['living_moss_vertical_plant_wall', 'Living Vertical Moss Wall Frame'],
          ['wall_mounted_ceramic_pocket_planters', 'Wall Ceramic Pocket Planters'],
          ['wood_slat_trellis_ivy_wall', 'Cedar Wall Trellis Climbing Ivy'],
          ['indoor_moss_pole_climbing_plant', 'Standing Moss Pole Philodendron'],
          ['botanical_greenhouse_plant_shelf', 'Lighted Glass Greenhouse Shelf']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.34, max: 1.85, step: 0.04, unit: 'm', default: 0.72 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 0.4, max: 2.05, step: 0.04, unit: 'm', default: 0.92 },
      { key: 'lampLit', label: 'Grow Lights On', type: 'toggle', tab: 'details', default: true }
    ],
    presets: [
      { id: 'macrame_hanging_pothos_planter', label: 'Macrame Hanging Pothos Planter', attachmentProfile: 'hanging', locationContext: 'interior', paletteFamily: 'clean_medical_office', foliageColor: '#2d7540', params: { hangWallPlantStyle: 'macrame_hanging_pothos_planter', width: 0.38, height: 0.78 } },
      { id: 'brass_ring_hanging_string_of_pearls', label: 'Brass Ring String Of Pearls', attachmentProfile: 'hanging', locationContext: 'interior', paletteFamily: 'modern_corporate', foliageColor: '#3e8c4c', params: { hangWallPlantStyle: 'brass_ring_hanging_string_of_pearls', width: 0.48, height: 0.78 } },
      { id: 'hanging_fern_basket_chain', label: 'Hanging Chain Fern Basket', attachmentProfile: 'hanging', locationContext: 'both', paletteFamily: 'modern_corporate', woodColor: '#754b29', params: { hangWallPlantStyle: 'hanging_fern_basket_chain', width: 0.44, height: 0.78 } },
      { id: 'living_moss_vertical_plant_wall', label: 'Living Vertical Moss Wall Frame', attachmentProfile: 'wall_mounted', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#6b4423', foliageColor: '#2d6e38', params: { hangWallPlantStyle: 'living_moss_vertical_plant_wall', width: 1.24, height: 0.88 } },
      { id: 'wall_mounted_ceramic_pocket_planters', label: 'Wall Ceramic Pocket Planters', attachmentProfile: 'wall_mounted', locationContext: 'interior', paletteFamily: 'clean_medical_office', woodColor: '#7a4f2b', params: { hangWallPlantStyle: 'wall_mounted_ceramic_pocket_planters', width: 0.78, height: 0.68 } },
      { id: 'wood_slat_trellis_ivy_wall', label: 'Cedar Wall Trellis Climbing Ivy', attachmentProfile: 'wall_mounted', locationContext: 'both', paletteFamily: 'modern_corporate', woodColor: '#8c5c32', params: { hangWallPlantStyle: 'wood_slat_trellis_ivy_wall', width: 0.88, height: 1.15 } },
      { id: 'indoor_moss_pole_climbing_plant', label: 'Standing Moss Pole Philodendron', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', brickColor: '#b55938', secondaryColor: '#9e7c52', params: { hangWallPlantStyle: 'indoor_moss_pole_climbing_plant', width: 0.56, height: 1.48 } },
      { id: 'botanical_greenhouse_plant_shelf', label: 'Lighted Glass Greenhouse Shelf', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'clean_medical_office', glassColor: '#ccf0ff', params: { hangWallPlantStyle: 'botanical_greenhouse_plant_shelf', width: 0.96, height: 1.72, lampLit: true } }
    ],
    buildGeometry: idpBuildHangingAndWallIndoorPlants
  });
}

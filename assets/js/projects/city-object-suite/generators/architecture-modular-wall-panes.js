import { clamp } from '../utils.js';
import { registerObjectFamily } from '../core/registry.js';

function mwpPushStandardWallAnchors(meta, w, h, d, extra = []) {
  meta.snapAnchors.push(
    { id: 'wall_edge_left', socketType: 'wall_edge', position: [-w * 0.5, h * 0.5, 0], normal: [-1, 0, 0] },
    { id: 'wall_edge_right', socketType: 'wall_edge', position: [w * 0.5, h * 0.5, 0], normal: [1, 0, 0] },
    { id: 'wall_edge_left_base', socketType: 'wall_base_corner', position: [-w * 0.5, 0, 0], normal: [-1, 0, 0] },
    { id: 'wall_edge_right_base', socketType: 'wall_base_corner', position: [w * 0.5, 0, 0], normal: [1, 0, 0] },
    { id: 'wall_top_stack', socketType: 'wall_stack', position: [0, h, 0], normal: [0, 1, 0] },
    { id: 'wall_bottom_stack', socketType: 'wall_stack', position: [0, 0, 0], normal: [0, -1, 0] },
    { id: 'wall_face_front', socketType: 'wall_mount_surface', position: [0, h * 0.5, d * 0.5], normal: [0, 0, 1] },
    { id: 'wall_face_back', socketType: 'wall_mount_surface', position: [0, h * 0.5, -d * 0.5], normal: [0, 0, -1] },
    ...extra
  );
}

function mwpBuildModularSolidWalls(group, cfg, b, mats, meta) {
  const mode = cfg.wallPaneStyle || 'drywall_interior_standard';
  const w = clamp(cfg.width || 2.0, 0.5, 6.0);
  const h = clamp(cfg.height || 3.0, 0.9, 6.0);
  const d = clamp(cfg.depth || 0.18, 0.08, 0.6);
  const baseTrim = cfg.includeBaseTrim !== false;
  const crownTrim = cfg.includeCrownTrim !== false;
  meta.interaction = { interactable: false, actionType: 'modular_wall_segment' };

  if (mode === 'doorway_arch_wall_pane') {
    const doorW = clamp(w * 0.48, 0.88, Math.min(1.35, w - 0.36));
    const doorH = Math.min(2.24, h * 0.8);
    const pierW = Math.max(0.18, (w - doorW) * 0.5);
    const lintelH = Math.max(0.22, h - doorH);

    // Left pier, right pier, and lintel header leaving a genuine hollow walk-through doorway
    b.addBox(-w * 0.5 + pierW * 0.5, h * 0.5, 0, pierW, h, d, { materialRole: 'primary', layer: 'body' });
    b.addBox(w * 0.5 - pierW * 0.5, h * 0.5, 0, pierW, h, d, { materialRole: 'primary', layer: 'body' });
    b.addBox(0, doorH + lintelH * 0.5, 0, doorW, lintelH, d, { materialRole: 'primary', layer: 'body' });

    // Door casing jamb trim around opening
    b.addBox(-doorW * 0.5 + 0.025, doorH * 0.5, 0, 0.05, doorH, d + 0.03, { materialRole: 'wood', layer: 'detail' });
    b.addBox(doorW * 0.5 - 0.025, doorH * 0.5, 0, 0.05, doorH, d + 0.03, { materialRole: 'wood', layer: 'detail' });
    b.addBox(0, doorH + 0.025, 0, doorW + 0.08, 0.05, d + 0.03, { materialRole: 'wood', layer: 'detail' });

    if (baseTrim) {
      b.addBox(-w * 0.5 + pierW * 0.5, 0.06, 0, pierW, 0.12, d + 0.02, { materialRole: 'whiteTrim', layer: 'detail' });
      b.addBox(w * 0.5 - pierW * 0.5, 0.06, 0, pierW, 0.12, d + 0.02, { materialRole: 'whiteTrim', layer: 'detail' });
    }
    if (crownTrim) {
      b.addBox(0, h - 0.05, 0, w, 0.1, d + 0.028, { materialRole: 'whiteTrim', layer: 'detail' });
    }
    mwpPushStandardWallAnchors(meta, w, h, d, [
      { id: 'doorway_threshold', socketType: 'door_entry', position: [0, 0, 0], normal: [0, 0, 1] }
    ]);
    return;
  }

  if (mode === 'corner_pillar_l_wall_pane') {
    const legZ = clamp(w * 0.68, 0.7, 3.2);
    const pillarX = -w * 0.5 + d * 0.5;
    b.addBox(0, h * 0.5, 0, w, h, d, { materialRole: 'primary', layer: 'body' });
    b.addBox(pillarX, h * 0.5, legZ * 0.5, d, h, legZ, { materialRole: 'primary', layer: 'body' });
    b.addBox(pillarX, h * 0.5, 0, d + 0.024, h, d + 0.024, { materialRole: 'secondary', layer: 'detail' });
    if (baseTrim) {
      b.addBox(0, 0.06, 0, w + 0.01, 0.12, d + 0.02, { materialRole: 'whiteTrim', layer: 'detail' });
      b.addBox(pillarX, 0.06, legZ * 0.5, d + 0.02, 0.12, legZ, { materialRole: 'whiteTrim', layer: 'detail' });
    }
    if (crownTrim) {
      b.addBox(0, h - 0.05, 0, w + 0.015, 0.1, d + 0.028, { materialRole: 'whiteTrim', layer: 'detail' });
      b.addBox(pillarX, h - 0.05, legZ * 0.5, d + 0.028, 0.1, legZ, { materialRole: 'whiteTrim', layer: 'detail' });
    }
    meta.snapAnchors.push(
      { id: 'wall_edge_left', socketType: 'wall_edge', position: [pillarX, h * 0.5, legZ], normal: [0, 0, 1] },
      { id: 'wall_edge_right', socketType: 'wall_edge', position: [w * 0.5, h * 0.5, 0], normal: [1, 0, 0] },
      { id: 'wall_edge_left_base', socketType: 'wall_base_corner', position: [pillarX, 0, legZ], normal: [0, 0, 1] },
      { id: 'wall_edge_right_base', socketType: 'wall_base_corner', position: [w * 0.5, 0, 0], normal: [1, 0, 0] },
      { id: 'wall_top_stack', socketType: 'wall_stack', position: [0, h, 0], normal: [0, 1, 0] },
      { id: 'wall_bottom_stack', socketType: 'wall_stack', position: [0, 0, 0], normal: [0, -1, 0] },
      { id: 'wall_face_front', socketType: 'wall_mount_surface', position: [0, h * 0.5, d * 0.5], normal: [0, 0, 1] },
      { id: 'wall_face_back', socketType: 'wall_mount_surface', position: [0, h * 0.5, -d * 0.5], normal: [0, 0, -1] }
    );
    return;
  }

  const bodyRole = mode === 'exposed_brick_loft_wall'
    ? 'brick'
    : mode === 'corrugated_industrial_wall'
      ? 'frame'
      : mode === 'concrete_brutalist_wall'
        ? 'concrete'
        : 'primary';

  b.addBox(0, h * 0.5, 0, w, h, d, { materialRole: bodyRole, layer: 'body' });

  if (mode === 'exposed_brick_loft_wall') {
    b.addBox(0, h * 0.5, 0, w * 0.99, h * 0.98, d + 0.01, { materialRole: 'brick', layer: 'detail' });
    b.addBox(-w * 0.5 + 0.1, h * 0.5, 0, 0.2, h, d + 0.05, { materialRole: 'stone', layer: 'detail' });
    b.addBox(w * 0.5 - 0.1, h * 0.5, 0, 0.2, h, d + 0.05, { materialRole: 'stone', layer: 'detail' });
  } else if (mode === 'corrugated_industrial_wall') {
    const ribs = Math.max(4, Math.round(w * 3.5));
    b.addSlattedArray(0, h * 0.5, 0, w * 0.88, ribs, 0.045, h * 0.94, d + 0.025, 'x', 'darkMetal', 'detail', 0);
    b.addBox(0, h * 0.5, 0, w, 0.08, d + 0.04, { materialRole: 'warningYellow', layer: 'detail' });
  } else if (mode === 'wood_wainscot_hall_wall') {
    const wainH = Math.min(h * 0.82, 0.96);
    b.addBox(0, wainH * 0.5, 0, w, wainH, d + 0.022, { materialRole: 'wood', layer: 'detail' });
    b.addBox(0, wainH + 0.03, 0, w, 0.055, d + 0.04, { materialRole: 'wood', layer: 'detail' });
  } else if (mode === 'concrete_brutalist_wall') {
    b.addBox(0, 0.18, 0, w, 0.36, d + 0.04, { materialRole: 'stone', layer: 'detail' });
    const cols = Math.max(2, Math.round(w / 1.2) + 1);
    for (let i = 0; i < cols; i++) {
      const rx = -w * 0.45 + (i / (cols - 1)) * (w * 0.9);
      b.addBox(rx, h * 0.5, 0, 0.06, h * 0.92, d + 0.028, { materialRole: 'darkMetal', layer: 'detail' });
    }
  }

  if (baseTrim) {
    b.addBox(0, 0.065, 0, w, 0.13, d + 0.024, { materialRole: mode === 'concrete_brutalist_wall' ? 'stone' : 'whiteTrim', layer: 'detail' });
  }
  if (crownTrim) {
    b.addBox(0, h - 0.05, 0, w, 0.1, d + 0.03, { materialRole: mode === 'exposed_brick_loft_wall' ? 'stone' : 'whiteTrim', layer: 'detail' });
  }
  mwpPushStandardWallAnchors(meta, w, h, d);
}

function mwpBuildModularGlassWalls(group, cfg, b, mats, meta) {
  const mode = cfg.glassPaneStyle || 'full_height_curtain_glass_pane';
  const w = clamp(cfg.width || 2.4, 0.6, 6.0);
  const h = clamp(cfg.height || 3.0, 1.2, 6.0);
  const d = clamp(cfg.depth || 0.18, 0.08, 0.5);
  const cols = clamp(Math.round(cfg.mullionCols || 2), 1, 5);
  const sillH = clamp(cfg.sillHeight || 0.85, 0.2, 1.4);
  meta.interaction = { interactable: false, actionType: 'modular_glass_wall' };

  const isPassThrough = mode === 'service_pass_through_window_wall';
  const isPicture = mode === 'framed_picture_window_wall';
  const isFactory = mode === 'industrial_factory_mullion_pane';
  const isStorefront = mode === 'storefront_display_glass_wall';
  const isSliding = mode === 'sliding_glass_patio_wall_pane';

  const frameRole = isFactory ? 'darkMetal' : isPicture ? 'wood' : 'chrome';
  const wallFillRole = isPicture ? 'primary' : isFactory ? 'brick' : isPassThrough ? 'secondary' : 'frame';

  const hasLowerWall = isPicture || isFactory || isStorefront || isPassThrough;
  const bottomGlassY = hasLowerWall ? Math.min(sillH, h * 0.45) : 0.08;
  const topGlassY = h - 0.12;
  const openH = Math.max(0.45, topGlassY - bottomGlassY);

  // Outer perimeter piers & top header beam
  const sidePierW = isPicture || isFactory ? Math.max(0.16, w * 0.11) : 0.08;
  const innerW = Math.max(0.3, w - sidePierW * 2);

  b.addBox(-w * 0.5 + sidePierW * 0.5, h * 0.5, 0, sidePierW, h, d, { materialRole: hasLowerWall ? wallFillRole : frameRole, layer: 'body' });
  b.addBox(w * 0.5 - sidePierW * 0.5, h * 0.5, 0, sidePierW, h, d, { materialRole: hasLowerWall ? wallFillRole : frameRole, layer: 'body' });
  b.addBox(0, h - 0.06, 0, w, 0.12, d, { materialRole: frameRole, layer: 'body' });

  if (hasLowerWall) {
    b.addBox(0, bottomGlassY * 0.5, 0, innerW, bottomGlassY, d, { materialRole: wallFillRole, layer: 'body' });
    b.addBox(0, bottomGlassY + 0.02, 0, innerW + 0.04, 0.04, d + (isPassThrough ? 0.22 : 0.05), {
      materialRole: isPassThrough ? 'wood' : 'stone',
      layer: 'detail'
    });
  } else {
    b.addBox(0, 0.04, 0, w, 0.08, d, { materialRole: frameRole, layer: 'body' });
  }

  // Translucent glass panels & vertical mullions cleanly framing each bay
  const glassCenterY = bottomGlassY + openH * 0.5;
  if (isSliding) {
    // Twin overlapping patio glass leaves inside track
    b.addBox(-innerW * 0.24, glassCenterY, -0.02, innerW * 0.52, openH, 0.02, { materialRole: 'glass', layer: 'detail' });
    b.addBox(innerW * 0.18, glassCenterY, 0.02, innerW * 0.52, openH, 0.02, { materialRole: 'glass', layer: 'detail' });
    b.addBox(0, glassCenterY, 0, 0.045, openH, 0.05, { materialRole: frameRole, layer: 'detail' });
  } else if (isPassThrough) {
    // Half glass slider open at bottom for pass-through counter service
    b.addBox(-innerW * 0.24, glassCenterY, 0, innerW * 0.5, openH, 0.02, { materialRole: 'glass', layer: 'detail' });
    b.addBox(innerW * 0.24, glassCenterY + openH * 0.24, 0, innerW * 0.5, openH * 0.52, 0.02, { materialRole: 'glass', layer: 'detail' });
  } else {
    b.addBox(0, glassCenterY, 0, innerW * 0.99, openH * 0.99, 0.02, { materialRole: 'glass', layer: 'detail' });
  }

  // Interior grid mullions (vertical cols + horizontal transom bars when factory/atrium)
  if (cols > 1) {
    for (let c = 1; c < cols; c++) {
      const mx = -innerW * 0.5 + (c / cols) * innerW;
      b.addBox(mx, glassCenterY, 0, 0.042, openH, d * 0.65, { materialRole: frameRole, layer: 'detail' });
    }
  }
  if (isFactory || mode === 'double_story_atrium_curtain_wall') {
    const rows = mode === 'double_story_atrium_curtain_wall' ? 3 : 2;
    for (let r = 1; r < rows; r++) {
      const ry = bottomGlassY + (r / rows) * openH;
      b.addBox(0, ry, 0, innerW, 0.036, d * 0.6, { materialRole: frameRole, layer: 'detail' });
    }
  }

  mwpPushStandardWallAnchors(meta, w, h, d);
}

export function registerArchitectureModularWallPanesFamilies() {
  registerObjectFamily({
    id: 'modular_solid_architectural_walls',
    categoryId: '31_architecture_structural',
    categories: ['31_architecture_structural', 'office_public_interiors', '29_residential_household'],
    subcategory: 'Modular Wall Panes & Partitions',
    subcategories: ['Modular Wall Panes & Partitions'],
    label: 'Modular Solid Wall Panes & Doorways',
    description: 'Snap-ready modular interior and exterior walls in narrow, standard, wide, half-height, tall, thick concrete, hollow doorway, and L-corner configurations.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing'],
    locationContext: 'both',
    architecturalStyle: 'modern',
    sizeClass: 'large',
    functionalRole: 'infrastructure',
    environmentTags: ['office', 'residential_interior', 'warehouse', 'commercial', 'atrium', 'lobby'],
    tags: ['wall_pane', 'modular_wall', 'partition', 'brick_wall', 'doorway', 'l_corner', 'snap'],
    materialSlots: ['primary', 'secondary', 'frame', 'wood', 'brick', 'concrete', 'stone', 'darkMetal', 'whiteTrim', 'warningYellow'],
    schema: [
      { group: 'Wall Pane Dimensions', tab: 'structure' },
      {
        key: 'wallPaneStyle',
        label: 'Wall Style',
        type: 'select',
        tab: 'structure',
        default: 'drywall_interior_standard',
        options: [
          ['drywall_interior_standard', 'Drywall Interior Panel'],
          ['exposed_brick_loft_wall', 'Exposed Brick Loft Wall'],
          ['corrugated_industrial_wall', 'Corrugated Industrial Steel Wall'],
          ['wood_wainscot_hall_wall', 'Wood Wainscot Half/Full Wall'],
          ['concrete_brutalist_wall', 'Thick Structural Concrete Wall'],
          ['doorway_arch_wall_pane', 'Hollow Doorway Frame Wall Pane'],
          ['corner_pillar_l_wall_pane', '90-Degree L-Corner Wall Pane']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.5, max: 6.0, step: 0.1, unit: 'm', default: 2.0 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 0.9, max: 6.0, step: 0.1, unit: 'm', default: 3.0 },
      { key: 'depth', label: 'Thickness / Depth', type: 'range', tab: 'structure', min: 0.08, max: 0.6, step: 0.02, unit: 'm', default: 0.18 },
      { key: 'includeBaseTrim', label: 'Include Baseboard Trim', type: 'toggle', tab: 'details', default: true },
      { key: 'includeCrownTrim', label: 'Include Crown Trim', type: 'toggle', tab: 'details', default: true }
    ],
    presets: [
      { id: 'narrow_1m_drywall_wall_pane', label: 'Narrow 1m Drywall Wall Pane', locationContext: 'interior', paletteFamily: 'clean_medical_office', primaryColor: '#e8ebef', params: { wallPaneStyle: 'drywall_interior_standard', width: 1.0, height: 3.0, depth: 0.16 } },
      { id: 'standard_2m_drywall_wall_pane', label: 'Standard 2m Drywall Wall Pane', locationContext: 'interior', paletteFamily: 'clean_medical_office', primaryColor: '#e2e6eb', params: { wallPaneStyle: 'drywall_interior_standard', width: 2.0, height: 3.0, depth: 0.16 } },
      { id: 'wide_4m_brick_loft_wall_pane', label: 'Wide 4m Exposed Brick Loft Wall', locationContext: 'both', paletteFamily: 'industrial_alley', brickColor: '#9c4332', params: { wallPaneStyle: 'exposed_brick_loft_wall', width: 4.0, height: 3.2, depth: 0.24 } },
      { id: 'tall_industrial_steel_wall_pane', label: 'Tall 4.4m Corrugated Steel Wall', locationContext: 'both', paletteFamily: 'industrial_alley', params: { wallPaneStyle: 'corrugated_industrial_wall', width: 3.0, height: 4.4, depth: 0.2 } },
      { id: 'half_height_wainscot_pony_wall', label: 'Half-Height Wainscot Pony Wall', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#7a4f2b', primaryColor: '#dce2e8', params: { wallPaneStyle: 'wood_wainscot_hall_wall', width: 2.4, height: 1.2, depth: 0.18 } },
      { id: 'thick_concrete_structural_wall', label: 'Thick Structural Concrete Wall', locationContext: 'both', paletteFamily: 'modern_corporate', params: { wallPaneStyle: 'concrete_brutalist_wall', width: 2.4, height: 3.2, depth: 0.36 } },
      { id: 'single_doorway_wall_pane', label: 'Hollow Doorway Arch Wall Pane', locationContext: 'interior', paletteFamily: 'clean_medical_office', primaryColor: '#e4e7ec', woodColor: '#754b29', params: { wallPaneStyle: 'doorway_arch_wall_pane', width: 2.4, height: 3.0, depth: 0.18 } },
      { id: 'corner_90_l_wall_pane', label: '90-Degree L-Corner Wall Pane', locationContext: 'both', paletteFamily: 'modern_corporate', primaryColor: '#dfe3e8', params: { wallPaneStyle: 'corner_pillar_l_wall_pane', width: 2.0, height: 3.0, depth: 0.2 } }
    ],
    buildGeometry: mwpBuildModularSolidWalls
  });

  registerObjectFamily({
    id: 'modular_glass_window_wall_panes',
    categoryId: '31_architecture_structural',
    categories: ['31_architecture_structural', 'office_public_interiors', '09_commercial'],
    subcategory: 'Modular Wall Panes & Partitions',
    subcategories: ['Modular Wall Panes & Partitions'],
    label: 'Modular Glass, Curtain & Window Wall Panes',
    description: 'Translucent glass office partitions, full-height curtain walls, wide storefront glass bays, picture windows, factory mullions, tall atrium panes, patio sliders, and pass-through service windows.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing'],
    locationContext: 'both',
    architecturalStyle: 'modern',
    sizeClass: 'large',
    functionalRole: 'infrastructure',
    environmentTags: ['office', 'atrium', 'mall', 'commercial', 'residential_interior', 'warehouse'],
    tags: ['glass_wall', 'curtain_wall', 'window_wall', 'partition', 'storefront_glass', 'mullion', 'snap'],
    materialSlots: ['primary', 'secondary', 'frame', 'wood', 'brick', 'stone', 'chrome', 'glass', 'darkMetal'],
    schema: [
      { group: 'Glass Wall Dimensions', tab: 'structure' },
      {
        key: 'glassPaneStyle',
        label: 'Glazed Wall Type',
        type: 'select',
        tab: 'structure',
        default: 'full_height_curtain_glass_pane',
        options: [
          ['frosted_office_partition_pane', 'Frosted Office Glass Partition'],
          ['full_height_curtain_glass_pane', 'Full-Height Curtain Glass Wall'],
          ['storefront_display_glass_wall', 'Storefront Display Glass Wall'],
          ['framed_picture_window_wall', 'Framed Picture Window Wall'],
          ['industrial_factory_mullion_pane', 'Industrial Factory Mullion Wall'],
          ['double_story_atrium_curtain_wall', 'Tall Atrium Curtain Glass Wall'],
          ['sliding_glass_patio_wall_pane', 'Sliding Glass Patio Wall Pane'],
          ['pass_through_service_window_wall', 'Pass-Through Service Counter Window']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.6, max: 6.0, step: 0.1, unit: 'm', default: 2.4 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 1.2, max: 6.0, step: 0.1, unit: 'm', default: 3.0 },
      { key: 'depth', label: 'Thickness / Depth', type: 'range', tab: 'structure', min: 0.08, max: 0.5, step: 0.02, unit: 'm', default: 0.18 },
      { key: 'mullionCols', label: 'Window Bay Columns', type: 'range', tab: 'details', min: 1, max: 5, step: 1, unit: 'bays', default: 2 },
      { key: 'sillHeight', label: 'Lower Sill Height', type: 'range', tab: 'details', min: 0.2, max: 1.4, step: 0.05, unit: 'm', default: 0.85 }
    ],
    presets: [
      { id: 'narrow_1m_glass_partition_pane', label: 'Narrow 1m Office Glass Partition', locationContext: 'interior', paletteFamily: 'clean_medical_office', glassColor: '#dcf2fc', params: { glassPaneStyle: 'frosted_office_partition_pane', width: 1.0, height: 2.8, depth: 0.1, mullionCols: 1 } },
      { id: 'standard_2m_office_curtain_glass', label: 'Standard 2m Curtain Glass Wall', locationContext: 'interior', paletteFamily: 'clean_medical_office', glassColor: '#c9ecff', params: { glassPaneStyle: 'full_height_curtain_glass_pane', width: 2.0, height: 3.0, depth: 0.14, mullionCols: 2 } },
      { id: 'wide_4m_storefront_glass_wall', label: 'Wide 4m Storefront Glass Wall', locationContext: 'both', paletteFamily: 'modern_corporate', glassColor: '#c9ecff', params: { glassPaneStyle: 'storefront_display_glass_wall', width: 4.0, height: 3.2, depth: 0.22, mullionCols: 3, sillHeight: 0.55 } },
      { id: 'framed_picture_window_wall_pane', label: 'Framed Picture Window Wall Pane', locationContext: 'both', paletteFamily: 'clean_medical_office', primaryColor: '#e4e8ed', woodColor: '#7a4f2b', params: { glassPaneStyle: 'framed_picture_window_wall', width: 2.4, height: 3.0, depth: 0.24, mullionCols: 2, sillHeight: 0.9 } },
      { id: 'factory_grid_loft_window_wall', label: 'Industrial Factory Mullion Wall', locationContext: 'both', paletteFamily: 'industrial_alley', brickColor: '#8d3c2d', params: { glassPaneStyle: 'industrial_factory_mullion_pane', width: 3.0, height: 3.6, depth: 0.24, mullionCols: 4, sillHeight: 1.0 } },
      { id: 'tall_atrium_curtain_glass_wall', label: 'Tall 5m Atrium Curtain Glass Wall', locationContext: 'both', paletteFamily: 'clean_medical_office', glassColor: '#c2e9ff', params: { glassPaneStyle: 'double_story_atrium_curtain_wall', width: 3.2, height: 5.0, depth: 0.24, mullionCols: 3 } },
      { id: 'sliding_patio_glass_wall_pane', label: 'Sliding Glass Patio Wall Pane', locationContext: 'both', paletteFamily: 'clean_medical_office', glassColor: '#d0effc', params: { glassPaneStyle: 'sliding_glass_patio_wall_pane', width: 2.8, height: 2.8, depth: 0.2, mullionCols: 2 } },
      { id: 'service_pass_through_window_wall', label: 'Service Pass-Through Window Wall', locationContext: 'interior', paletteFamily: 'modern_corporate', secondaryColor: '#dce2e8', woodColor: '#8f5d32', params: { glassPaneStyle: 'pass_through_service_window_wall', width: 2.4, height: 3.0, depth: 0.34, mullionCols: 2, sillHeight: 1.0 } }
    ],
    buildGeometry: mwpBuildModularGlassWalls
  });
}

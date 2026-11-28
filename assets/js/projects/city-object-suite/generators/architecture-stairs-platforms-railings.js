import { clamp } from '../utils.js';
import { registerObjectFamily } from '../core/registry.js';

function aspAddSlopedRailSegment(b, x, y0, z0, y1, z1, railH, postCount, postRole = 'frame', railRole = 'accent', glassInfill = false) {
  const count = Math.max(2, postCount);
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const py = y0 + (y1 - y0) * t;
    const pz = z0 + (z1 - z0) * t;
    b.addCylinder(x, py + railH * 0.5, pz, 0.022, 0.024, railH, 8, 'y', postRole, 'detail');
  }
  b.addPipeSegment(x, y0 + railH, z0, x, y1 + railH, z1, 0.026, 8, railRole, 'detail');
  b.addPipeSegment(x, y0 + railH * 0.52, z0, x, y1 + railH * 0.52, z1, 0.014, 6, postRole, 'detail');
  if (glassInfill) {
    const spanZ = z1 - z0;
    const spanY = y1 - y0;
    const len = Math.hypot(spanY, spanZ);
    const angleDeg = (Math.atan2(spanY, -spanZ) * 180) / Math.PI;
    b.addBox(x, (y0 + y1) * 0.5 + railH * 0.48, (z0 + z1) * 0.5, 0.016, railH * 0.72, len, {
      materialRole: 'glass',
      layer: 'detail',
      rotXDeg: angleDeg
    });
  }
}

function aspBuildFlightSteps(b, cx, width, yStart, yEnd, zStart, zEnd, stepCount, opt = {}) {
  const steps = Math.max(2, Math.round(stepCount));
  const treadRole = opt.treadRole || 'secondary';
  const riserRole = opt.riserRole || 'primary';
  const stringerRole = opt.stringerRole || 'frame';
  const nosingRole = opt.nosingRole || null;
  const openRisers = Boolean(opt.openRisers);
  const railSide = opt.railSide || 'both';
  const railH = opt.railH || 0.96;

  const dy = (yEnd - yStart) / steps;
  const dz = (zEnd - zStart) / steps;
  const stepDepth = Math.max(0.18, Math.abs(dz) * 1.06);
  const treadT = Math.max(0.036, Math.min(0.075, dy * 0.28));

  for (let i = 0; i < steps; i++) {
    const topY = yStart + dy * (i + 1);
    const cz = zStart + dz * (i + 0.5);
    b.addBox(cx, topY - treadT * 0.5, cz, width, treadT, stepDepth, { materialRole: treadRole, layer: 'body' });
    if (nosingRole) {
      b.addBox(cx, topY + 0.004, cz + (dz < 0 ? stepDepth * 0.44 : -stepDepth * 0.44), width * 0.98, 0.014, 0.034, {
        materialRole: nosingRole,
        layer: 'detail'
      });
    }
    if (!openRisers && i > 0) {
      b.addBox(cx, topY - dy * 0.5, cz + (dz < 0 ? stepDepth * 0.44 : -stepDepth * 0.44), width * 0.96, dy, 0.035, {
        materialRole: riserRole,
        layer: 'body'
      });
    }
  }

  // Twin side stringers or central spine beam
  if (opt.centerSpine) {
    b.addPipeSegment(cx, yStart + 0.08, zStart, cx, yEnd - 0.08, zEnd, 0.085, 8, stringerRole, 'body');
  } else {
    b.addPipeSegment(cx - width * 0.48, yStart + 0.06, zStart, cx - width * 0.48, yEnd - 0.04, zEnd, 0.042, 6, stringerRole, 'body');
    b.addPipeSegment(cx + width * 0.48, yStart + 0.06, zStart, cx + width * 0.48, yEnd - 0.04, zEnd, 0.042, 6, stringerRole, 'body');
  }

  const postCount = Math.max(2, Math.round(steps / 3) + 1);
  if (railSide === 'both' || railSide === 'left') {
    aspAddSlopedRailSegment(b, cx - width * 0.46, yStart, zStart, yEnd, zEnd, railH, postCount, opt.postRole || stringerRole, opt.railRole || 'accent', Boolean(opt.glassRail));
  }
  if (railSide === 'both' || railSide === 'right') {
    aspAddSlopedRailSegment(b, cx + width * 0.46, yStart, zStart, yEnd, zEnd, railH, postCount, opt.postRole || stringerRole, opt.railRole || 'accent', Boolean(opt.glassRail));
  }
}

function aspBuildModularStaircases(group, cfg, b, mats, meta) {
  const mode = cfg.stairStyle || 'straight_industrial_steel_stairs';
  const w = clamp(cfg.width || 1.35, 0.8, 4.2);
  const h = clamp(cfg.height || 3.0, 1.2, 5.2);
  const d = clamp(cfg.depth || 3.6, 1.4, 6.4);
  const stepCount = clamp(Math.round(cfg.stepCount || 12), 6, 22);
  const railSide = cfg.railSide || 'both';
  const includeLanding = cfg.includeLanding !== false;
  meta.interaction = { interactable: true, actionType: 'climb_staircase' };

  if (mode === 'straight_industrial_steel_stairs' || mode === 'exterior_steel_fire_escape_stairs') {
    const isExt = mode === 'exterior_steel_fire_escape_stairs';
    const landD = includeLanding ? clamp(d * 0.22, 0.72, 1.35) : 0;
    const runStartZ = d * 0.5;
    const runEndZ = -d * 0.5 + landD;
    aspBuildFlightSteps(b, 0, w, 0, h, runStartZ, runEndZ, stepCount, {
      openRisers: true,
      treadRole: 'darkMetal',
      stringerRole: isExt ? 'darkMetal' : 'frame',
      nosingRole: isExt ? null : 'warningYellow',
      postRole: isExt ? 'darkMetal' : 'warningYellow',
      railRole: isExt ? 'safetyRed' : 'warningYellow',
      railSide
    });
    if (landD > 0) {
      b.addBox(0, h - 0.08, -d * 0.5 + landD * 0.5, w, 0.16, landD, { materialRole: 'frame', layer: 'body' });
      b.addCylinder(-w * 0.44, (h - 0.16) * 0.5, -d * 0.5 + 0.08, 0.045, 0.048, Math.max(0.2, h - 0.16), 8, 'y', 'darkMetal', 'body');
      b.addCylinder(w * 0.44, (h - 0.16) * 0.5, -d * 0.5 + 0.08, 0.045, 0.048, Math.max(0.2, h - 0.16), 8, 'y', 'darkMetal', 'body');
      if (railSide === 'both' || railSide === 'left') {
        b.addBox(-w * 0.46, h + 0.94, -d * 0.5 + landD * 0.5, 0.04, 0.04, landD, { materialRole: 'warningYellow', layer: 'detail' });
      }
      if (railSide === 'both' || railSide === 'right') {
        b.addBox(w * 0.46, h + 0.94, -d * 0.5 + landD * 0.5, 0.04, 0.04, landD, { materialRole: 'warningYellow', layer: 'detail' });
      }
    }
    meta.snapAnchors.push(
      { id: 'stair_bottom_entry', socketType: 'walkway_edge', position: [0, 0, d * 0.5], normal: [0, 0, 1] },
      { id: 'stair_top_exit', socketType: 'walkway_edge', position: [0, h, -d * 0.5], normal: [0, 0, -1] },
      { id: 'stair_bottom_left', socketType: 'railing_post', position: [-w * 0.46, 0, d * 0.5], normal: [-1, 0, 0] },
      { id: 'stair_bottom_right', socketType: 'railing_post', position: [w * 0.46, 0, d * 0.5], normal: [1, 0, 0] },
      { id: 'stair_top_left', socketType: 'railing_post', position: [-w * 0.46, h, -d * 0.5], normal: [-1, 0, 0] },
      { id: 'stair_top_right', socketType: 'railing_post', position: [w * 0.46, h, -d * 0.5], normal: [1, 0, 0] }
    );
    return;
  }

  if (mode === 'residential_hardwood_staircase') {
    b.addTrapezoidBox(0, h * 0.46, 0, w * 0.94, d, w * 0.94, 0.25, h * 0.92, { materialRole: 'whiteTrim', layer: 'body', topOffsetZ: -d * 0.36 });
    aspBuildFlightSteps(b, 0, w, 0, h, d * 0.5, -d * 0.5, stepCount, {
      openRisers: false,
      treadRole: 'wood',
      riserRole: 'whiteTrim',
      stringerRole: 'wood',
      postRole: 'whiteTrim',
      railRole: 'wood',
      railSide
    });
    meta.snapAnchors.push(
      { id: 'stair_bottom_entry', socketType: 'walkway_edge', position: [0, 0, d * 0.5], normal: [0, 0, 1] },
      { id: 'stair_top_exit', socketType: 'walkway_edge', position: [0, h, -d * 0.5], normal: [0, 0, -1] },
      { id: 'stair_bottom_left', socketType: 'railing_post', position: [-w * 0.46, 0, d * 0.5], normal: [-1, 0, 0] },
      { id: 'stair_bottom_right', socketType: 'railing_post', position: [w * 0.46, 0, d * 0.5], normal: [1, 0, 0] }
    );
    return;
  }

  if (mode === 'floating_glass_modern_stairs') {
    aspBuildFlightSteps(b, 0, w, 0, h, d * 0.5, -d * 0.5, stepCount, {
      openRisers: true,
      centerSpine: true,
      treadRole: 'wood',
      stringerRole: 'darkMetal',
      postRole: 'chrome',
      railRole: 'chrome',
      glassRail: true,
      railSide
    });
    meta.snapAnchors.push(
      { id: 'stair_bottom_entry', socketType: 'walkway_edge', position: [0, 0, d * 0.5], normal: [0, 0, 1] },
      { id: 'stair_top_exit', socketType: 'walkway_edge', position: [0, h, -d * 0.5], normal: [0, 0, -1] },
      { id: 'stair_bottom_left', socketType: 'railing_post', position: [-w * 0.46, 0, d * 0.5], normal: [-1, 0, 0] },
      { id: 'stair_top_left', socketType: 'railing_post', position: [-w * 0.46, h, -d * 0.5], normal: [-1, 0, 0] }
    );
    return;
  }

  if (mode === 'l_shaped_landing_staircase') {
    const flightW = clamp(w * 0.46, 0.85, 1.75);
    const halfH = h * 0.5;
    const halfSteps = Math.max(3, Math.round(stepCount * 0.5));
    const lowerX = -w * 0.25;
    const landZ = -d * 0.5 + flightW * 0.5;

    aspBuildFlightSteps(b, lowerX, flightW, 0, halfH, d * 0.5, landZ + flightW * 0.5, halfSteps, {
      openRisers: false,
      treadRole: 'wood',
      riserRole: 'whiteTrim',
      stringerRole: 'frame',
      postRole: 'darkMetal',
      railRole: 'brass',
      railSide
    });
    // Corner mid landing + columns
    b.addBox(lowerX, halfH - 0.08, landZ, flightW, 0.16, flightW, { materialRole: 'wood', layer: 'body' });
    b.addSupportLegs(lowerX, 0, halfH - 0.16, flightW * 0.8, flightW * 0.8, 0.075, 'darkMetal', landZ);
    // Upper flight turning +x along landZ
    const runStartX = lowerX + flightW * 0.5;
    const runEndX = w * 0.5;
    const segLenX = Math.max(0.4, runEndX - runStartX);
    for (let i = 0; i < halfSteps; i++) {
      const sy = halfH + (halfH / halfSteps) * (i + 1);
      const sx = runStartX + (segLenX / halfSteps) * (i + 0.5);
      b.addBox(sx, sy - 0.025, landZ, segLenX / halfSteps * 1.05, 0.05, flightW, { materialRole: 'wood', layer: 'body' });
    }
    b.addPipeSegment(runStartX, halfH + 0.94, landZ + flightW * 0.46, runEndX, h + 0.94, landZ + flightW * 0.46, 0.024, 8, 'brass', 'detail');
    meta.snapAnchors.push(
      { id: 'stair_bottom_entry', socketType: 'walkway_edge', position: [lowerX, 0, d * 0.5], normal: [0, 0, 1] },
      { id: 'mid_landing_edge', socketType: 'platform_edge', position: [lowerX - flightW * 0.5, halfH, landZ], normal: [-1, 0, 0] },
      { id: 'stair_top_exit', socketType: 'walkway_edge', position: [runEndX, h, landZ], normal: [1, 0, 0] },
      { id: 'stair_bottom_left', socketType: 'railing_post', position: [lowerX - flightW * 0.46, 0, d * 0.5], normal: [-1, 0, 0] }
    );
    return;
  }

  if (mode === 'u_shaped_switchback_staircase') {
    const laneW = clamp(w * 0.45, 0.8, 1.8);
    const halfH = h * 0.5;
    const halfSteps = Math.max(3, Math.round(stepCount * 0.5));
    const landD = clamp(d * 0.34, 0.85, 1.5);
    const runStartZ = d * 0.5;
    const landFrontZ = -d * 0.5 + landD;

    aspBuildFlightSteps(b, -w * 0.26, laneW, 0, halfH, runStartZ, landFrontZ, halfSteps, {
      openRisers: true,
      treadRole: 'darkMetal',
      stringerRole: 'frame',
      nosingRole: 'warningYellow',
      postRole: 'warningYellow',
      railRole: 'warningYellow',
      railSide
    });
    aspBuildFlightSteps(b, w * 0.26, laneW, halfH, h, landFrontZ, runStartZ, halfSteps, {
      openRisers: true,
      treadRole: 'darkMetal',
      stringerRole: 'frame',
      nosingRole: 'warningYellow',
      postRole: 'warningYellow',
      railRole: 'warningYellow',
      railSide
    });
    b.addBox(0, halfH - 0.08, -d * 0.5 + landD * 0.5, w, 0.16, landD, { materialRole: 'frame', layer: 'body' });
    b.addSupportLegs(0, 0, halfH - 0.16, w * 0.88, landD * 0.78, 0.07, 'darkMetal', -d * 0.5 + landD * 0.5);
    b.addBox(0, halfH + 0.94, -d * 0.5 + 0.04, w * 0.96, 0.04, 0.04, { materialRole: 'warningYellow', layer: 'detail' });
    meta.snapAnchors.push(
      { id: 'stair_bottom_entry', socketType: 'walkway_edge', position: [-w * 0.26, 0, d * 0.5], normal: [0, 0, 1] },
      { id: 'stair_top_exit', socketType: 'walkway_edge', position: [w * 0.26, h, d * 0.5], normal: [0, 0, 1] },
      { id: 'mid_landing_edge', socketType: 'platform_edge', position: [0, halfH, -d * 0.5], normal: [0, 0, -1] },
      { id: 'stair_bottom_left', socketType: 'railing_post', position: [-w * 0.48, 0, d * 0.5], normal: [-1, 0, 0] }
    );
    return;
  }

  if (mode === 'spiral_metal_loft_staircase') {
    const rad = Math.max(0.65, Math.min(w, d) * 0.48);
    b.addCylinder(0, h * 0.5 + 0.48, 0, 0.08, 0.09, h + 0.96, 12, 'y', 'darkMetal', 'body');
    const railPts = [];
    for (let i = 0; i < stepCount; i++) {
      const t = (i + 1) / stepCount;
      const sy = h * t;
      const a = (i / stepCount) * Math.PI * 1.5;
      const mx = Math.cos(a) * rad * 0.54;
      const mz = Math.sin(a) * rad * 0.54;
      b.addTrapezoidBox(mx, sy - 0.02, mz, rad * 0.42, 0.22, rad * 0.42, 0.36, 0.04, {
        materialRole: 'frame',
        layer: 'body',
        rotYDeg: -(a * 180) / Math.PI
      });
      const rx = Math.cos(a) * rad * 0.92;
      const rz = Math.sin(a) * rad * 0.92;
      b.addCylinder(rx, sy + 0.46, rz, 0.015, 0.015, 0.92, 6, 'y', 'chrome', 'detail');
      railPts.push([rx, sy + 0.92, rz]);
    }
    for (let i = 0; i < railPts.length - 1; i++) {
      b.addPipeSegment(railPts[i][0], railPts[i][1], railPts[i][2], railPts[i + 1][0], railPts[i + 1][1], railPts[i + 1][2], 0.022, 6, 'accent', 'detail');
    }
    meta.snapAnchors.push(
      { id: 'stair_bottom_entry', socketType: 'walkway_edge', position: [rad * 0.72, 0, 0.2], normal: [0, 0, 1] },
      { id: 'stair_top_exit', socketType: 'walkway_edge', position: [0, h, -rad * 0.78], normal: [0, 0, -1] },
      { id: 'spiral_center_post', socketType: 'column_base', position: [0, 0, 0], normal: [0, 1, 0] },
      { id: 'stair_top_right', socketType: 'railing_post', position: [rad * 0.75, h, -rad * 0.5], normal: [1, 0, 0] }
    );
    return;
  }

  // grand_civic_marble_staircase
  b.addTrapezoidBox(0, h * 0.46, 0, w * 0.96, d, w * 0.96, 0.32, h * 0.92, { materialRole: 'stone', layer: 'body', topOffsetZ: -d * 0.34 });
  aspBuildFlightSteps(b, 0, w, 0, h, d * 0.5, -d * 0.5, stepCount, {
    openRisers: false,
    treadRole: 'stone',
    riserRole: 'stone',
    stringerRole: 'stone',
    postRole: 'stone',
    railRole: 'brass',
    railSide
  });
  // Flared ceremonial carpet runner & entry marble plinths
  b.addPipeSegment(0, 0.06, d * 0.5, 0, h + 0.03, -d * 0.5, 0.045, 6, 'safetyRed', 'detail');
  b.addBox(-w * 0.48, 0.38, d * 0.5, 0.24, 0.76, 0.28, { materialRole: 'stone', layer: 'body' });
  b.addBox(w * 0.48, 0.38, d * 0.5, 0.24, 0.76, 0.28, { materialRole: 'stone', layer: 'body' });
  meta.snapAnchors.push(
    { id: 'stair_bottom_entry', socketType: 'walkway_edge', position: [0, 0, d * 0.5], normal: [0, 0, 1] },
    { id: 'stair_top_exit', socketType: 'walkway_edge', position: [0, h, -d * 0.5], normal: [0, 0, -1] },
    { id: 'stair_bottom_left', socketType: 'railing_post', position: [-w * 0.48, 0.76, d * 0.5], normal: [-1, 0, 0] },
    { id: 'stair_bottom_right', socketType: 'railing_post', position: [w * 0.48, 0.76, d * 0.5], normal: [1, 0, 0] }
  );
}

function aspBuildModularPlatformsMezzanines(group, cfg, b, mats, meta) {
  const mode = cfg.platformStyle || 'steel_ibeam_mezzanine_platform';
  const w = clamp(cfg.width || 3.2, 1.2, 6.0);
  const h = clamp(cfg.height || 2.6, 0.3, 4.2);
  const d = clamp(cfg.depth || 3.2, 1.2, 6.0);
  const deckT = clamp(cfg.deckThickness || 0.24, 0.12, 0.45);
  const bracing = cfg.includeUnderBracing !== false;
  meta.interaction = { interactable: true, actionType: 'stand_on_platform' };

  if (mode === 'concrete_transit_boarding_platform') {
    b.addBox(0, h * 0.5 - 0.02, 0, w * 0.92, h - 0.04, d * 0.92, { materialRole: 'concrete', layer: 'body' });
    b.addBox(0, h - deckT * 0.5, 0, w, deckT, d, { materialRole: 'stone', layer: 'body' });
    b.addBox(0, h + 0.006, d * 0.46, w, 0.012, 0.16, { materialRole: 'warningYellow', layer: 'detail' });
  } else if (mode === 'wood_stage_riser_platform') {
    b.addBox(0, (h - deckT) * 0.5, 0, w * 0.94, Math.max(0.05, h - deckT), d * 0.94, { materialRole: 'darkMetal', layer: 'body' });
    b.addBox(0, h - deckT * 0.5, 0, w, deckT, d, { materialRole: 'wood', layer: 'body' });
    b.addBox(0, h - 0.03, 0, w + 0.03, 0.06, d + 0.03, { materialRole: 'brass', layer: 'detail' });
  } else if (mode === 'glass_atrium_balcony_platform') {
    b.addSupportLegs(0, 0, h - deckT, w * 0.88, d * 0.88, 0.1, 'chrome', 0);
    b.addBox(0, h - deckT * 0.5, 0, w, deckT, d, { materialRole: 'chrome', layer: 'body' });
    b.addBox(0, h - 0.02, 0, w * 0.84, 0.04, d * 0.84, { materialRole: 'glass', layer: 'detail' });
    b.addBox(0, h - deckT * 0.72, d * 0.505, w * 0.92, 0.03, 0.014, { materialRole: 'lampGlow', layer: 'detail' });
  } else if (mode === 'tiered_auditorium_riser_deck') {
    const tiers = 3;
    for (let t = 0; t < tiers; t++) {
      const th = (h / tiers) * (t + 1);
      const td = d / tiers;
      const tz = d * 0.5 - td * (t + 0.5);
      b.addBox(0, th * 0.5, tz, w, th, td, { materialRole: 'primary', layer: 'body' });
      b.addBox(0, th - 0.02, tz, w * 0.99, 0.04, td * 0.98, { materialRole: 'carpet', layer: 'detail' });
      b.addBox(0, th + 0.005, tz + td * 0.48, w * 0.96, 0.012, 0.035, { materialRole: 'lampGlow', layer: 'detail' });
    }
  } else if (mode === 'octagonal_lookout_platform') {
    const r = Math.min(w, d) * 0.5;
    b.addSupportLegs(0, 0, h - deckT, r * 1.15, r * 1.15, 0.11, 'wood', 0);
    b.addCylinder(0, h - deckT * 0.5, 0, r, r, deckT, 8, 'y', 'wood', 'body');
    b.addPrismRing(0, h + 0.015, 0, r * 0.98, r * 0.92, 0.03, 8, 'y', 'brass', 'detail');
  } else {
    // steel_ibeam_mezzanine_platform / industrial_grate_landing_pad / catwalk_corner_junction_platform
    const legH = Math.max(0.08, h - deckT);
    const colSize = mode === 'industrial_grate_landing_pad' ? 0.085 : 0.12;
    b.addSupportLegs(0, 0, legH, w * 0.88, d * 0.88, colSize, 'frame', 0);
    b.addBox(0, h - deckT * 0.5, 0, w, deckT, d, { materialRole: 'darkMetal', layer: 'body' });
    b.addBox(0, h - 0.02, 0, w * 0.94, 0.04, d * 0.94, { materialRole: mode === 'steel_ibeam_mezzanine_platform' ? 'concrete' : 'frame', layer: 'detail' });
    b.addBox(0, h - deckT * 0.5, d * 0.506, w, deckT * 0.42, 0.014, { materialRole: 'warningYellow', layer: 'detail' });
    if (bracing && legH > 0.6) {
      b.addPipeSegment(-w * 0.44, 0.15, -d * 0.44, w * 0.44, legH - 0.05, -d * 0.44, 0.022, 6, 'frame', 'detail');
      b.addPipeSegment(w * 0.44, 0.15, -d * 0.44, -w * 0.44, legH - 0.05, -d * 0.44, 0.022, 6, 'frame', 'detail');
    }
  }

  meta.snapAnchors.push(
    { id: 'edge_north', socketType: 'walkway_edge', position: [0, h, -d * 0.5], normal: [0, 0, -1] },
    { id: 'edge_south', socketType: 'walkway_edge', position: [0, h, d * 0.5], normal: [0, 0, 1] },
    { id: 'edge_east', socketType: 'walkway_edge', position: [w * 0.5, h, 0], normal: [1, 0, 0] },
    { id: 'edge_west', socketType: 'walkway_edge', position: [-w * 0.5, h, 0], normal: [-1, 0, 0] },
    { id: 'corner_nw', socketType: 'railing_post', position: [-w * 0.46, h, -d * 0.46], normal: [0, 1, 0] },
    { id: 'corner_ne', socketType: 'railing_post', position: [w * 0.46, h, -d * 0.46], normal: [0, 1, 0] },
    { id: 'corner_sw', socketType: 'railing_post', position: [-w * 0.46, h, d * 0.46], normal: [0, 1, 0] },
    { id: 'corner_se', socketType: 'railing_post', position: [w * 0.46, h, d * 0.46], normal: [0, 1, 0] },
    { id: 'surface_center', socketType: 'floor_surface', position: [0, h, 0], normal: [0, 1, 0] },
    { id: 'base_center', socketType: 'column_base', position: [0, 0, 0], normal: [0, 1, 0] }
  );
}

function aspBuildArchitecturalRailingsGuards(group, cfg, b, mats, meta) {
  const mode = cfg.railingStyle || 'industrial_yellow_safety_railing';
  const w = clamp(cfg.width || 2.0, 0.8, 4.8);
  const h = clamp(cfg.height || 1.05, 0.75, 1.45);
  const d = clamp(cfg.depth || 0.18, 0.08, 1.6);
  const rise = clamp(cfg.slopeRise || 0, 0, 2.4);
  const postCount = clamp(Math.round(cfg.postCount || 3), 2, 8);
  meta.interaction = { interactable: false, actionType: 'safety_guardrail' };

  if (mode === 'corner_90_mezzanine_guardrail') {
    const legX = w * 0.5;
    const legZ = Math.max(0.75, d);
    // Corner post at [-w*0.5, 0, 0], arm X to [+w*0.5, 0, 0], arm Z to [-w*0.5, 0, +legZ]
    for (let i = 0; i < postCount; i++) {
      const px = -legX + (i / (postCount - 1)) * w;
      b.addCylinder(px, h * 0.5, 0, 0.028, 0.03, h, 8, 'y', 'darkMetal', 'body');
      b.addBox(px, 0.015, 0, 0.11, 0.03, 0.11, { materialRole: 'darkMetal', layer: 'detail' });
    }
    b.addPipeSegment(-legX, h, 0, legX, h, 0, 0.028, 8, 'warningYellow', 'detail');
    b.addPipeSegment(-legX, h * 0.52, 0, legX, h * 0.52, 0, 0.018, 6, 'warningYellow', 'detail');
    b.addCylinder(-legX, h * 0.5, legZ, 0.028, 0.03, h, 8, 'y', 'darkMetal', 'body');
    b.addBox(-legX, 0.015, legZ, 0.11, 0.03, 0.11, { materialRole: 'darkMetal', layer: 'detail' });
    b.addPipeSegment(-legX, h, 0, -legX, h, legZ, 0.028, 8, 'warningYellow', 'detail');
    b.addPipeSegment(-legX, h * 0.52, 0, -legX, h * 0.52, legZ, 0.018, 6, 'warningYellow', 'detail');
    meta.snapAnchors.push(
      { id: 'rail_left_end', socketType: 'handrail_join', position: [-legX, 0, legZ], normal: [0, 0, 1] },
      { id: 'rail_right_end', socketType: 'handrail_join', position: [legX, 0, 0], normal: [1, 0, 0] },
      { id: 'rail_top_left', socketType: 'handrail_join', position: [-legX, h, legZ], normal: [0, 0, 1] },
      { id: 'rail_top_right', socketType: 'handrail_join', position: [legX, h, 0], normal: [1, 0, 0] },
      { id: 'mount_base_center', socketType: 'deck_edge', position: [-legX, 0, 0], normal: [0, 1, 0] }
    );
    return;
  }

  if (mode === 'industrial_swing_safety_gate') {
    b.addCylinder(-w * 0.5, h * 0.52, 0, 0.036, 0.04, h * 1.04, 8, 'y', 'darkMetal', 'body');
    b.addCylinder(w * 0.5, h * 0.52, 0, 0.036, 0.04, h * 1.04, 8, 'y', 'darkMetal', 'body');
    b.addBox(-w * 0.5, 0.018, 0, 0.14, 0.036, 0.14, { materialRole: 'darkMetal', layer: 'detail' });
    b.addBox(w * 0.5, 0.018, 0, 0.14, 0.036, 0.14, { materialRole: 'darkMetal', layer: 'detail' });
    // Spring-hinged gate leaf angled 24 deg open
    b.addPipeSegment(-w * 0.46, h * 0.92, 0.02, w * 0.36, h * 0.92, 0.34, 0.024, 8, 'warningYellow', 'detail');
    b.addPipeSegment(-w * 0.46, h * 0.48, 0.02, w * 0.36, h * 0.48, 0.34, 0.02, 8, 'warningYellow', 'detail');
    b.addPipeSegment(w * 0.36, h * 0.44, 0.34, w * 0.36, h * 0.94, 0.34, 0.022, 8, 'safetyRed', 'detail');
    meta.snapAnchors.push(
      { id: 'rail_left_end', socketType: 'handrail_join', position: [-w * 0.5, 0, 0], normal: [-1, 0, 0] },
      { id: 'rail_right_end', socketType: 'handrail_join', position: [w * 0.5, 0, 0], normal: [1, 0, 0] },
      { id: 'rail_top_left', socketType: 'handrail_join', position: [-w * 0.5, h, 0], normal: [-1, 0, 0] },
      { id: 'rail_top_right', socketType: 'handrail_join', position: [w * 0.5, h, 0], normal: [1, 0, 0] },
      { id: 'mount_base_center', socketType: 'deck_edge', position: [0, 0, 0], normal: [0, 1, 0] }
    );
    return;
  }

  // Horizontal or sloped along X axis [-w*0.5 -> +w*0.5], rising from y=0 to y=rise
  const postRole = mode === 'industrial_yellow_safety_railing'
    ? 'warningYellow'
    : mode === 'hardwood_spindle_interior_rail'
      ? 'wood'
      : mode === 'wrought_iron_picket_balcony_rail'
        ? 'darkMetal'
        : 'chrome';
  const topRole = mode === 'hardwood_spindle_interior_rail'
    ? 'wood'
    : mode === 'industrial_yellow_safety_railing'
      ? 'warningYellow'
      : mode === 'wrought_iron_picket_balcony_rail'
        ? 'darkMetal'
        : 'chrome';

  for (let i = 0; i < postCount; i++) {
    const t = i / (postCount - 1);
    const px = -w * 0.5 + t * w;
    const py = rise * t;
    b.addCylinder(px, py + h * 0.5, 0, 0.026, 0.03, h, 8, 'y', postRole, 'body');
    b.addBox(px, py + 0.015, 0, 0.11, 0.03, 0.11, { materialRole: 'darkMetal', layer: 'detail' });
  }
  b.addPipeSegment(-w * 0.5, h, 0, w * 0.5, rise + h, 0, 0.028, 8, topRole, 'detail');

  if (mode === 'frameless_glass_mall_balustrade') {
    b.addBox(0, 0.055, 0, w, 0.11, 0.075, { materialRole: 'chrome', layer: 'body' });
    b.addBox(0, rise * 0.5 + h * 0.52, 0, w * 0.96, h * 0.84, 0.018, {
      materialRole: 'glass',
      layer: 'detail',
      rotZDeg: (Math.atan2(rise, w) * 180) / Math.PI
    });
  } else if (mode === 'stainless_cable_modern_railing') {
    for (let c = 1; c <= 4; c++) {
      const ch = h * (c * 0.18);
      b.addPipeSegment(-w * 0.5, ch, 0, w * 0.5, rise + ch, 0, 0.007, 5, 'chrome', 'detail');
    }
  } else if (mode === 'wrought_iron_picket_balcony_rail' || mode === 'hardwood_spindle_interior_rail') {
    const spindles = Math.max(4, Math.round(w * 6));
    b.addPipeSegment(-w * 0.5, h * 0.12, 0, w * 0.5, rise + h * 0.12, 0, 0.018, 6, postRole, 'detail');
    for (let s = 1; s < spindles; s++) {
      const t = s / spindles;
      const sx = -w * 0.5 + t * w;
      const sy = rise * t;
      b.addCylinder(sx, sy + h * 0.54, 0, 0.012, 0.012, h * 0.84, 6, 'y', postRole, 'detail');
    }
  } else {
    // industrial_yellow_safety_railing or sloped_stair_handrail_segment
    b.addPipeSegment(-w * 0.5, h * 0.54, 0, w * 0.5, rise + h * 0.54, 0, 0.02, 6, topRole, 'detail');
    b.addBox(0, rise * 0.5 + 0.07, 0, w, 0.12, 0.02, {
      materialRole: topRole,
      layer: 'detail',
      rotZDeg: (Math.atan2(rise, w) * 180) / Math.PI
    });
  }

  meta.snapAnchors.push(
    { id: 'rail_left_end', socketType: 'handrail_join', position: [-w * 0.5, 0, 0], normal: [-1, 0, 0] },
    { id: 'rail_right_end', socketType: 'handrail_join', position: [w * 0.5, rise, 0], normal: [1, 0, 0] },
    { id: 'rail_top_left', socketType: 'handrail_join', position: [-w * 0.5, h, 0], normal: [-1, 0, 0] },
    { id: 'rail_top_right', socketType: 'handrail_join', position: [w * 0.5, rise + h, 0], normal: [1, 0, 0] },
    { id: 'mount_base_center', socketType: 'deck_edge', position: [0, rise * 0.5, 0], normal: [0, 1, 0] }
  );
}

export function registerArchitectureStairsPlatformsRailingsFamilies() {
  registerObjectFamily({
    id: 'modular_staircases',
    categoryId: '31_architecture_structural',
    categories: ['31_architecture_structural', '29_residential_household'],
    subcategory: 'Staircases & Landings',
    subcategories: ['Staircases & Landings'],
    label: 'Modular Staircases & Landings',
    description: 'Straight industrial steel, residential hardwood, floating glass cantilever, L-shaped landing, U-shaped switchback, spiral metal, grand marble, and fire escape staircases with snapping endpoints.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing'],
    locationContext: 'both',
    architecturalStyle: 'modern',
    sizeClass: 'large',
    functionalRole: 'infrastructure',
    environmentTags: ['commercial', 'residential_interior', 'warehouse', 'atrium', 'mezzanine', 'lobby'],
    tags: ['staircase', 'stairs', 'landing', 'spiral', 'l_shaped', 'u_shaped', 'glass_stairs', 'fire_escape', 'snap'],
    materialSlots: ['primary', 'secondary', 'accent', 'frame', 'wood', 'stone', 'glass', 'chrome', 'brass', 'darkMetal', 'whiteTrim', 'safetyRed', 'warningYellow'],
    schema: [
      { group: 'Staircase Configuration', tab: 'structure' },
      {
        key: 'stairStyle',
        label: 'Staircase Style',
        type: 'select',
        tab: 'structure',
        default: 'straight_industrial_steel_stairs',
        options: [
          ['straight_industrial_steel_stairs', 'Straight Industrial Steel Staircase'],
          ['residential_hardwood_staircase', 'Residential Hardwood Staircase'],
          ['floating_glass_modern_stairs', 'Modern Floating Glass Staircase'],
          ['l_shaped_landing_staircase', 'L-Shaped Corner Landing Staircase'],
          ['u_shaped_switchback_staircase', 'U-Shaped Switchback Staircase'],
          ['spiral_metal_loft_staircase', 'Spiral Metal Loft Staircase'],
          ['grand_civic_marble_staircase', 'Grand Civic Marble Staircase'],
          ['exterior_steel_fire_escape_stairs', 'Exterior Steel Fire Escape Staircase']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.8, max: 4.2, step: 0.1, unit: 'm', default: 1.35 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 1.2, max: 5.2, step: 0.1, unit: 'm', default: 3.0 },
      { key: 'depth', label: 'Depth / Run', type: 'range', tab: 'structure', min: 1.4, max: 6.4, step: 0.1, unit: 'm', default: 3.6 },
      { key: 'stepCount', label: 'Step Count', type: 'range', tab: 'details', min: 6, max: 22, step: 1, unit: 'steps', default: 12 },
      {
        key: 'railSide',
        label: 'Handrail Side',
        type: 'select',
        tab: 'details',
        default: 'both',
        options: [
          ['both', 'Both Sides'],
          ['left', 'Left Side Only'],
          ['right', 'Right Side Only'],
          ['none', 'Open / No Rails']
        ]
      },
      { key: 'includeLanding', label: 'Include Top Landing', type: 'toggle', tab: 'details', default: true }
    ],
    presets: [
      { id: 'straight_steel_industrial', label: 'Straight Steel Industrial Stairs', locationContext: 'both', paletteFamily: 'industrial_alley', params: { stairStyle: 'straight_industrial_steel_stairs', width: 1.3, height: 3.0, depth: 3.8, stepCount: 12, railSide: 'both', includeLanding: true } },
      { id: 'wood_residential_riser', label: 'Residential Hardwood Staircase', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#7b4f2b', params: { stairStyle: 'residential_hardwood_staircase', width: 1.25, height: 2.9, depth: 3.6, stepCount: 12, railSide: 'both' } },
      { id: 'floating_modern_cantilever', label: 'Modern Floating Glass Staircase', locationContext: 'interior', paletteFamily: 'clean_medical_office', woodColor: '#8d5b32', params: { stairStyle: 'floating_glass_modern_stairs', width: 1.45, height: 3.1, depth: 3.8, stepCount: 12, railSide: 'both' } },
      { id: 'l_shaped_corner_landing', label: 'L-Shaped Corner Landing Stairs', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#80532e', params: { stairStyle: 'l_shaped_landing_staircase', width: 2.4, height: 3.2, depth: 2.8, stepCount: 12, railSide: 'both' } },
      { id: 'u_shaped_switchback_flight', label: 'U-Shaped Switchback Staircase', locationContext: 'both', paletteFamily: 'industrial_alley', params: { stairStyle: 'u_shaped_switchback_staircase', width: 2.6, height: 3.4, depth: 2.6, stepCount: 14, railSide: 'both' } },
      { id: 'spiral_helical_staircase', label: 'Spiral Metal Loft Staircase', locationContext: 'both', paletteFamily: 'modern_corporate', accentColor: '#2563a8', params: { stairStyle: 'spiral_metal_loft_staircase', width: 1.8, height: 3.2, depth: 1.8, stepCount: 12, railSide: 'both' } },
      { id: 'grand_marble_monumental', label: 'Grand Civic Marble Staircase', locationContext: 'interior', paletteFamily: 'clean_medical_office', stoneColor: '#dfe2e7', params: { stairStyle: 'grand_civic_marble_staircase', width: 3.2, height: 3.2, depth: 4.4, stepCount: 14, railSide: 'both' } },
      { id: 'concrete_fire_escape_stair', label: 'Exterior Steel Fire Escape Stairs', locationContext: 'exterior', paletteFamily: 'industrial_alley', params: { stairStyle: 'exterior_steel_fire_escape_stairs', width: 1.35, height: 3.4, depth: 3.8, stepCount: 12, railSide: 'both', includeLanding: true } }
    ],
    buildGeometry: aspBuildModularStaircases
  });

  registerObjectFamily({
    id: 'modular_platforms_mezzanines',
    categoryId: '31_architecture_structural',
    categories: ['31_architecture_structural', 'office_public_interiors'],
    subcategory: 'Platforms & Mezzanines',
    subcategories: ['Platforms & Mezzanines'],
    label: 'Modular Platforms & Mezzanine Decks',
    description: 'Steel I-beam mezzanines, concrete transit platforms, wood stage risers, glass atrium balconies, grate landings, tiered risers, octagonal decks, and corner junction hubs with snapping sockets.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing'],
    locationContext: 'both',
    architecturalStyle: 'modern',
    sizeClass: 'large',
    functionalRole: 'infrastructure',
    environmentTags: ['warehouse', 'atrium', 'mezzanine', 'subway_station', 'commercial', 'mall'],
    tags: ['platform', 'mezzanine', 'landing', 'stage', 'riser', 'balcony', 'junction', 'snap'],
    materialSlots: ['primary', 'frame', 'wood', 'concrete', 'stone', 'glass', 'chrome', 'brass', 'carpet', 'darkMetal', 'warningYellow', 'lampGlow'],
    schema: [
      { group: 'Platform Dimensions', tab: 'structure' },
      {
        key: 'platformStyle',
        label: 'Platform Type',
        type: 'select',
        tab: 'structure',
        default: 'steel_ibeam_mezzanine_platform',
        options: [
          ['steel_ibeam_mezzanine_platform', 'Steel I-Beam Mezzanine Platform'],
          ['concrete_transit_boarding_platform', 'Concrete Transit Boarding Platform'],
          ['wood_stage_riser_platform', 'Hardwood Stage & Presentation Riser'],
          ['glass_atrium_balcony_platform', 'Glass Atrium Balcony Platform'],
          ['industrial_grate_landing_pad', 'Industrial Steel Grate Landing Pad'],
          ['tiered_auditorium_riser_deck', 'Tiered Auditorium Riser Platform'],
          ['octagonal_lookout_platform', 'Octagonal Observation Lookout Deck'],
          ['catwalk_corner_junction_platform', 'Modular Corner Junction Platform']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 1.2, max: 6.0, step: 0.1, unit: 'm', default: 3.2 },
      { key: 'height', label: 'Elevation Height', type: 'range', tab: 'structure', min: 0.3, max: 4.2, step: 0.1, unit: 'm', default: 2.6 },
      { key: 'depth', label: 'Depth', type: 'range', tab: 'structure', min: 1.2, max: 6.0, step: 0.1, unit: 'm', default: 3.2 },
      { key: 'deckThickness', label: 'Deck Thickness', type: 'range', tab: 'details', min: 0.12, max: 0.45, step: 0.02, unit: 'm', default: 0.24 },
      { key: 'includeUnderBracing', label: 'Include Steel Cross Bracing', type: 'toggle', tab: 'details', default: true }
    ],
    presets: [
      { id: 'steel_mezzanine_deck', label: 'Steel I-Beam Mezzanine Platform', locationContext: 'interior', paletteFamily: 'industrial_alley', params: { platformStyle: 'steel_ibeam_mezzanine_platform', width: 3.6, height: 3.0, depth: 3.2 } },
      { id: 'concrete_loading_platform', label: 'Concrete Transit Boarding Platform', locationContext: 'both', paletteFamily: 'modern_corporate', params: { platformStyle: 'concrete_transit_boarding_platform', width: 4.4, height: 1.1, depth: 2.8 } },
      { id: 'wood_stage_riser_deck', label: 'Hardwood Stage & Presentation Riser', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#7a4d28', params: { platformStyle: 'wood_stage_riser_platform', width: 3.8, height: 0.6, depth: 2.6 } },
      { id: 'glass_atrium_mezzanine', label: 'Glass Atrium Balcony Platform', locationContext: 'interior', paletteFamily: 'clean_medical_office', glassColor: '#c9edff', params: { platformStyle: 'glass_atrium_balcony_platform', width: 3.2, height: 3.0, depth: 2.8 } },
      { id: 'grate_industrial_landing', label: 'Industrial Steel Grate Landing Pad', locationContext: 'both', paletteFamily: 'industrial_alley', params: { platformStyle: 'industrial_grate_landing_pad', width: 2.0, height: 2.6, depth: 2.0 } },
      { id: 'tiered_amphitheater_riser', label: 'Tiered Auditorium Riser Platform', locationContext: 'interior', paletteFamily: 'modern_corporate', carpetColor: '#3a4966', params: { platformStyle: 'tiered_auditorium_riser_deck', width: 4.2, height: 1.2, depth: 3.4 } },
      { id: 'octagonal_observation_deck', label: 'Octagonal Observation Lookout Deck', locationContext: 'both', paletteFamily: 'modern_corporate', woodColor: '#875731', params: { platformStyle: 'octagonal_lookout_platform', width: 3.4, height: 2.8, depth: 3.4 } },
      { id: 'modular_corner_junction_pad', label: 'Modular Corner Junction Platform', locationContext: 'both', paletteFamily: 'industrial_alley', params: { platformStyle: 'catwalk_corner_junction_platform', width: 2.2, height: 2.8, depth: 2.2 } }
    ],
    buildGeometry: aspBuildModularPlatformsMezzanines
  });

  registerObjectFamily({
    id: 'architectural_railings_guards',
    categoryId: '31_architecture_structural',
    categories: ['31_architecture_structural', '04_street_furniture'],
    subcategory: 'Railings & Guardrails',
    subcategories: ['Railings & Guardrails'],
    label: 'Architectural Railings & Safety Guardrails',
    description: 'Safety yellow rails, frameless glass balustrades, stainless cable rails, wrought-iron balcony rails, hardwood spindles, sloped stair rails, corner returns, and swing gates.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing', 'surface_placed'],
    locationContext: 'both',
    architecturalStyle: 'modern',
    sizeClass: 'medium',
    functionalRole: 'safety',
    environmentTags: ['atrium', 'mezzanine', 'warehouse', 'mall', 'commercial', 'residential_interior'],
    tags: ['railing', 'guardrail', 'balustrade', 'glass_rail', 'handrail', 'safety_gate', 'snap'],
    materialSlots: ['wood', 'glass', 'chrome', 'darkMetal', 'safetyRed', 'warningYellow'],
    schema: [
      { group: 'Railing Geometry', tab: 'structure' },
      {
        key: 'railingStyle',
        label: 'Railing Style',
        type: 'select',
        tab: 'structure',
        default: 'industrial_yellow_safety_railing',
        options: [
          ['industrial_yellow_safety_railing', 'Industrial Safety Yellow Railing'],
          ['frameless_glass_mall_balustrade', 'Frameless Glass Mall Balustrade'],
          ['stainless_cable_modern_railing', 'Stainless Cable Modern Railing'],
          ['wrought_iron_picket_balcony_rail', 'Wrought-Iron Picket Balcony Railing'],
          ['hardwood_spindle_interior_rail', 'Hardwood Spindle Interior Rail'],
          ['sloped_stair_handrail_segment', 'Sloped Stair Handrail Segment'],
          ['corner_90_mezzanine_guardrail', '90-Degree Corner Return Guardrail'],
          ['industrial_swing_safety_gate', 'Industrial Self-Closing Safety Gate']
        ]
      },
      { key: 'width', label: 'Run Length', type: 'range', tab: 'structure', min: 0.8, max: 4.8, step: 0.1, unit: 'm', default: 2.0 },
      { key: 'height', label: 'Rail Height', type: 'range', tab: 'structure', min: 0.75, max: 1.45, step: 0.05, unit: 'm', default: 1.05 },
      { key: 'depth', label: 'Return Depth', type: 'range', tab: 'structure', min: 0.08, max: 1.6, step: 0.05, unit: 'm', default: 0.18 },
      { key: 'slopeRise', label: 'Slope Rise', type: 'range', tab: 'details', min: 0.0, max: 2.4, step: 0.1, unit: 'm', default: 0.0 },
      { key: 'postCount', label: 'Post Count', type: 'range', tab: 'details', min: 2, max: 8, step: 1, unit: 'posts', default: 3 }
    ],
    presets: [
      { id: 'industrial_safety_yellow_rail', label: 'Industrial Safety Yellow Railing', attachmentProfile: 'ground_standing', locationContext: 'both', paletteFamily: 'industrial_alley', params: { railingStyle: 'industrial_yellow_safety_railing', width: 2.2, height: 1.08, depth: 0.16, slopeRise: 0 } },
      { id: 'frameless_glass_balustrade', label: 'Frameless Glass Mall Balustrade', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'clean_medical_office', glassColor: '#cceeff', params: { railingStyle: 'frameless_glass_mall_balustrade', width: 2.4, height: 1.08, depth: 0.14, slopeRise: 0 } },
      { id: 'horizontal_cable_modern_rail', label: 'Stainless Cable Modern Railing', attachmentProfile: 'ground_standing', locationContext: 'both', paletteFamily: 'modern_corporate', params: { railingStyle: 'stainless_cable_modern_railing', width: 2.2, height: 1.05, depth: 0.14, slopeRise: 0 } },
      { id: 'ornate_wrought_iron_balcony', label: 'Wrought-Iron Picket Balcony Railing', attachmentProfile: 'ground_standing', locationContext: 'both', paletteFamily: 'modern_corporate', params: { railingStyle: 'wrought_iron_picket_balcony_rail', width: 2.2, height: 1.08, depth: 0.14, slopeRise: 0 } },
      { id: 'hardwood_spindle_balustrade', label: 'Hardwood Spindle Interior Rail', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#7d502a', params: { railingStyle: 'hardwood_spindle_interior_rail', width: 2.0, height: 1.02, depth: 0.16, slopeRise: 0 } },
      { id: 'sloped_stair_handrail_run', label: 'Sloped Stair Handrail Segment', attachmentProfile: 'surface_placed', locationContext: 'both', paletteFamily: 'modern_corporate', params: { railingStyle: 'sloped_stair_handrail_segment', width: 2.4, height: 1.0, depth: 0.14, slopeRise: 1.4 } },
      { id: 'corner_90_return_guardrail', label: '90-Degree Corner Return Guardrail', attachmentProfile: 'surface_placed', locationContext: 'both', paletteFamily: 'industrial_alley', params: { railingStyle: 'corner_90_mezzanine_guardrail', width: 1.6, height: 1.08, depth: 1.4, slopeRise: 0 } },
      { id: 'safety_swing_access_gate', label: 'Industrial Self-Closing Safety Gate', attachmentProfile: 'surface_placed', locationContext: 'both', paletteFamily: 'industrial_alley', params: { railingStyle: 'industrial_swing_safety_gate', width: 1.2, height: 1.08, depth: 0.22, slopeRise: 0 } }
    ],
    buildGeometry: aspBuildArchitecturalRailingsGuards
  });
}

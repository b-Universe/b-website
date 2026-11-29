import { clamp } from '../utils.js';
import { registerObjectFamily } from '../core/registry.js';
import { objCreateScreenPlane, objCreateSignPlane } from '../geometry/primitives.js';

function srcAddBall(b, cx, cy, cz, r, role = 'accent', bandRole = null) {
  b.addCylinder(cx, cy, cz, r * 0.72, r * 0.72, r * 1.48, 10, 'y', role, 'detail');
  b.addCylinder(cx, cy, cz, r * 0.92, r * 0.92, r * 0.95, 10, 'x', role, 'detail');
  if (bandRole) {
    b.addPrismRing(cx, cy, cz, r * 0.96, r * 0.88, 0.012, 10, 'y', bandRole, 'detail');
  }
}

function srcBuildSportsBallsRacksGoals(group, cfg, b, mats, meta) {
  const mode = cfg.sportsGearStyle || 'rolling_ball_cage_rack';
  const w = clamp(cfg.width || 1.18, 0.48, 3.0);
  const h = clamp(cfg.height || 1.24, 0.24, 3.15);
  const d = clamp(cfg.depth || 0.78, 0.28, 1.85);
  const lit = cfg.lampLit !== false;
  meta.interaction = { interactable: true, actionType: 'interact_sports_gear' };

  if (mode === 'rolling_ball_cage_rack') {
    b.addCasterWheels(0, 0, w * 0.86, d * 0.78, 0.042, 'rubber', 'darkMetal', 0);
    b.addSupportLegs(0, 0.08, h * 0.92, w * 0.9, d * 0.84, 0.026, 'chrome', 0);
    for (const [ty, role] of [[0.28, 'safetyRed'], [0.64, 'whiteTrim'], [1.0, 'warningYellow']]) {
      b.addBox(0, ty, 0, w * 0.9, 0.022, d * 0.82, { materialRole: 'chrome', layer: 'body' });
      for (let i = -1; i <= 1; i++) {
        srcAddBall(b, i * (w * 0.28), ty + 0.12, 0, 0.11, role, 'darkMetal');
      }
    }
    return;
  }

  if (mode === 'football_tee_bowling_return') {
    b.addBox(-w * 0.28, 0.02, 0, 0.34, 0.024, 0.28, { materialRole: 'signalGreen', layer: 'body' });
    b.addCylinder(-w * 0.28, 0.055, 0, 0.028, 0.042, 0.055, 8, 'y', 'warningYellow', 'detail');
    b.addCylinder(-w * 0.28, 0.14, 0, 0.065, 0.085, 0.26, 10, 'y', 'wood', 'detail');
    b.addBox(-w * 0.28, 0.15, 0.075, 0.02, 0.08, 0.014, { materialRole: 'whiteTrim', layer: 'detail' });
    // Bowling ball return right
    b.addBox(w * 0.22, 0.28, 0, 0.42, 0.52, 0.78, { materialRole: 'darkMetal', layer: 'body' });
    b.addCylinder(w * 0.22, 0.62, -0.16, 0.11, 0.11, 0.22, 12, 'y', 'accent', 'detail');
    b.addCylinder(w * 0.22, 0.62, 0.14, 0.11, 0.11, 0.22, 12, 'y', 'safetyRed', 'detail');
    return;
  }

  if (mode === 'pro_golf_bag_clubs') {
    b.addCylinder(0, 0.44, 0, 0.15, 0.16, 0.86, 12, 'y', 'primary', 'body');
    b.addBox(0, 0.34, 0.16, 0.18, 0.42, 0.1, { materialRole: 'accent', layer: 'detail' });
    b.addPipeSegment(-0.11, 0.56, -0.1, -0.24, 0, -0.34, 0.012, 6, 'darkMetal', 'detail');
    b.addPipeSegment(0.11, 0.56, -0.1, 0.24, 0, -0.34, 0.012, 6, 'darkMetal', 'detail');
    // Sticking out golf shafts + club heads
    for (let i = -2; i <= 2; i++) {
      b.addPipeSegment(i * 0.036, 0.82, -0.02, i * 0.055, 1.18 + (i % 2) * 0.06, -0.05, 0.008, 6, 'chrome', 'detail');
      b.addBox(i * 0.055 + 0.02, 1.2 + (i % 2) * 0.06, -0.05, 0.065, 0.038, 0.045, { materialRole: i === 0 ? 'safetyRed' : 'darkMetal', layer: 'detail' });
    }
    return;
  }

  if (mode === 'bats_rackets_hockey_rack') {
    b.addSupportLegs(0, 0, 0.82, w * 0.9, d * 0.72, 0.034, 'wood', 0);
    b.addBox(0, 0.08, 0, w * 0.94, 0.032, d * 0.78, { materialRole: 'wood', layer: 'body' });
    b.addBox(0, 0.82, 0, w * 0.94, 0.032, d * 0.54, { materialRole: 'wood', layer: 'body' });
    // Baseball bats + tennis rackets + hockey stick
    b.addCylinder(-w * 0.34, 0.52, 0.06, 0.032, 0.016, 0.84, 8, 'y', 'wood', 'detail');
    b.addCylinder(-w * 0.22, 0.52, 0.06, 0.03, 0.015, 0.82, 8, 'y', 'chrome', 'detail');
    b.addCylinder(0.02, 0.42, 0, 0.012, 0.012, 0.42, 6, 'y', 'darkMetal', 'detail');
    b.addPrismRing(0.02, 0.74, 0, 0.14, 0.12, 0.018, 12, 'z', 'warningYellow', 'detail');
    b.addBox(w * 0.3, 0.68, 0, 0.024, 1.22, 0.03, { materialRole: 'darkMetal', layer: 'detail' });
    b.addBox(w * 0.36, 0.09, 0.02, 0.18, 0.055, 0.024, { materialRole: 'safetyRed', layer: 'detail' });
    return;
  }

  if (mode === 'portable_driveway_hoop') {
    b.addChamferBox(0, 0.11, -d * 0.24, w * 0.76, 0.22, d * 0.54, 0.03, { materialRole: 'darkMetal', layer: 'body' });
    b.addCylinder(0, 1.48, -d * 0.22, 0.048, 0.055, 2.58, 10, 'y', 'darkMetal', 'body');
    b.addPipeSegment(0, 2.55, -d * 0.22, 0, 2.66, d * 0.08, 0.038, 8, 'darkMetal', 'body');
    b.addBox(0, 2.68, d * 0.1, w, 0.78, 0.032, { materialRole: 'glass', layer: 'detail' });
    b.addBox(0, 2.68, d * 0.118, w * 0.96, 0.74, 0.016, { materialRole: 'whiteTrim', layer: 'detail' });
    b.addPrismRing(0, 2.46, d * 0.34, 0.23, 0.205, 0.025, 14, 'y', 'safetyRed', 'detail');
    b.addCylinder(0, 2.28, d * 0.34, 0.2, 0.13, 0.34, 10, 'y', 'whiteTrim', 'detail');
    return;
  }

  if (mode === 'wall_mounted_basketball_hoop') {
    b.addBox(0, 0, 0.14, 0.24, 0.28, 0.28, { materialRole: 'darkMetal', layer: 'body' });
    b.addBox(0, 0.12, 0.3, w, h * 0.85, 0.032, { materialRole: 'glass', layer: 'detail' });
    b.addBox(0, -0.08, 0.54, 0.24, 0.02, 0.44, { materialRole: 'safetyRed', layer: 'detail' });
    b.addPrismRing(0, -0.08, 0.54, 0.23, 0.205, 0.024, 14, 'y', 'safetyRed', 'detail');
    b.addCylinder(0, -0.26, 0.54, 0.19, 0.12, 0.34, 10, 'y', 'whiteTrim', 'detail');
    return;
  }

  if (mode === 'soccer_hockey_goal_net') {
    const gw = w;
    const gh = h;
    const gd = d;
    b.addPipeSegment(-gw * 0.5, 0, gd * 0.4, -gw * 0.5, gh, gd * 0.4, 0.035, 8, 'whiteTrim', 'body');
    b.addPipeSegment(gw * 0.5, 0, gd * 0.4, gw * 0.5, gh, gd * 0.4, 0.035, 8, 'whiteTrim', 'body');
    b.addPipeSegment(-gw * 0.5, gh, gd * 0.4, gw * 0.5, gh, gd * 0.4, 0.035, 8, 'whiteTrim', 'body');
    b.addPipeSegment(-gw * 0.5, 0, gd * 0.4, -gw * 0.5, 0, -gd * 0.45, 0.028, 8, 'whiteTrim', 'body');
    b.addPipeSegment(gw * 0.5, 0, gd * 0.4, gw * 0.5, 0, -gd * 0.45, 0.028, 8, 'whiteTrim', 'body');
    b.addPipeSegment(-gw * 0.5, 0, -gd * 0.45, gw * 0.5, 0, -gd * 0.45, 0.028, 8, 'whiteTrim', 'body');
    b.addBox(0, gh * 0.5, -gd * 0.42, gw * 0.96, gh * 0.94, 0.02, { materialRole: 'glass', layer: 'detail' });
    srcAddBall(b, 0.16, 0.11, gd * 0.12, 0.11, 'whiteTrim', 'darkMetal');
    return;
  }

  // cornhole_boards_putting_green
  b.addBox(-w * 0.32, 0.14, 0, 0.62, 0.03, 1.18, { materialRole: 'wood', layer: 'body', rotXDeg: 10 });
  b.addCylinder(-w * 0.32, 0.18, -0.34, 0.08, 0.08, 0.035, 12, 'y', 'darkMetal', 'detail');
  b.addBox(w * 0.22, 0.012, 0, 0.68, 0.024, 1.72, { materialRole: 'signalGreen', layer: 'body' });
  b.addCylinder(w * 0.22, 0.025, -0.62, 0.055, 0.055, 0.012, 12, 'y', 'whiteTrim', 'detail');
  b.addCylinder(w * 0.22, 0.38, -0.62, 0.008, 0.008, 0.72, 6, 'y', 'warningYellow', 'detail');
  b.addBox(w * 0.28, 0.66, -0.62, 0.14, 0.09, 0.01, { materialRole: 'safetyRed', layer: 'detail' });
  if (lit) {
    meta.snapAnchors.push({ id: 'putting_cup', position: [w * 0.22, 0.03, -0.62], normal: [0, 1, 0] });
  }
}

function srcBuildActionOutdoorCampingSports(group, cfg, b, mats, meta) {
  const mode = cfg.outdoorActionStyle || 'skateboard_longboard_rack';
  const w = clamp(cfg.width || 1.24, 0.55, 2.9);
  const h = clamp(cfg.height || 1.18, 0.36, 1.95);
  const d = clamp(cfg.depth || 0.88, 0.42, 2.25);
  const lit = cfg.lampLit !== false;
  meta.interaction = { interactable: true, actionType: 'gear_up_outdoor' };

  if (mode === 'skateboard_longboard_rack') {
    b.addBox(0, 0.03, 0, w, 0.06, d * 0.72, { materialRole: 'wood', layer: 'body' });
    b.addSupportLegs(0, 0.06, 0.72, w * 0.9, d * 0.56, 0.032, 'wood', 0);
    // Skateboard + longboard + scooter
    b.addBox(-w * 0.28, 0.46, 0, 0.2, 0.78, 0.022, { materialRole: 'safetyRed', layer: 'detail', rotXDeg: 14 });
    b.addCylinder(-w * 0.28, 0.24, 0.08, 0.028, 0.028, 0.16, 8, 'x', 'warningYellow', 'detail');
    b.addBox(0.0, 0.52, 0, 0.24, 0.98, 0.022, { materialRole: 'wood', layer: 'detail', rotXDeg: 14 });
    b.addBox(w * 0.3, 0.1, 0, 0.12, 0.025, 0.48, { materialRole: 'darkMetal', layer: 'body' });
    b.addCylinder(w * 0.3, 0.46, 0.2, 0.016, 0.018, 0.72, 8, 'y', 'chrome', 'detail');
    b.addBox(w * 0.3, 0.82, 0.2, 0.34, 0.028, 0.032, { materialRole: 'accent', layer: 'detail' });
    return;
  }

  if (mode === 'surfboard_paddleboard_stand') {
    b.addBox(-w * 0.32, 0.56, 0, 0.05, 1.12, d * 0.76, { materialRole: 'wood', layer: 'body' });
    b.addBox(w * 0.32, 0.56, 0, 0.05, 1.12, d * 0.76, { materialRole: 'wood', layer: 'body' });
    b.addBox(0, 0.74, -0.08, w * 0.28, 1.48, 0.045, { materialRole: 'accent', layer: 'body', rotXDeg: 12 });
    b.addBox(0, 0.74, -0.055, 0.06, 1.44, 0.015, { materialRole: 'whiteTrim', layer: 'detail', rotXDeg: 12 });
    b.addPipeSegment(w * 0.42, 0.04, 0.12, w * 0.42, 1.48, -0.04, 0.014, 7, 'wood', 'detail');
    return;
  }

  if (mode === 'recreation_kayak_canoe_paddle') {
    b.addBox(-w * 0.26, 0.18, 0, 0.06, 0.36, 0.54, { materialRole: 'darkMetal', layer: 'body' });
    b.addBox(w * 0.26, 0.18, 0, 0.06, 0.36, 0.54, { materialRole: 'darkMetal', layer: 'body' });
    b.addCylinder(0, 0.36, 0, 0.26, 0.26, w * 0.62, 10, 'x', 'warningYellow', 'body');
    b.addCone(w * 0.42, 0.36, 0, 0.26, w * 0.26, 10, 'warningYellow', 'body', 'x');
    b.addCone(-w * 0.42, 0.36, 0, 0.26, -w * 0.26, 10, 'warningYellow', 'body', 'x');
    b.addCylinder(0, 0.5, 0, 0.2, 0.2, 0.05, 10, 'y', 'darkMetal', 'detail');
    b.addPipeSegment(-w * 0.46, 0.54, 0.22, w * 0.46, 0.58, 0.22, 0.014, 7, 'chrome', 'detail');
    b.addBox(-w * 0.46, 0.54, 0.22, 0.28, 0.14, 0.014, { materialRole: 'accent', layer: 'detail' });
    b.addBox(w * 0.46, 0.58, 0.22, 0.28, 0.14, 0.014, { materialRole: 'accent', layer: 'detail' });
    return;
  }

  if (mode === 'skis_snowboard_sled_rack') {
    b.addBox(0, 0.04, 0, w, 0.08, d * 0.72, { materialRole: 'wood', layer: 'body' });
    b.addBox(-w * 0.34, 0.84, 0, 0.11, 1.56, 0.02, { materialRole: 'safetyRed', layer: 'detail', rotXDeg: 8 });
    b.addBox(-w * 0.2, 0.84, 0, 0.11, 1.56, 0.02, { materialRole: 'safetyRed', layer: 'detail', rotXDeg: 8 });
    b.addBox(0.06, 0.82, 0, 0.28, 1.48, 0.022, { materialRole: 'accent', layer: 'detail', rotXDeg: 8 });
    b.addBox(w * 0.34, 0.54, 0, 0.36, 0.96, 0.026, { materialRole: 'safetyRed', layer: 'detail', rotXDeg: 10 });
    return;
  }

  if (mode === 'scuba_tank_fins_life_vest') {
    b.addCylinder(-w * 0.24, 0.38, 0, 0.11, 0.11, 0.72, 12, 'y', 'warningYellow', 'body');
    b.addCylinder(-w * 0.24, 0.76, 0, 0.032, 0.038, 0.1, 8, 'y', 'chrome', 'detail');
    b.addBox(0.08, 0.03, 0.08, 0.16, 0.035, 0.56, { materialRole: 'accent', layer: 'detail', rotYDeg: -14 });
    b.addBox(0.28, 0.03, 0.08, 0.16, 0.035, 0.56, { materialRole: 'accent', layer: 'detail', rotYDeg: 14 });
    b.addChamferBox(w * 0.22, 0.36, -0.18, 0.42, 0.48, 0.14, 0.03, { materialRole: 'safetyRed', layer: 'body' });
    return;
  }

  if (mode === 'pitched_dome_camping_tent') {
    b.addTrapezoidBox(0, h * 0.45, 0, w, d, w * 0.46, d * 0.46, h * 0.9, { materialRole: 'accent', layer: 'body' });
    b.addTrapezoidBox(0, h * 0.78, 0, w * 0.68, d * 0.68, w * 0.24, d * 0.24, h * 0.34, { materialRole: 'warningYellow', layer: 'detail' });
    b.addBox(0, h * 0.34, d * 0.38, w * 0.44, h * 0.58, 0.04, { materialRole: 'darkMetal', layer: 'detail' });
    // Rolled sleeping bag + camp lantern
    b.addCylinder(-w * 0.42, 0.12, d * 0.36, 0.11, 0.11, 0.46, 10, 'z', 'safetyRed', 'detail');
    b.addCylinder(w * 0.44, 0.14, d * 0.36, 0.068, 0.08, 0.26, 10, 'y', lit ? 'lampGlow' : 'glass', 'detail');
    if (lit) {
      meta.lightSources.push({ id: 'camp_lantern_glow', type: 'point', positionMeters: [w * 0.44, 0.32, d * 0.36], color: '#ffdf9e', intensity: 1.3, rangeMeters: 3.4, enabled: true });
    }
    return;
  }

  if (mode === 'fishing_rods_tackle_cooler_chair') {
    b.addChamferBox(-w * 0.26, 0.2, 0, 0.52, 0.38, 0.34, 0.02, { materialRole: 'accent', layer: 'body' });
    b.addBox(-w * 0.26, 0.39, 0, 0.54, 0.04, 0.36, { materialRole: 'whiteTrim', layer: 'detail' });
    b.addBox(-w * 0.26, 0.52, 0, 0.36, 0.2, 0.2, { materialRole: 'signalGreen', layer: 'body' });
    // Folding camp chair + upright fishing rod
    b.addBox(w * 0.26, 0.42, 0, 0.52, 0.05, 0.48, { materialRole: 'safetyRed', layer: 'body' });
    b.addBox(w * 0.26, 0.68, -0.22, 0.52, 0.48, 0.045, { materialRole: 'safetyRed', layer: 'body' });
    b.addSupportLegs(w * 0.26, 0, 0.42, 0.44, 0.42, 0.022, 'darkMetal', 0);
    b.addPipeSegment(w * 0.46, 0.12, 0.12, w * 0.48, 1.56, -0.18, 0.01, 6, 'wood', 'detail');
    return;
  }

  // archery_bow_quiver_straw_target
  b.addPipeSegment(-0.34, 0, 0.22, 0, 1.48, -0.1, 0.024, 7, 'wood', 'body');
  b.addPipeSegment(0.34, 0, 0.22, 0, 1.48, -0.1, 0.024, 7, 'wood', 'body');
  b.addCylinder(0, 0.96, 0.06, 0.42, 0.42, 0.16, 16, 'z', 'warningYellow', 'body');
  b.addCylinder(0, 0.96, 0.145, 0.3, 0.3, 0.016, 16, 'z', 'accent', 'detail');
  b.addCylinder(0, 0.96, 0.155, 0.15, 0.15, 0.016, 14, 'z', 'safetyRed', 'detail');
  b.addPipeSegment(0.05, 0.98, 0.16, 0.14, 1.06, 0.44, 0.008, 5, 'wood', 'detail');
}

function srcBuildSidelineGearToolsClutter(group, cfg, b, mats, meta) {
  const mode = cfg.gearToolsStyle || 'red_toolbox_power_tools';
  const w = clamp(cfg.width || 0.72, 0.28, 2.2);
  const h = clamp(cfg.height || 0.44, 0.16, 1.95);
  const d = clamp(cfg.depth || 0.46, 0.22, 1.25);
  const lit = cfg.lampLit !== false;
  meta.interaction = { interactable: true, actionType: 'grab_gear_or_tool' };

  if (mode === 'football_helmet_pads_boxing') {
    b.addBox(0, 0.025, 0, 0.44, 0.05, 0.44, { materialRole: 'darkMetal', layer: 'body' });
    b.addCylinder(0, 0.68, 0, 0.026, 0.032, 1.32, 8, 'y', 'chrome', 'body');
    b.addChamferBox(0, 0.96, 0, 0.56, 0.22, 0.28, 0.04, { materialRole: 'whiteTrim', layer: 'body' });
    b.addCylinder(0, 1.26, 0, 0.15, 0.15, 0.24, 12, 'y', 'accent', 'body');
    b.addBox(0, 1.24, 0.15, 0.18, 0.12, 0.06, { materialRole: 'chrome', layer: 'detail' });
    b.addCylinder(-0.22, 0.14, 0.12, 0.08, 0.08, 0.18, 10, 'y', 'safetyRed', 'detail');
    return;
  }

  if (mode === 'sideline_beverage_cooler_cones') {
    b.addBox(-w * 0.2, 0.24, 0, 0.44, 0.48, 0.44, { materialRole: 'darkMetal', layer: 'body' });
    b.addCylinder(-w * 0.2, 0.74, 0, 0.19, 0.18, 0.52, 14, 'y', 'warningYellow', 'body');
    b.addCylinder(-w * 0.2, 1.02, 0, 0.2, 0.2, 0.05, 14, 'y', 'whiteTrim', 'detail');
    b.addBox(-w * 0.2, 0.58, 0.19, 0.04, 0.05, 0.05, { materialRole: 'whiteTrim', layer: 'detail' });
    for (let i = 0; i < 3; i++) {
      b.addBox(w * 0.28, 0.015, -0.2 + i * 0.22, 0.2, 0.024, 0.2, { materialRole: 'safetyRed', layer: 'body' });
      b.addCone(w * 0.28, 0.16, -0.2 + i * 0.22, 0.08, 0.28, 8, 'safetyRed', 'detail');
    }
    return;
  }

  if (mode === 'stadium_scoreboard_bleacher') {
    b.addSupportLegs(-w * 0.18, 0, 0.56, w * 0.56, d * 0.88, 0.032, 'chrome', 0);
    for (let t = 0; t < 3; t++) {
      b.addBox(-w * 0.18, 0.36 + t * 0.18, d * 0.26 - t * 0.28, w * 0.62, 0.036, 0.22, { materialRole: 'chrome', layer: 'body' });
    }
    const sx = w * 0.34;
    b.addCylinder(sx, 0.88, 0, 0.04, 0.04, 1.76, 8, 'y', 'darkMetal', 'body');
    b.addBox(sx, 1.64, 0, 0.84, 0.54, 0.14, { materialRole: 'darkMetal', layer: 'body' });
    objCreateScreenPlane(group, 'scoreboard_neon', 0.74, 0.44, '#ff7733', cfg.condition, cfg.seed, { x: sx, y: 1.64, z: 0.074 });
    return;
  }

  if (mode === 'red_toolbox_power_tools') {
    b.addBox(-w * 0.2, 0.12, 0, 0.44, 0.22, 0.24, { materialRole: 'safetyRed', layer: 'body' });
    b.addBox(-w * 0.2, 0.25, 0, 0.24, 0.035, 0.035, { materialRole: 'chrome', layer: 'detail' });
    // Cordless drill + hammer + tape measure right
    b.addBox(w * 0.24, 0.14, 0.06, 0.18, 0.06, 0.06, { materialRole: 'warningYellow', layer: 'body' });
    b.addBox(w * 0.21, 0.065, 0.06, 0.045, 0.11, 0.055, { materialRole: 'darkMetal', layer: 'body' });
    b.addBox(w * 0.22, 0.015, -0.1, 0.28, 0.024, 0.035, { materialRole: 'wood', layer: 'detail' });
    b.addBox(w * 0.33, 0.02, -0.1, 0.04, 0.04, 0.09, { materialRole: 'chrome', layer: 'detail' });
    return;
  }

  if (mode === 'paint_cans_roller_duct_tape') {
    b.addCylinder(-w * 0.26, 0.1, 0, 0.09, 0.09, 0.2, 12, 'y', 'chrome', 'body');
    b.addCylinder(0, 0.1, -0.08, 0.09, 0.09, 0.2, 12, 'y', 'accent', 'body');
    b.addBox(w * 0.24, 0.02, 0.04, 0.24, 0.038, 0.32, { materialRole: 'darkMetal', layer: 'body' });
    b.addCylinder(w * 0.24, 0.055, 0, 0.028, 0.028, 0.2, 10, 'x', 'whiteTrim', 'detail');
    b.addPrismRing(-w * 0.12, 0.025, 0.16, 0.065, 0.038, 0.048, 12, 'y', 'chrome', 'detail');
    return;
  }

  if (mode === 'garage_car_jack_spare_tire') {
    b.addBox(-w * 0.26, 0.08, 0, 0.24, 0.14, 0.56, { materialRole: 'safetyRed', layer: 'body' });
    b.addPipeSegment(-w * 0.26, 0.14, -0.22, -w * 0.26, 0.86, -0.46, 0.016, 7, 'chrome', 'detail');
    // Spare tire + cord reel
    b.addPrismRing(w * 0.22, 0.32, 0, 0.32, 0.17, 0.22, 14, 'z', 'rubber', 'body');
    b.addCylinder(w * 0.22, 0.32, 0, 0.17, 0.17, 0.14, 12, 'z', 'chrome', 'detail');
    b.addCylinder(0.02, 0.18, 0.22, 0.12, 0.12, 0.1, 10, 'z', 'warningYellow', 'detail');
    return;
  }

  if (mode === 'coat_hat_tree_umbrella') {
    b.addCylinder(0, 0.025, 0, 0.22, 0.26, 0.05, 10, 'y', 'wood', 'body');
    b.addCylinder(0, 0.88, 0, 0.028, 0.04, 1.72, 10, 'y', 'wood', 'body');
    // Cowboy hat brim & baseball cap on pegs
    b.addCylinder(-0.14, 1.62, 0.06, 0.14, 0.14, 0.02, 12, 'y', 'secondary', 'detail');
    b.addCylinder(-0.14, 1.67, 0.06, 0.075, 0.088, 0.085, 10, 'y', 'secondary', 'detail');
    b.addCylinder(0.14, 1.48, 0.08, 0.085, 0.085, 0.09, 10, 'y', 'safetyRed', 'detail');
    // Open canopy umbrella resting beside stand
    b.addCylinder(0.28, 0.36, 0.18, 0.01, 0.01, 0.72, 6, 'y', 'darkMetal', 'detail');
    b.addCone(0.28, 0.64, 0.18, 0.36, 0.18, 12, 'accent', 'body');
    return;
  }

  // lunchbox_thermos_purse_clutter (surface_placed)
  b.addChamferBox(-w * 0.24, 0.1, 0, 0.24, 0.18, 0.16, 0.02, { materialRole: 'safetyRed', layer: 'body' });
  b.addCylinder(-0.02, 0.14, -0.02, 0.042, 0.044, 0.28, 10, 'y', 'chrome', 'detail');
  b.addChamferBox(w * 0.24, 0.12, 0.02, 0.26, 0.22, 0.12, 0.018, { materialRole: 'wood', layer: 'body' });
  if (lit) {
    objCreateSignPlane(group, 'Lunch', 0.14, 0.08, '#ffffff', '#b82525', { x: -w * 0.24, y: 0.1, z: 0.085 });
  }
}

function srcBuildPetAndKidItems(group, cfg, b, mats, meta) {
  const mode = cfg.petKidStyle || 'multi_tier_cat_tree';
  const w = clamp(cfg.width || 0.88, 0.36, 1.65);
  const h = clamp(cfg.height || 1.38, 0.26, 1.75);
  const d = clamp(cfg.depth || 0.68, 0.32, 1.25);
  meta.interaction = { interactable: true, actionType: 'interact_pet_or_toy' };

  if (mode === 'multi_tier_cat_tree') {
    b.addBox(0, 0.025, 0, w * 0.86, 0.05, d * 0.84, { materialRole: 'carpet', layer: 'body' });
    b.addCylinder(-w * 0.22, 0.3425, 0, 0.055, 0.055, 0.595, 10, 'y', 'secondary', 'body');
    b.addCylinder(w * 0.22, 0.3425, 0.1, 0.055, 0.055, 0.595, 10, 'y', 'secondary', 'body');
    b.addPipeSegment(0, 0.045, d * 0.34, 0, 0.645, d * 0.12, 0.065, 6, 'secondary', 'detail');
    b.addBox(0, 0.6575, 0, w * 0.72, 0.045, d * 0.64, { materialRole: 'carpet', layer: 'body' });
    b.addBox(-w * 0.16, 0.845, -0.06, 0.34, 0.34, 0.34, { materialRole: 'carpet', layer: 'body' });
    b.addBox(-w * 0.16, 1.022, -0.06, 0.36, 0.025, 0.36, { materialRole: 'carpet', layer: 'detail' });
    b.addCylinder(-w * 0.16, 0.845, 0.112, 0.1, 0.1, 0.022, 12, 'z', 'darkMetal', 'detail');
    b.addCylinder(w * 0.2, 1.0, 0.08, 0.052, 0.052, 0.65, 10, 'y', 'secondary', 'body');
    b.addCylinder(w * 0.2, 1.365, 0.08, 0.2, 0.18, 0.09, 12, 'y', 'carpet', 'detail');
    b.addPipeSegment(w * 0.04, 1.33, 0.16, w * 0.04, 1.12, 0.16, 0.008, 6, 'secondary', 'detail');
    b.addCylinder(w * 0.04, 1.09, 0.16, 0.028, 0.028, 0.045, 8, 'y', 'safetyRed', 'detail');
    return;
  }

  if (mode === 'wire_dog_crate_pet_bed') {
    b.addBox(-w * 0.22, 0.34, 0, w * 0.54, 0.64, d * 0.84, { materialRole: 'glass', layer: 'detail' });
    b.addBox(-w * 0.22, 0.03, 0, w * 0.56, 0.04, d * 0.86, { materialRole: 'darkMetal', layer: 'body' });
    b.addBox(-w * 0.22, 0.66, 0, w * 0.56, 0.025, d * 0.86, { materialRole: 'darkMetal', layer: 'detail' });
    // Plush bolster dog bed right
    b.addCylinder(w * 0.3, 0.07, 0.06, 0.26, 0.28, 0.14, 12, 'y', 'upholstery', 'body');
    b.addBox(w * 0.3, 0.09, 0.08, 0.14, 0.035, 0.045, { materialRole: 'whiteTrim', layer: 'detail', rotYDeg: 22 });
    return;
  }

  if (mode === 'pet_bowls_litter_carrier') {
    b.addBox(-w * 0.32, 0.08, 0.08, 0.38, 0.14, 0.2, { materialRole: 'wood', layer: 'body' });
    b.addCylinder(-w * 0.4, 0.16, 0.08, 0.07, 0.06, 0.05, 10, 'y', 'chrome', 'detail');
    b.addCylinder(-w * 0.24, 0.16, 0.08, 0.07, 0.06, 0.05, 10, 'y', 'chrome', 'detail');
    b.addBox(0.02, 0.18, -0.06, 0.38, 0.34, 0.46, { materialRole: 'secondary', layer: 'body' });
    b.addChamferBox(w * 0.32, 0.18, 0, 0.34, 0.34, 0.48, 0.024, { materialRole: 'accent', layer: 'body' });
    b.addBox(w * 0.32, 0.18, 0.242, 0.22, 0.22, 0.018, { materialRole: 'darkMetal', layer: 'detail' });
    return;
  }

  if (mode === 'baby_stroller_walker') {
    const sx = -w * 0.24;
    b.addCasterWheels(sx, 0, 0.44, 0.52, 0.075, 'rubber', 'darkMetal', 0);
    b.addBox(sx, 0.44, 0, 0.44, 0.22, 0.52, { materialRole: 'accent', layer: 'body' });
    b.addCylinder(sx, 0.68, -0.14, 0.22, 0.22, 0.44, 10, 'x', 'accent', 'detail');
    b.addPipeSegment(sx - 0.2, 0.46, -0.22, sx - 0.2, 0.96, -0.4, 0.014, 6, 'chrome', 'detail');
    b.addPipeSegment(sx + 0.2, 0.46, -0.22, sx + 0.2, 0.96, -0.4, 0.014, 6, 'chrome', 'detail');
    // Infant walker right
    b.addPrismRing(w * 0.28, 0.06, 0, 0.26, 0.21, 0.04, 12, 'y', 'whiteTrim', 'body');
    b.addCylinder(w * 0.28, 0.42, 0, 0.22, 0.24, 0.05, 12, 'y', 'safetyRed', 'detail');
    return;
  }

  if (mode === 'carved_wooden_rocking_horse') {
    for (const rz of [-0.14, 0.14]) {
      b.addBox(0, 0.04, rz, 0.92, 0.045, 0.04, { materialRole: 'wood', layer: 'body' });
    }
    b.addBox(-0.22, 0.24, 0, 0.048, 0.38, 0.24, { materialRole: 'wood', layer: 'body', rotZDeg: -14 });
    b.addBox(0.22, 0.24, 0, 0.048, 0.38, 0.24, { materialRole: 'wood', layer: 'body', rotZDeg: 14 });
    b.addChamferBox(0, 0.46, 0, 0.64, 0.2, 0.22, 0.03, { materialRole: 'wood', layer: 'body' });
    b.addBox(0.26, 0.64, 0, 0.16, 0.28, 0.14, { materialRole: 'wood', layer: 'body', rotZDeg: -22 });
    b.addBox(0.35, 0.72, 0, 0.18, 0.11, 0.11, { materialRole: 'wood', layer: 'detail', rotZDeg: 28 });
    b.addBox(0, 0.565, 0, 0.22, 0.03, 0.23, { materialRole: 'safetyRed', layer: 'detail' });
    return;
  }

  if (mode === 'toy_chest_blocks_teddy') {
    b.addBox(0, 0.24, 0, w * 0.68, 0.46, d * 0.68, { materialRole: 'wood', layer: 'body' });
    b.addBox(0, 0.49, 0, w * 0.72, 0.048, d * 0.72, { materialRole: 'wood', layer: 'detail' });
    // Painted alphabet blocks + plush teddy on lid
    b.addBox(-w * 0.18, 0.555, 0.06, 0.09, 0.09, 0.09, { materialRole: 'safetyRed', layer: 'detail', rotYDeg: 18 });
    b.addBox(-w * 0.06, 0.555, 0.06, 0.09, 0.09, 0.09, { materialRole: 'accent', layer: 'detail', rotYDeg: -10 });
    b.addCylinder(w * 0.16, 0.61, -0.02, 0.08, 0.095, 0.18, 10, 'y', 'secondary', 'detail');
    b.addCylinder(w * 0.16, 0.75, -0.02, 0.072, 0.072, 0.12, 10, 'y', 'secondary', 'detail');
    return;
  }

  if (mode === 'wooden_toy_train_set') {
    // Surface-placed wooden oval track + painted train engine
    b.addPrismRing(0, 0.015, 0, w * 0.46, w * 0.36, 0.024, 16, 'y', 'wood', 'body');
    b.addBox(0, 0.055, w * 0.41, 0.16, 0.065, 0.07, { materialRole: 'safetyRed', layer: 'detail' });
    b.addCylinder(0.04, 0.085, w * 0.41, 0.028, 0.028, 0.09, 8, 'x', 'accent', 'detail');
    b.addBox(-0.18, 0.055, w * 0.41, 0.13, 0.055, 0.065, { materialRole: 'warningYellow', layer: 'detail' });
    return;
  }

  // red_wagon_tricycle_dollhouse
  const wx = -w * 0.28;
  b.addCasterWheels(wx, 0, 0.34, 0.48, 0.075, 'rubber', 'darkMetal', 0);
  b.addBox(wx, 0.24, 0, 0.42, 0.16, 0.68, { materialRole: 'safetyRed', layer: 'body' });
  b.addBox(w * 0.24, 0.42, -0.06, 0.62, 0.82, 0.36, { materialRole: 'whiteTrim', layer: 'body' });
  b.addBox(w * 0.24, 0.88, -0.06, 0.68, 0.16, 0.42, { materialRole: 'accent', layer: 'detail' });
  b.addBox(w * 0.24, 0.32, 0.125, 0.18, 0.22, 0.015, { materialRole: 'safetyRed', layer: 'detail' });
}

export function registerSportsRecreationClutterFamilies() {
  registerObjectFamily({
    id: 'sports_balls_racks_goals',
    categoryId: '27_sims_everyday_misc',
    categories: ['27_sims_everyday_misc', '29_residential_household'],
    subcategory: 'Sports, Camping & Recreation',
    subcategories: ['Sports, Camping & Recreation', 'Gym, Fitness & Locker Room'],
    label: 'Sports Balls, Racks, Goals & Hoops',
    description: 'Rolling ball racks, football tees & bowling returns, golf club bags, bat & racket stands, portable and wall-mounted basketball hoops, soccer goals, and cornhole with putting green.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing', 'wall_mounted'],
    locationContext: 'both',
    architecturalStyle: 'modern',
    sizeClass: 'large',
    functionalRole: 'recreation',
    environmentTags: ['residential_interior', 'gym', 'sports_field', 'garage', 'game_room'],
    tags: ['sports', 'basketball', 'soccer', 'golf', 'bowling', 'tennis', 'cornhole', 'hoop'],
    materialSlots: ['primary', 'accent', 'wood', 'chrome', 'glass', 'darkMetal', 'whiteTrim', 'rubber', 'safetyRed', 'warningYellow', 'signalGreen'],
    schema: [
      { group: 'Sports Equipment Type', tab: 'structure' },
      {
        key: 'sportsGearStyle',
        label: 'Equipment Type',
        type: 'select',
        tab: 'structure',
        default: 'rolling_ball_cage_rack',
        options: [
          ['rolling_ball_cage_rack', 'Rolling Multi-Sport Ball Rack'],
          ['football_tee_bowling_return', 'Football Tee & Bowling Ball Return'],
          ['pro_golf_bag_clubs', 'Pro Golf Bag Full of Clubs'],
          ['bats_rackets_hockey_rack', 'Bats, Rackets & Hockey Stick Rack'],
          ['portable_driveway_hoop', 'Portable Driveway Basketball Hoop'],
          ['wall_mounted_basketball_hoop', 'Wall-Mounted Basketball Backboard'],
          ['soccer_hockey_goal_net', 'Regulation Soccer & Hockey Goal Net'],
          ['cornhole_boards_putting_green', 'Cornhole Boards & Putting Green']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.48, max: 3.0, step: 0.04, unit: 'm', default: 1.18 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 0.24, max: 3.15, step: 0.04, unit: 'm', default: 1.24 },
      { key: 'depth', label: 'Depth', type: 'range', tab: 'structure', min: 0.28, max: 1.85, step: 0.04, unit: 'm', default: 0.78 },
      { key: 'lampLit', label: 'Targets Active', type: 'toggle', tab: 'details', default: true }
    ],
    presets: [
      { id: 'rolling_sports_ball_cage_rack', label: 'Rolling Multi-Sport Ball Rack', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', params: { sportsGearStyle: 'rolling_ball_cage_rack', width: 1.14, height: 1.28, depth: 0.54 } },
      { id: 'football_tee_bowling_ball_return', label: 'Football Tee & Bowling Ball Return', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#784824', params: { sportsGearStyle: 'football_tee_bowling_return', width: 1.28, height: 0.78, depth: 0.84 } },
      { id: 'pro_golf_bag_full_clubs', label: 'Pro Golf Bag Full of Clubs', attachmentProfile: 'ground_standing', locationContext: 'both', paletteFamily: 'modern_corporate', primaryColor: '#1f4d36', accentColor: '#c9a23f', params: { sportsGearStyle: 'pro_golf_bag_clubs', width: 0.54, height: 1.28, depth: 0.56 } },
      { id: 'bats_rackets_hockey_stick_rack', label: 'Bats, Rackets & Hockey Stick Rack', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#7a5230', params: { sportsGearStyle: 'bats_rackets_hockey_rack', width: 1.02, height: 1.32, depth: 0.44 } },
      { id: 'portable_driveway_basketball_hoop', label: 'Portable Driveway Basketball Hoop', attachmentProfile: 'ground_standing', locationContext: 'exterior', paletteFamily: 'modern_corporate', params: { sportsGearStyle: 'portable_driveway_hoop', width: 1.38, height: 3.05, depth: 1.48 } },
      { id: 'wall_mounted_basketball_hoop', label: 'Wall-Mounted Basketball Backboard', attachmentProfile: 'wall_mounted', locationContext: 'both', paletteFamily: 'modern_corporate', params: { sportsGearStyle: 'wall_mounted_basketball_hoop', width: 1.34, height: 1.02, depth: 0.78 } },
      { id: 'soccer_hockey_goal_net', label: 'Regulation Soccer & Hockey Goal Net', attachmentProfile: 'ground_standing', locationContext: 'exterior', paletteFamily: 'clean_medical_office', params: { sportsGearStyle: 'soccer_hockey_goal_net', width: 2.35, height: 1.56, depth: 0.98 } },
      { id: 'cornhole_boards_putting_green', label: 'Cornhole Boards & Putting Green', attachmentProfile: 'ground_standing', locationContext: 'both', paletteFamily: 'modern_corporate', woodColor: '#8c5c32', params: { sportsGearStyle: 'cornhole_boards_putting_green', width: 1.56, height: 0.76, depth: 1.76 } }
    ],
    buildGeometry: srcBuildSportsBallsRacksGoals
  });

  registerObjectFamily({
    id: 'action_outdoor_camping_sports',
    categoryId: '27_sims_everyday_misc',
    categories: ['27_sims_everyday_misc', '29_residential_household'],
    subcategory: 'Sports, Camping & Recreation',
    subcategories: ['Sports, Camping & Recreation', 'Home Lighting, Decor & Clutter'],
    label: 'Action Boards, Water, Winter & Camp Gear',
    description: 'Skateboard & scooter racks, surfboard stands, kayaks with paddles, ski & snowboard racks, scuba dive kits, pitched dome camping tents, fishing tackle coolers, and archery targets.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing'],
    locationContext: 'both',
    architecturalStyle: 'modern',
    sizeClass: 'large',
    functionalRole: 'recreation',
    environmentTags: ['garage', 'campground', 'patio', 'sports_field', 'residential_interior'],
    tags: ['skateboard', 'surfboard', 'kayak', 'skis', 'scuba', 'tent', 'fishing', 'archery'],
    materialSlots: ['primary', 'accent', 'wood', 'chrome', 'glass', 'darkMetal', 'whiteTrim', 'safetyRed', 'warningYellow', 'signalGreen', 'lampGlow'],
    schema: [
      { group: 'Action & Camp Style', tab: 'structure' },
      {
        key: 'outdoorActionStyle',
        label: 'Activity Rig',
        type: 'select',
        tab: 'structure',
        default: 'skateboard_longboard_rack',
        options: [
          ['skateboard_longboard_rack', 'Skateboard, Longboard & Scooter Rack'],
          ['surfboard_paddleboard_stand', 'Surfboard & Paddleboard Rack'],
          ['recreation_kayak_canoe_paddle', 'Touring Kayak & Canoe With Paddle'],
          ['skis_snowboard_sled_rack', 'Skis, Snowboard & Sled Rack'],
          ['scuba_tank_fins_life_vest', 'Scuba Tank, Flippers & Life Vest'],
          ['pitched_dome_camping_tent', 'Pitched Dome Tent & Camp Lantern'],
          ['fishing_rods_tackle_cooler_chair', 'Fishing Rods, Tackle & Cooler'],
          ['archery_bow_quiver_straw_target', 'Archery Bow & Straw Target']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.55, max: 2.9, step: 0.04, unit: 'm', default: 1.24 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 0.36, max: 1.95, step: 0.04, unit: 'm', default: 1.18 },
      { key: 'depth', label: 'Depth', type: 'range', tab: 'structure', min: 0.42, max: 2.25, step: 0.04, unit: 'm', default: 0.88 },
      { key: 'lampLit', label: 'Camp Lantern Lit', type: 'toggle', tab: 'details', default: true }
    ],
    presets: [
      { id: 'skateboard_longboard_scooter_rack', label: 'Skateboard, Longboard & Scooter Rack', locationContext: 'interior', paletteFamily: 'retro_arcade_90s_bright', woodColor: '#7a4f2b', params: { outdoorActionStyle: 'skateboard_longboard_rack', width: 1.08, height: 1.05, depth: 0.62 } },
      { id: 'surfboard_paddleboard_stand', label: 'Surfboard & Stand-Up Paddleboard Rack', locationContext: 'both', paletteFamily: 'modern_corporate', woodColor: '#8c5c32', accentColor: '#1f88b8', params: { outdoorActionStyle: 'surfboard_paddleboard_stand', width: 0.98, height: 1.52, depth: 0.72 } },
      { id: 'recreation_kayak_canoe_paddle', label: 'Touring Kayak & Canoe With Paddle', locationContext: 'both', paletteFamily: 'retro_arcade_90s_bright', params: { outdoorActionStyle: 'recreation_kayak_canoe_paddle', width: 2.68, height: 0.66, depth: 0.76 } },
      { id: 'skis_snowboard_sled_rack', label: 'Skis, Poles, Snowboard & Sled Rack', locationContext: 'both', paletteFamily: 'modern_corporate', woodColor: '#754b29', params: { outdoorActionStyle: 'skis_snowboard_sled_rack', width: 1.16, height: 1.62, depth: 0.56 } },
      { id: 'scuba_tank_fins_life_vest', label: 'Scuba Tank, Flippers & Snorkel Rig', locationContext: 'both', paletteFamily: 'retro_arcade_90s_bright', params: { outdoorActionStyle: 'scuba_tank_fins_life_vest', width: 0.96, height: 0.84, depth: 0.72 } },
      { id: 'pitched_dome_camping_tent', label: 'Pitched Dome Tent & Camp Lantern', locationContext: 'exterior', paletteFamily: 'modern_corporate', accentColor: '#2d689c', params: { outdoorActionStyle: 'pitched_dome_camping_tent', width: 1.98, height: 1.44, depth: 1.96, lampLit: true } },
      { id: 'fishing_rods_tackle_cooler_chair', label: 'Fishing Rods, Tackle Box & Ice Cooler', locationContext: 'both', paletteFamily: 'modern_corporate', woodColor: '#694022', params: { outdoorActionStyle: 'fishing_rods_tackle_cooler_chair', width: 1.24, height: 1.58, depth: 0.68 } },
      { id: 'archery_bow_quiver_straw_target', label: 'Archery Bow, Quiver & Straw Target', locationContext: 'both', paletteFamily: 'modern_corporate', woodColor: '#7a5230', params: { outdoorActionStyle: 'archery_bow_quiver_straw_target', width: 0.92, height: 1.52, depth: 0.68 } }
    ],
    buildGeometry: srcBuildActionOutdoorCampingSports
  });

  registerObjectFamily({
    id: 'sideline_gear_tools_clutter',
    categoryId: '29_residential_household',
    categories: ['29_residential_household', '27_sims_everyday_misc'],
    subcategory: 'Pets, Kids & Workshop Clutter',
    subcategories: ['Pets, Kids & Workshop Clutter', 'Sports, Camping & Recreation', 'Home Lighting, Decor & Clutter'],
    label: 'Sideline Gear, Tools & Everyday Carry',
    description: 'Football pads stands, Gatorade sideline coolers, bleachers & scoreboards, red toolboxes & drills, paint cans, floor jacks & spare tires, hat coat trees, and lunchbox purses.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing', 'surface_placed'],
    locationContext: 'both',
    architecturalStyle: 'modern',
    sizeClass: 'medium',
    functionalRole: 'functional',
    environmentTags: ['garage', 'sports_field', 'gym', 'residential_interior'],
    tags: ['toolbox', 'power_tools', 'paint_cans', 'car_jack', 'spare_tire', 'coat_tree', 'cooler', 'bleacher'],
    materialSlots: ['primary', 'secondary', 'accent', 'wood', 'chrome', 'darkMetal', 'whiteTrim', 'rubber', 'safetyRed', 'warningYellow'],
    schema: [
      { group: 'Gear, Tool & Carry Item', tab: 'structure' },
      {
        key: 'gearToolsStyle',
        label: 'Clutter / Gear Style',
        type: 'select',
        tab: 'structure',
        default: 'red_toolbox_power_tools',
        options: [
          ['football_helmet_pads_boxing', 'Football Helmet, Pads & Boxing Gear'],
          ['sideline_beverage_cooler_cones', 'Sideline Beverage Cooler & Cones'],
          ['stadium_scoreboard_bleacher', 'Stadium Scoreboard & Bleacher Bench'],
          ['red_toolbox_power_tools', 'Red Metal Toolbox & Power Tools'],
          ['paint_cans_roller_duct_tape', 'Paint Cans, Brush, Roller & Tape'],
          ['garage_car_jack_spare_tire', 'Floor Car Jack, Spare Tire & Cables'],
          ['coat_hat_tree_umbrella', 'Coat Tree With Hats, Cane & Umbrella'],
          ['lunchbox_thermos_purse_clutter', 'Dome Lunchbox, Thermos & Purse']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.28, max: 2.2, step: 0.04, unit: 'm', default: 0.72 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 0.16, max: 1.95, step: 0.04, unit: 'm', default: 0.44 },
      { key: 'depth', label: 'Depth', type: 'range', tab: 'structure', min: 0.22, max: 1.25, step: 0.04, unit: 'm', default: 0.46 },
      { key: 'lampLit', label: 'Labels & Display On', type: 'toggle', tab: 'details', default: true }
    ],
    presets: [
      { id: 'football_helmet_pads_boxing_stand', label: 'Football Helmet, Pads & Boxing Gear', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', params: { gearToolsStyle: 'football_helmet_pads_boxing', width: 0.62, height: 1.42, depth: 0.52 } },
      { id: 'sideline_beverage_cooler_cones', label: 'Sideline Beverage Cooler & Cones', attachmentProfile: 'ground_standing', locationContext: 'both', paletteFamily: 'retro_arcade_90s_bright', params: { gearToolsStyle: 'sideline_beverage_cooler_cones', width: 0.94, height: 1.08, depth: 0.68 } },
      { id: 'stadium_scoreboard_bleacher_bench', label: 'Stadium Scoreboard & Bleacher Bench', attachmentProfile: 'ground_standing', locationContext: 'exterior', paletteFamily: 'modern_corporate', params: { gearToolsStyle: 'stadium_scoreboard_bleacher', width: 2.05, height: 1.92, depth: 1.02, lampLit: true } },
      { id: 'red_toolbox_power_tools_set', label: 'Red Metal Toolbox & Power Tools', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#8c5e35', params: { gearToolsStyle: 'red_toolbox_power_tools', width: 0.84, height: 0.28, depth: 0.38 } },
      { id: 'paint_cans_roller_duct_tape', label: 'Paint Cans, Brush, Roller & Tape', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'modern_corporate', params: { gearToolsStyle: 'paint_cans_roller_duct_tape', width: 0.72, height: 0.22, depth: 0.42 } },
      { id: 'garage_car_jack_spare_tire', label: 'Floor Car Jack, Spare Tire & Cables', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', params: { gearToolsStyle: 'garage_car_jack_spare_tire', width: 0.98, height: 0.88, depth: 0.72 } },
      { id: 'coat_hat_tree_umbrella_cane', label: 'Coat Tree With Hats, Cane & Umbrella', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#6b4222', secondaryColor: '#b38d62', params: { gearToolsStyle: 'coat_hat_tree_umbrella', width: 0.86, height: 1.74, depth: 0.58 } },
      { id: 'lunchbox_thermos_purse_clutter', label: 'Dome Lunchbox, Thermos & Handbag', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#5c361a', params: { gearToolsStyle: 'lunchbox_thermos_purse_clutter', width: 0.74, height: 0.28, depth: 0.28, lampLit: true } }
    ],
    buildGeometry: srcBuildSidelineGearToolsClutter
  });

  registerObjectFamily({
    id: 'pet_and_kid_items',
    categoryId: '29_residential_household',
    categories: ['29_residential_household', '27_sims_everyday_misc'],
    subcategory: 'Pets, Kids & Workshop Clutter',
    subcategories: ['Pets, Kids & Workshop Clutter', 'Home Lighting, Decor & Clutter'],
    label: 'Pet Furnishings, Strollers & Kids Toys',
    description: 'Cat trees & scratching posts, dog crates & plush beds, pet feeders & litter carriers, strollers & walkers, rocking horses, toy chests & teddy bears, wooden train sets, wagons, and dollhouses.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing', 'surface_placed'],
    locationContext: 'interior',
    architecturalStyle: 'modern',
    sizeClass: 'medium',
    functionalRole: 'decorative',
    environmentTags: ['residential_interior', 'living_room', 'bedroom', 'playroom', 'pet_friendly'],
    tags: ['pet', 'cat_tree', 'dog_crate', 'stroller', 'rocking_horse', 'toy_chest', 'teddy_bear', 'train', 'dollhouse'],
    materialSlots: ['secondary', 'accent', 'wood', 'carpet', 'upholstery', 'chrome', 'glass', 'darkMetal', 'whiteTrim', 'rubber', 'safetyRed', 'warningYellow'],
    schema: [
      { group: 'Pet or Kid Item', tab: 'structure' },
      {
        key: 'petKidStyle',
        label: 'Item Type',
        type: 'select',
        tab: 'structure',
        default: 'multi_tier_cat_tree',
        options: [
          ['multi_tier_cat_tree', 'Multi-Tier Cat Tree & Scratching Post'],
          ['wire_dog_crate_pet_bed', 'Wire Dog Crate & Plush Pet Bed'],
          ['pet_bowls_litter_carrier', 'Pet Bowls, Litter Box & Carrier'],
          ['baby_stroller_walker', 'Baby Stroller & Infant Walker'],
          ['carved_wooden_rocking_horse', 'Carved Wooden Rocking Horse'],
          ['toy_chest_blocks_teddy', 'Toy Chest, Blocks & Teddy Bear'],
          ['wooden_toy_train_set', 'Wooden Toy Train Oval Track Set'],
          ['red_wagon_tricycle_dollhouse', 'Red Metal Wagon & Dollhouse']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.36, max: 1.65, step: 0.04, unit: 'm', default: 0.88 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 0.26, max: 1.75, step: 0.04, unit: 'm', default: 1.38 },
      { key: 'depth', label: 'Depth', type: 'range', tab: 'structure', min: 0.32, max: 1.25, step: 0.04, unit: 'm', default: 0.68 }
    ],
    presets: [
      { id: 'multi_tier_cat_tree_condo', label: 'Multi-Tier Cat Tree & Scratching Post', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', carpetColor: '#cbbba6', secondaryColor: '#b89462', params: { petKidStyle: 'multi_tier_cat_tree', width: 0.72, height: 1.44, depth: 0.56 } },
      { id: 'wire_dog_crate_plush_bed', label: 'Wire Dog Crate & Plush Pet Bed', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', upholsteryColor: '#687e91', params: { petKidStyle: 'wire_dog_crate_pet_bed', width: 1.24, height: 0.68, depth: 0.76 } },
      { id: 'pet_bowls_litter_box_carrier', label: 'Pet Bowls, Litter Box & Travel Carrier', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'clean_medical_office', woodColor: '#8c5f35', secondaryColor: '#66717d', params: { petKidStyle: 'pet_bowls_litter_carrier', width: 1.18, height: 0.38, depth: 0.56 } },
      { id: 'baby_stroller_folding_walker', label: 'Baby Stroller & Infant Walker', attachmentProfile: 'ground_standing', locationContext: 'both', paletteFamily: 'modern_corporate', accentColor: '#2d5c8a', params: { petKidStyle: 'baby_stroller_walker', width: 1.08, height: 0.98, depth: 0.68 } },
      { id: 'carved_wooden_rocking_horse', label: 'Carved Wooden Rocking Horse', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#9c6334', params: { petKidStyle: 'carved_wooden_rocking_horse', width: 0.94, height: 0.78, depth: 0.38 } },
      { id: 'toy_chest_blocks_teddy_bear', label: 'Toy Chest, Alphabet Blocks & Teddy', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#9c6c3e', secondaryColor: '#b57b42', params: { petKidStyle: 'toy_chest_blocks_teddy', width: 0.88, height: 0.84, depth: 0.54 } },
      { id: 'wooden_toy_train_oval_set', label: 'Wooden Toy Train Oval Track Set', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'retro_arcade_90s_bright', woodColor: '#b8864f', params: { petKidStyle: 'wooden_toy_train_set', width: 0.78, height: 0.14, depth: 0.78 } },
      { id: 'red_wagon_tricycle_dollhouse', label: 'Red Metal Wagon & Victorian Dollhouse', attachmentProfile: 'ground_standing', locationContext: 'both', paletteFamily: 'retro_arcade_90s_bright', params: { petKidStyle: 'red_wagon_tricycle_dollhouse', width: 1.24, height: 0.96, depth: 0.78 } }
    ],
    buildGeometry: srcBuildPetAndKidItems
  });
}

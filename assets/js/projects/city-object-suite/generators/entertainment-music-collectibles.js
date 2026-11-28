import { clamp } from '../utils.js';
import { registerObjectFamily } from '../core/registry.js';
import { objCreateScreenPlane, objCreateSignPlane } from '../geometry/primitives.js';

function emcAddGuitar(b, cx, cy, cz, isElectric = false, bodyRole = 'wood') {
  // Slanted guitar on stand tilted slightly back (-14 deg X)
  b.addCylinder(cx, cy + 0.14, cz, 0.17, 0.18, 0.085, 12, 'z', bodyRole, 'body');
  b.addCylinder(cx, cy + 0.34, cz - 0.02, 0.125, 0.14, 0.085, 12, 'z', bodyRole, 'body');
  if (!isElectric) {
    b.addCylinder(cx, cy + 0.3, cz + 0.028, 0.052, 0.052, 0.014, 12, 'z', 'darkMetal', 'detail');
  } else {
    b.addBox(cx, cy + 0.28, cz + 0.048, 0.09, 0.036, 0.012, { materialRole: 'chrome', layer: 'detail' });
    b.addBox(cx, cy + 0.19, cz + 0.048, 0.09, 0.036, 0.012, { materialRole: 'chrome', layer: 'detail' });
  }
  b.addBox(cx, cy + 0.16, cz + 0.046, 0.11, 0.028, 0.014, { materialRole: 'darkMetal', layer: 'detail' });
  b.addBox(cx, cy + 0.65, cz - 0.035, 0.048, 0.44, 0.026, { materialRole: 'darkMetal', layer: 'body', rotXDeg: -10 });
  b.addBox(cx, cy + 0.92, cz - 0.075, 0.076, 0.14, 0.024, { materialRole: bodyRole, layer: 'detail', rotXDeg: -10 });
}

function emcBuildMusicInstrumentsAudio(group, cfg, b, mats, meta) {
  const mode = cfg.musicAudioStyle || 'acoustic_guitar_stand';
  const w = clamp(cfg.width || 1.24, 0.38, 2.25);
  const h = clamp(cfg.height || 1.04, 0.24, 1.55);
  const d = clamp(cfg.depth || 0.78, 0.24, 2.1);
  const lit = cfg.lampLit !== false;
  meta.interaction = { interactable: true, actionType: 'play_instrument' };

  if (mode === 'acoustic_guitar_stand') {
    b.addPipeSegment(-0.18, 0.015, 0.16, 0, 0.44, -0.1, 0.014, 6, 'darkMetal', 'body');
    b.addPipeSegment(0.18, 0.015, 0.16, 0, 0.44, -0.1, 0.014, 6, 'darkMetal', 'body');
    b.addPipeSegment(0, 0.015, -0.22, 0, 0.44, -0.1, 0.014, 6, 'darkMetal', 'body');
    b.addBox(-0.14, 0.065, 0.18, 0.035, 0.024, 0.14, { materialRole: 'rubber', layer: 'detail' });
    b.addBox(0.14, 0.065, 0.18, 0.035, 0.024, 0.14, { materialRole: 'rubber', layer: 'detail' });
    emcAddGuitar(b, 0, 0.08, 0.04, false, 'wood');
    return;
  }

  if (mode === 'electric_guitar_tube_amp') {
    b.addBox(-w * 0.22, 0.02, 0, 0.34, 0.025, 0.34, { materialRole: 'darkMetal', layer: 'body' });
    emcAddGuitar(b, -w * 0.22, 0.06, 0.04, true, 'safetyRed');
    const ax = w * 0.24;
    b.addChamferBox(ax, 0.26, 0, 0.56, 0.48, 0.28, 0.014, { materialRole: 'darkMetal', layer: 'body' });
    b.addBox(ax, 0.22, 0.142, 0.48, 0.34, 0.016, { materialRole: 'fabric', layer: 'detail' });
    b.addBox(ax, 0.43, 0.142, 0.48, 0.07, 0.02, { materialRole: 'brass', layer: 'detail' });
    for (let k = -2; k <= 2; k++) {
      b.addCylinder(ax + k * 0.06, 0.43, 0.156, 0.012, 0.012, 0.018, 8, 'z', 'chrome', 'detail');
    }
    return;
  }

  if (mode === 'synth_keyboard_x_stand') {
    for (const sx of [-w * 0.34, w * 0.34]) {
      b.addPipeSegment(sx, 0.015, -0.24, sx, 0.74, 0.2, 0.016, 7, 'darkMetal', 'body');
      b.addPipeSegment(sx, 0.015, 0.24, sx, 0.74, -0.2, 0.016, 7, 'darkMetal', 'body');
    }
    b.addBox(0, 0.77, 0, w, 0.085, 0.38, { materialRole: 'darkMetal', layer: 'body' });
    b.addBox(0, 0.785, 0.06, w * 0.84, 0.055, 0.2, { materialRole: 'whiteTrim', layer: 'detail' });
    for (let i = -8; i <= 8; i++) {
      if (i % 4 !== 0) {
        b.addBox(i * (w * 0.045), 0.818, 0.01, 0.016, 0.022, 0.11, { materialRole: 'darkMetal', layer: 'detail' });
      }
    }
    b.addBox(0, 0.822, -0.1, 0.24, 0.016, 0.075, { materialRole: lit ? 'holoEnergy' : 'darkMetal', layer: 'detail' });
    return;
  }

  if (mode === 'concert_grand_piano_bench') {
    const px = 0;
    const pz = -0.14;
    b.addCylinder(-w * 0.38, 0.34, pz + 0.34, 0.036, 0.024, 0.68, 8, 'y', 'darkMetal', 'body');
    b.addCylinder(w * 0.38, 0.34, pz + 0.34, 0.036, 0.024, 0.68, 8, 'y', 'darkMetal', 'body');
    b.addCylinder(0, 0.34, pz - 0.52, 0.042, 0.028, 0.68, 8, 'y', 'darkMetal', 'body');
    b.addBox(px, 0.74, pz + 0.08, w * 0.92, 0.16, d * 0.45, { materialRole: 'darkMetal', layer: 'body' });
    b.addCylinder(px - 0.08, 0.74, pz - 0.28, w * 0.44, w * 0.44, 0.16, 12, 'y', 'darkMetal', 'body');
    // Keyboard tray + propped open piano lid showing brass harp
    b.addBox(px, 0.73, pz + 0.44, w * 0.86, 0.065, 0.28, { materialRole: 'darkMetal', layer: 'body' });
    b.addBox(px, 0.768, pz + 0.45, w * 0.76, 0.022, 0.18, { materialRole: 'whiteTrim', layer: 'detail' });
    b.addBox(px + 0.06, 0.825, pz - 0.08, w * 0.62, 0.022, d * 0.46, { materialRole: 'brass', layer: 'detail' });
    b.addBox(px - 0.12, 1.02, pz - 0.02, w * 0.86, 0.028, d * 0.68, { materialRole: 'darkMetal', layer: 'detail', rotZDeg: -24 });
    b.addPipeSegment(px + w * 0.26, 0.82, pz + 0.1, px + w * 0.28, 1.18, pz + 0.1, 0.014, 6, 'brass', 'detail');
    // Pedal lyre + bench
    b.addBox(0, 0.24, pz + 0.24, 0.18, 0.46, 0.04, { materialRole: 'darkMetal', layer: 'body' });
    b.addBox(0, 0.04, pz + 0.26, 0.18, 0.04, 0.08, { materialRole: 'brass', layer: 'detail' });
    b.addSupportLegs(0, 0, 0.44, 0.64, 0.3, 0.036, 'darkMetal', pz + 0.78);
    b.addChamferBox(0, 0.46, pz + 0.78, 0.72, 0.07, 0.36, 0.015, { materialRole: 'upholstery', layer: 'detail' });
    return;
  }

  if (mode === 'five_piece_acoustic_drum_kit') {
    // Kick bass drum center
    b.addCylinder(0, 0.34, -0.04, 0.32, 0.32, 0.46, 16, 'z', 'safetyRed', 'body');
    b.addCylinder(0, 0.34, 0.196, 0.29, 0.29, 0.016, 16, 'z', 'whiteTrim', 'detail');
    b.addPrismRing(0, 0.34, 0.195, 0.325, 0.295, 0.032, 16, 'z', 'chrome', 'detail');
    // Rack toms + snare + floor tom
    b.addCylinder(-0.16, 0.76, -0.02, 0.15, 0.15, 0.2, 12, 'y', 'safetyRed', 'body');
    b.addCylinder(0.16, 0.74, -0.02, 0.17, 0.17, 0.22, 12, 'y', 'safetyRed', 'body');
    b.addCylinder(0.48, 0.48, -0.14, 0.22, 0.22, 0.38, 12, 'y', 'safetyRed', 'body');
    b.addSupportLegs(0.48, 0, 0.46, 0.32, 0.32, 0.016, 'chrome', -0.14);
    b.addCylinder(-0.28, 0.62, -0.34, 0.17, 0.17, 0.12, 12, 'y', 'chrome', 'body');
    b.addCylinder(-0.28, 0.3, -0.34, 0.018, 0.022, 0.56, 8, 'y', 'chrome', 'detail');
    // Hi-hat & crash cymbals on stands
    for (const [cx, cy, cz, cr] of [[-0.56, 0.94, -0.18, 0.18], [-0.46, 1.12, 0.12, 0.24], [0.46, 1.08, 0.16, 0.27]]) {
      b.addCylinder(cx, cy * 0.5, cz, 0.014, 0.018, cy, 8, 'y', 'chrome', 'detail');
      b.addCylinder(cx, cy, cz, cr * 0.4, cr, 0.018, 14, 'y', 'brass', 'detail');
    }
    b.addCylinder(0, 0.46, -0.58, 0.16, 0.16, 0.075, 12, 'y', 'darkMetal', 'body');
    b.addCylinder(0, 0.22, -0.58, 0.022, 0.026, 0.44, 8, 'y', 'chrome', 'detail');
    return;
  }

  if (mode === 'vinyl_crate_dj_turntable') {
    // Wood vinyl crate left + Dj dual-deck booth right
    b.addBox(-w * 0.32, 0.16, 0, 0.38, 0.32, 0.36, { materialRole: 'wood', layer: 'body' });
    const sleeveRoles = ['safetyRed', 'accent', 'warningYellow', 'signalGreen', 'whiteTrim'];
    for (let i = 0; i < 6; i++) {
      b.addBox(-w * 0.32, 0.24, -0.12 + i * 0.045, 0.32, 0.32, 0.014, { materialRole: sleeveRoles[i % 5], layer: 'detail', rotXDeg: 10 });
    }
    const dx = w * 0.18;
    b.addSupportLegs(dx, 0, 0.78, w * 0.56, d * 0.78, 0.04, 'darkMetal', 0);
    b.addBox(dx, 0.82, 0, w * 0.62, 0.08, d * 0.84, { materialRole: 'darkMetal', layer: 'body' });
    for (const side of [-1, 1]) {
      const tx = dx + side * 0.24;
      b.addBox(tx, 0.875, 0, 0.34, 0.032, 0.3, { materialRole: 'chrome', layer: 'detail' });
      b.addCylinder(tx, 0.896, 0, 0.125, 0.125, 0.014, 16, 'y', 'darkMetal', 'detail');
      b.addPipeSegment(tx + 0.13, 0.905, -0.1, tx + 0.07, 0.905, 0.05, 0.006, 5, 'brass', 'detail');
    }
    b.addBox(dx, 0.875, 0, 0.14, 0.034, 0.28, { materialRole: 'accent', layer: 'detail' });
    return;
  }

  if (mode === 'retro_boombox_radio') {
    b.addBox(-w * 0.22, 0.14, 0, 0.54, 0.28, 0.16, { materialRole: 'chrome', layer: 'body' });
    b.addCylinder(-w * 0.36, 0.14, 0.084, 0.085, 0.085, 0.016, 12, 'z', 'darkMetal', 'detail');
    b.addCylinder(-w * 0.08, 0.14, 0.084, 0.085, 0.085, 0.016, 12, 'z', 'darkMetal', 'detail');
    b.addBox(-w * 0.22, 0.12, 0.084, 0.11, 0.08, 0.014, { materialRole: 'darkMetal', layer: 'detail' });
    b.addBox(-w * 0.22, 0.31, 0, 0.34, 0.022, 0.025, { materialRole: 'chrome', layer: 'detail' });
    // Cathedral walnut radio right
    b.addChamferBox(w * 0.28, 0.16, 0, 0.28, 0.3, 0.2, 0.035, { materialRole: 'wood', layer: 'body' });
    b.addBox(w * 0.28, 0.2, 0.104, 0.16, 0.12, 0.012, { materialRole: 'brass', layer: 'detail' });
    b.addBox(w * 0.28, 0.1, 0.104, 0.12, 0.045, 0.01, { materialRole: lit ? 'signalAmber' : 'darkMetal', layer: 'detail' });
    return;
  }

  // karaoke_machine_music_stand
  const kx = -w * 0.22;
  b.addBox(kx, 0.42, 0, 0.36, 0.84, 0.32, { materialRole: 'darkMetal', layer: 'body' });
  b.addCylinder(kx, 0.28, 0.165, 0.12, 0.12, 0.018, 12, 'z', 'chrome', 'detail');
  b.addPrismRing(kx, 0.28, 0.17, 0.135, 0.115, 0.016, 12, 'z', lit ? 'neonGlow' : 'accent', 'detail');
  b.addCylinder(kx, 0.56, 0.165, 0.085, 0.085, 0.018, 12, 'z', 'chrome', 'detail');
  b.addCylinder(kx, 1.0, 0, 0.018, 0.02, 0.36, 8, 'y', 'chrome', 'body');
  objCreateScreenPlane(group, 'karaoke_lyrics', 0.32, 0.22, '#6ce5ff', cfg.condition, cfg.seed, { x: kx, y: 1.18, z: 0.03, rotX: -0.35 });
  // Brass sheet music stand right
  const mx = w * 0.26;
  b.addCylinder(mx, 0.56, 0, 0.016, 0.022, 1.1, 8, 'y', 'brass', 'body');
  b.addBox(mx, 1.14, 0.02, 0.44, 0.3, 0.022, { materialRole: 'brass', layer: 'detail', rotXDeg: -32 });
  b.addBox(mx, 1.15, 0.038, 0.34, 0.24, 0.008, { materialRole: 'whiteTrim', layer: 'detail', rotXDeg: -32 });
}

function emcBuildTabletopParlorGames(group, cfg, b, mats, meta) {
  const mode = cfg.parlorGameStyle || 'regulation_ping_pong_table';
  const w = clamp(cfg.width || 1.56, 0.42, 2.8);
  const h = clamp(cfg.height || 0.78, 0.08, 2.05);
  const d = clamp(cfg.depth || 1.32, 0.32, 2.75);
  const lit = cfg.lampLit !== false;
  meta.interaction = { interactable: true, actionType: 'play_table_game' };

  if (mode === 'regulation_ping_pong_table') {
    b.addSupportLegs(0, 0, 0.72, w * 0.84, d * 0.84, 0.042, 'darkMetal', 0);
    b.addCasterWheels(0, 0, 0.36, 0.36, 0.045, 'rubber', 'darkMetal', 0);
    b.addBox(0, 0.755, 0, w, 0.045, d, { materialRole: 'accent', layer: 'body' });
    b.addBox(0, 0.78, 0, w * 0.98, 0.006, 0.022, { materialRole: 'whiteTrim', layer: 'detail' });
    // Center tensioned net + posts + paddles
    b.addBox(-w * 0.52, 0.84, 0, 0.025, 0.14, 0.025, { materialRole: 'darkMetal', layer: 'detail' });
    b.addBox(w * 0.52, 0.84, 0, 0.025, 0.14, 0.025, { materialRole: 'darkMetal', layer: 'detail' });
    b.addBox(0, 0.85, 0, w * 1.04, 0.11, 0.012, { materialRole: 'whiteTrim', layer: 'detail' });
    b.addCylinder(w * 0.24, 0.79, d * 0.36, 0.075, 0.075, 0.014, 12, 'y', 'safetyRed', 'detail');
    return;
  }

  if (mode === 'arcade_air_hockey_table') {
    b.addBox(0, 0.38, 0, w * 0.86, 0.72, d * 0.86, { materialRole: 'darkMetal', layer: 'body' });
    b.addBox(0, 0.78, 0, w, 0.12, d, { materialRole: 'primary', layer: 'body' });
    b.addBox(0, 0.845, 0, w * 0.88, 0.018, d * 0.88, { materialRole: 'whiteTrim', layer: 'detail' });
    b.addBox(0, 0.856, 0, w * 0.88, 0.008, 0.016, { materialRole: 'safetyRed', layer: 'detail' });
    // Overhead digital scoreboard gantry
    b.addBox(-w * 0.48, 1.15, 0, 0.055, 0.7, 0.08, { materialRole: 'chrome', layer: 'body' });
    b.addBox(w * 0.48, 1.15, 0, 0.055, 0.7, 0.08, { materialRole: 'chrome', layer: 'body' });
    b.addBox(0, 1.48, 0, w * 1.02, 0.18, 0.14, { materialRole: 'darkMetal', layer: 'body' });
    objCreateScreenPlane(group, 'scoreboard_neon', w * 0.52, 0.14, '#ff5938', cfg.condition, cfg.seed, { x: 0, y: 1.48, z: 0.074 });
    b.addCylinder(0, 0.865, d * 0.28, 0.048, 0.048, 0.025, 10, 'y', 'safetyRed', 'detail');
    return;
  }

  if (mode === 'casino_three_reel_slot') {
    b.addBox(0, 0.42, 0, w, 0.84, d, { materialRole: 'darkMetal', layer: 'body' });
    b.addBox(0, 1.14, 0, w * 0.94, 0.64, d * 0.88, { materialRole: 'primary', layer: 'body' });
    b.addBox(0, 1.14, d * 0.445, w * 0.82, 0.4, 0.02, { materialRole: 'glass', layer: 'detail' });
    for (let r = -1; r <= 1; r++) {
      b.addCylinder(r * 0.12, 1.16, d * 0.36, 0.095, 0.095, 0.085, 12, 'x', 'whiteTrim', 'detail');
      b.addBox(r * 0.12, 1.16, d * 0.44, 0.07, 0.036, 0.01, { materialRole: 'safetyRed', layer: 'detail' });
    }
    // Pull arm lever right + coin tray + jackpot topper lamp
    b.addPipeSegment(w * 0.51, 1.05, 0.04, w * 0.6, 1.44, 0.04, 0.014, 7, 'chrome', 'detail');
    b.addCylinder(w * 0.6, 1.46, 0.04, 0.038, 0.038, 0.045, 10, 'y', 'safetyRed', 'detail');
    b.addBox(0, 0.72, d * 0.48, w * 0.78, 0.1, 0.16, { materialRole: 'chrome', layer: 'detail' });
    b.addCylinder(0, 1.56, 0, 0.075, 0.075, 0.16, 10, 'y', lit ? 'signalAmber' : 'glass', 'detail');
    objCreateSignPlane(group, 'Jackpot 777', w * 0.74, 0.14, '#1b142b', '#ffd54a', { x: 0, y: 1.42, z: d * 0.45, lit });
    return;
  }

  if (mode === 'octagonal_poker_table') {
    b.addCylinder(0, 0.04, 0, 0.34, 0.38, 0.08, 8, 'y', 'wood', 'body');
    b.addCylinder(0, 0.38, 0, 0.16, 0.22, 0.62, 8, 'y', 'wood', 'body');
    b.addCylinder(0, 0.73, 0, w * 0.5, w * 0.48, 0.085, 8, 'y', 'darkMetal', 'body');
    b.addCylinder(0, 0.765, 0, w * 0.41, w * 0.41, 0.025, 8, 'y', 'signalGreen', 'detail');
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const cx = Math.cos(a) * w * 0.31;
      const cz = Math.sin(a) * w * 0.31;
      b.addCylinder(cx, 0.79, cz, 0.022, 0.022, 0.04, 8, 'y', i % 2 === 0 ? 'safetyRed' : 'accent', 'detail');
      b.addCylinder(Math.cos(a + 0.35) * w * 0.44, 0.785, Math.sin(a + 0.35) * w * 0.44, 0.034, 0.032, 0.025, 8, 'y', 'brass', 'detail');
    }
    return;
  }

  if (mode === 'chess_checkers_board') {
    b.addBox(0, 0.015, 0, w, 0.03, d, { materialRole: 'wood', layer: 'body' });
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        b.addBox((c - 1.5) * (w * 0.21), 0.032, (r - 1.5) * (d * 0.21), w * 0.19, 0.008, d * 0.19, { materialRole: (r + c) % 2 === 0 ? 'whiteTrim' : 'darkMetal', layer: 'detail' });
      }
    }
    for (let p = -1; p <= 1; p++) {
      b.addCylinder(p * 0.09, 0.068, -d * 0.32, 0.014, 0.022, 0.065, 8, 'y', 'darkMetal', 'detail');
      b.addCylinder(p * 0.09, 0.068, d * 0.32, 0.014, 0.022, 0.065, 8, 'y', 'whiteTrim', 'detail');
    }
    return;
  }

  if (mode === 'stacked_board_game_boxes') {
    const colors = ['accent', 'safetyRed', 'warningYellow', 'signalGreen'];
    for (let i = 0; i < 4; i++) {
      b.addBox((i % 2) * 0.02, 0.028 + i * 0.056, (i % 3) * 0.012, 0.4 - i * 0.03, 0.052, 0.28 - i * 0.02, { materialRole: colors[i], layer: 'body', rotYDeg: (i - 1.5) * 8 });
    }
    b.addBox(0.26, 0.016, 0.06, 0.024, 0.024, 0.024, { materialRole: 'whiteTrim', layer: 'detail', rotYDeg: 22 });
    return;
  }

  if (mode === 'jigsaw_mat_card_shuffler') {
    b.addBox(-w * 0.16, 0.006, 0, w * 0.62, 0.012, d * 0.9, { materialRole: 'signalGreen', layer: 'body' });
    b.addBox(-w * 0.16, 0.014, 0, w * 0.36, 0.008, d * 0.56, { materialRole: 'warningYellow', layer: 'detail' });
    b.addBox(w * 0.32, 0.048, 0, 0.22, 0.095, 0.16, { materialRole: 'wood', layer: 'body' });
    b.addBox(w * 0.32, 0.07, -0.05, 0.065, 0.03, 0.088, { materialRole: 'safetyRed', layer: 'detail' });
    b.addBox(w * 0.32, 0.07, 0.05, 0.065, 0.03, 0.088, { materialRole: 'accent', layer: 'detail' });
    return;
  }

  // wall_billiard_cue_rack (wall_mounted, z >= 0)
  b.addChamferBox(0, h * 0.44, 0.025, w, 0.055, 0.05, 0.01, { materialRole: 'wood', layer: 'body' });
  b.addChamferBox(0, -h * 0.44, 0.032, w, 0.065, 0.065, 0.01, { materialRole: 'wood', layer: 'body' });
  for (let i = 0; i < 6; i++) {
    const cx = -w * 0.38 + i * (w * 0.152);
    b.addCylinder(cx, 0, 0.036, 0.008, 0.016, h * 0.84, 8, 'y', 'wood', 'detail');
    b.addCylinder(cx, h * 0.42, 0.036, 0.008, 0.008, 0.022, 6, 'y', 'accent', 'detail');
  }
}

function emcBuildCuriositiesDeskCollectibles(group, cfg, b, mats, meta) {
  const mode = cfg.collectibleStyle || 'lava_lamp_plasma_globe';
  const w = clamp(cfg.width || 0.48, 0.22, 0.95);
  const h = clamp(cfg.height || 0.42, 0.2, 1.85);
  const lit = cfg.lampLit !== false;
  meta.interaction = { interactable: true, actionType: 'inspect_curiosity' };

  if (mode === 'lava_lamp_plasma_globe') {
    // Rocket cone lava lamp + glowing plasma sphere
    const lx = -w * 0.24;
    b.addCylinder(lx, 0.06, 0, 0.042, 0.065, 0.12, 12, 'y', 'chrome', 'body');
    b.addCylinder(lx, 0.22, 0, 0.028, 0.044, 0.2, 12, 'y', 'glass', 'detail');
    b.addCylinder(lx, 0.18, 0, 0.022, 0.026, 0.06, 8, 'y', lit ? 'safetyRed' : 'accent', 'detail');
    b.addCylinder(lx, 0.26, 0, 0.018, 0.016, 0.05, 8, 'y', lit ? 'warningYellow' : 'accent', 'detail');
    b.addCone(lx, 0.345, 0, 0.028, 0.05, 12, 'chrome', 'body');
    const px = w * 0.24;
    b.addCylinder(px, 0.05, 0, 0.085, 0.095, 0.1, 12, 'y', 'darkMetal', 'body');
    b.addCylinder(px, 0.2, 0, 0.095, 0.095, 0.18, 14, 'y', 'glass', 'detail');
    b.addCylinder(px, 0.2, 0, 0.018, 0.018, 0.036, 8, 'y', lit ? 'neonGlow' : 'darkMetal', 'detail');
    b.addPipeSegment(px, 0.2, 0, px + 0.05, 0.26, 0.04, 0.005, 5, lit ? 'holoEnergy' : 'glass', 'detail');
    b.addPipeSegment(px, 0.2, 0, px - 0.06, 0.16, 0.03, 0.005, 5, lit ? 'neonGlow' : 'glass', 'detail');
    return;
  }

  if (mode === 'newtons_cradle_hourglass') {
    const nx = -w * 0.24;
    b.addBox(nx, 0.018, 0, 0.2, 0.036, 0.14, { materialRole: 'wood', layer: 'body' });
    for (const sz of [-0.055, 0.055]) {
      b.addPipeSegment(nx - 0.085, 0.036, sz, nx - 0.085, 0.19, sz, 0.006, 6, 'chrome', 'body');
      b.addPipeSegment(nx + 0.085, 0.036, sz, nx + 0.085, 0.19, sz, 0.006, 6, 'chrome', 'body');
      b.addPipeSegment(nx - 0.085, 0.19, sz, nx + 0.085, 0.19, sz, 0.006, 6, 'chrome', 'body');
    }
    for (let s = -2; s <= 2; s++) {
      b.addCylinder(nx + s * 0.028, 0.085, 0, 0.014, 0.014, 0.026, 8, 'y', 'chrome', 'detail');
    }
    const hx = w * 0.26;
    b.addCylinder(hx, 0.014, 0, 0.065, 0.065, 0.024, 12, 'y', 'brass', 'body');
    b.addCylinder(hx, 0.23, 0, 0.065, 0.065, 0.024, 12, 'y', 'brass', 'body');
    b.addCone(hx, 0.075, 0, 0.048, 0.11, 10, 'glass', 'detail');
    b.addCone(hx, 0.17, 0, 0.048, -0.11, 10, 'glass', 'detail');
    b.addCylinder(hx, 0.048, 0, 0.015, 0.042, 0.045, 10, 'y', 'warningYellow', 'detail');
    return;
  }

  if (mode === 'ship_in_bottle_snow_globe') {
    const bx = -w * 0.24;
    b.addBox(bx, 0.022, 0, 0.18, 0.024, 0.09, { materialRole: 'wood', layer: 'body' });
    b.addCylinder(bx, 0.08, 0, 0.048, 0.048, 0.22, 12, 'x', 'glass', 'detail');
    b.addCylinder(bx + 0.13, 0.08, 0, 0.018, 0.022, 0.05, 8, 'x', 'wood', 'detail');
    b.addBox(bx - 0.02, 0.065, 0, 0.1, 0.02, 0.028, { materialRole: 'wood', layer: 'detail' });
    b.addBox(bx - 0.02, 0.1, 0, 0.05, 0.045, 0.01, { materialRole: 'whiteTrim', layer: 'detail' });
    const sx = w * 0.26;
    b.addCylinder(sx, 0.032, 0, 0.072, 0.082, 0.064, 12, 'y', 'wood', 'body');
    b.addCylinder(sx, 0.13, 0, 0.075, 0.075, 0.13, 12, 'y', 'glass', 'detail');
    b.addCone(sx, 0.12, 0, 0.032, 0.085, 8, 'foliage', 'detail');
    return;
  }

  if (mode === 'glass_terrarium_fishbowl') {
    const tx = -w * 0.24;
    b.addCylinder(tx, 0.11, 0, 0.1, 0.11, 0.22, 6, 'y', 'glass', 'detail');
    b.addCylinder(tx, 0.03, 0, 0.098, 0.098, 0.05, 6, 'y', 'stone', 'body');
    b.addCylinder(tx, 0.09, 0, 0.045, 0.065, 0.08, 8, 'y', 'foliage', 'detail');
    const fx = w * 0.26;
    b.addCylinder(fx, 0.1, 0, 0.11, 0.085, 0.19, 14, 'y', 'glass', 'detail');
    b.addCylinder(fx, 0.022, 0, 0.078, 0.078, 0.03, 12, 'y', 'warningYellow', 'detail');
    b.addBox(fx + 0.02, 0.1, 0.01, 0.04, 0.02, 0.014, { materialRole: 'safetyRed', layer: 'detail' });
    return;
  }

  if (mode === 'victorian_standing_birdcage') {
    b.addCylinder(0, 0.025, 0, 0.24, 0.28, 0.05, 12, 'y', 'brass', 'body');
    b.addCylinder(0, 0.42, 0, 0.022, 0.028, 0.78, 8, 'y', 'brass', 'body');
    b.addCylinder(0, 1.18, 0, 0.24, 0.24, 0.56, 12, 'y', 'glass', 'detail');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      b.addPipeSegment(Math.cos(a) * 0.24, 0.9, Math.sin(a) * 0.24, Math.cos(a) * 0.24, 1.46, Math.sin(a) * 0.24, 0.005, 5, 'brass', 'detail');
    }
    b.addCone(0, 1.56, 0, 0.25, 0.22, 12, 'brass', 'detail');
    b.addPipeSegment(-0.18, 1.16, 0, 0.18, 1.16, 0, 0.008, 6, 'wood', 'detail');
    b.addCylinder(0, 1.22, 0, 0.026, 0.032, 0.085, 8, 'y', 'signalGreen', 'detail');
    return;
  }

  if (mode === 'framed_comics_bobbleheads') {
    b.addBox(-w * 0.24, 0.15, -0.02, 0.22, 0.29, 0.024, { materialRole: 'frame', layer: 'body', rotXDeg: -10 });
    objCreateSignPlane(group, 'Issue #1', 0.18, 0.24, '#f2e8c9', '#b82525', { x: -w * 0.24, y: 0.15, z: -0.005, rotX: -0.174 });
    for (const [bx, r1] of [[w * 0.12, 'accent'], [w * 0.34, 'safetyRed']]) {
      b.addCylinder(bx, 0.015, 0.02, 0.048, 0.052, 0.03, 10, 'y', 'darkMetal', 'body');
      b.addCylinder(bx, 0.07, 0.02, 0.026, 0.032, 0.08, 8, 'y', r1, 'body');
      b.addCylinder(bx, 0.14, 0.02, 0.042, 0.042, 0.068, 10, 'y', 'whiteTrim', 'detail');
    }
    return;
  }

  if (mode === 'vintage_typewriter_candlesticks') {
    const tx = -w * 0.2;
    b.addBox(tx, 0.065, 0, 0.32, 0.12, 0.28, { materialRole: 'darkMetal', layer: 'body' });
    b.addBox(tx, 0.14, -0.06, 0.38, 0.05, 0.07, { materialRole: 'chrome', layer: 'detail' });
    b.addBox(tx, 0.21, -0.07, 0.22, 0.14, 0.01, { materialRole: 'whiteTrim', layer: 'detail', rotXDeg: -16 });
    b.addBox(tx, 0.055, 0.11, 0.26, 0.045, 0.1, { materialRole: 'whiteTrim', layer: 'detail' });
    for (const cx of [w * 0.2, w * 0.36]) {
      b.addCylinder(cx, 0.1, 0, 0.02, 0.045, 0.2, 10, 'y', 'brass', 'body');
      b.addCylinder(cx, 0.24, 0, 0.012, 0.012, 0.09, 8, 'y', 'whiteTrim', 'detail');
      b.addCone(cx, 0.3, 0, 0.01, 0.028, 6, lit ? 'signalAmber' : 'darkMetal', 'detail');
    }
    return;
  }

  // brass_refractor_tripod_telescope (ground_standing)
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    b.addPipeSegment(Math.cos(a) * 0.34, 0, Math.sin(a) * 0.34, 0, 1.18, 0, 0.018, 7, 'wood', 'body');
  }
  b.addCylinder(0, 1.24, 0, 0.048, 0.055, 0.14, 10, 'y', 'brass', 'body');
  b.addPipeSegment(-0.42, 1.16, 0, 0.48, 1.48, 0, 0.044, 12, 'brass', 'body');
  b.addPipeSegment(0.45, 1.47, 0, 0.54, 1.51, 0, 0.056, 12, 'brass', 'detail');
}

export function registerEntertainmentMusicCollectiblesFamilies() {
  registerObjectFamily({
    id: 'music_instruments_audio',
    categoryId: '27_sims_everyday_misc',
    categories: ['27_sims_everyday_misc', '29_residential_household'],
    subcategory: 'Hobbies, Music & Arts',
    subcategories: ['Hobbies, Music & Arts', 'Home Lighting, Decor & Clutter'],
    label: 'Musical Instruments, Audio & Dj Gear',
    description: 'Acoustic & electric guitars with amps, keyboards on X-stands, concert grand pianos, 5-piece drum kits, vinyl crates & Dj turntables, boomboxes, radios, and karaoke stands.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing', 'surface_placed'],
    locationContext: 'interior',
    architecturalStyle: 'modern',
    sizeClass: 'medium',
    functionalRole: 'recreation',
    environmentTags: ['residential_interior', 'music_room', 'living_room', 'game_room', 'entertainment_venue'],
    tags: ['music', 'guitar', 'piano', 'drum_kit', 'keyboard', 'turntable', 'boombox', 'karaoke'],
    materialSlots: ['primary', 'accent', 'wood', 'upholstery', 'fabric', 'chrome', 'brass', 'darkMetal', 'whiteTrim', 'rubber', 'safetyRed', 'warningYellow', 'signalGreen', 'signalAmber', 'holoEnergy', 'neonGlow'],
    schema: [
      { group: 'Instrument & Audio Rig', tab: 'structure' },
      {
        key: 'musicAudioStyle',
        label: 'Instrument / Audio',
        type: 'select',
        tab: 'structure',
        default: 'acoustic_guitar_stand',
        options: [
          ['acoustic_guitar_stand', 'Acoustic Guitar on Floor Stand'],
          ['electric_guitar_tube_amp', 'Electric Guitar & Tube Amplifier'],
          ['synth_keyboard_x_stand', 'Synthesizer Keyboard on X-Stand'],
          ['concert_grand_piano_bench', 'Concert Grand Piano & Bench'],
          ['five_piece_acoustic_drum_kit', 'Five-Piece Acoustic Drum Kit'],
          ['vinyl_crate_dj_turntable', 'Vinyl Crate & Dj Turntable Deck'],
          ['retro_boombox_radio', 'Retro Boombox & Tabletop Radio'],
          ['karaoke_machine_music_stand', 'Karaoke Machine & Music Stand']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.38, max: 2.25, step: 0.04, unit: 'm', default: 1.24 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 0.24, max: 1.55, step: 0.04, unit: 'm', default: 1.04 },
      { key: 'depth', label: 'Depth', type: 'range', tab: 'structure', min: 0.24, max: 2.1, step: 0.04, unit: 'm', default: 0.78 },
      { key: 'lampLit', label: 'Audio Lights Lit', type: 'toggle', tab: 'details', default: true }
    ],
    presets: [
      { id: 'acoustic_guitar_floor_stand', label: 'Acoustic Guitar on Floor Stand', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#a86732', params: { musicAudioStyle: 'acoustic_guitar_stand', width: 0.48, height: 1.08, depth: 0.46 } },
      { id: 'electric_guitar_tube_amp', label: 'Electric Guitar & Tube Amplifier', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'retro_arcade_90s_bright', params: { musicAudioStyle: 'electric_guitar_tube_amp', width: 1.12, height: 1.08, depth: 0.44 } },
      { id: 'synth_keyboard_x_stand', label: 'Synthesizer Keyboard on X-Stand', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', params: { musicAudioStyle: 'synth_keyboard_x_stand', width: 1.18, height: 0.88, depth: 0.48, lampLit: true } },
      { id: 'concert_grand_piano_bench', label: 'Concert Grand Piano & Bench', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', upholsteryColor: '#2d3138', params: { musicAudioStyle: 'concert_grand_piano_bench', width: 1.56, height: 1.24, depth: 1.98 } },
      { id: 'five_piece_acoustic_drum_kit', label: 'Five-Piece Acoustic Drum Kit', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'retro_arcade_90s_bright', params: { musicAudioStyle: 'five_piece_acoustic_drum_kit', width: 1.68, height: 1.24, depth: 1.32 } },
      { id: 'vinyl_crate_dj_turntable_deck', label: 'Vinyl Crate & Dj Turntable Deck', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'retro_arcade_90s_bright', woodColor: '#8c5c32', params: { musicAudioStyle: 'vinyl_crate_dj_turntable', width: 1.58, height: 0.96, depth: 0.62 } },
      { id: 'retro_boombox_tabletop_radio', label: 'Retro Boombox & Tabletop Radio', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#663c1e', params: { musicAudioStyle: 'retro_boombox_radio', width: 0.96, height: 0.36, depth: 0.24, lampLit: true } },
      { id: 'karaoke_machine_music_stand', label: 'Karaoke Machine & Music Stand', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'retro_arcade_90s_bright', params: { musicAudioStyle: 'karaoke_machine_music_stand', width: 1.12, height: 1.34, depth: 0.46, lampLit: true } }
    ],
    buildGeometry: emcBuildMusicInstrumentsAudio
  });

  registerObjectFamily({
    id: 'tabletop_parlor_games',
    categoryId: '27_sims_everyday_misc',
    categories: ['27_sims_everyday_misc', 'arcades_entertainment', '29_residential_household'],
    subcategory: 'Game Room & Breakroom Fun',
    subcategories: ['Game Room & Breakroom Fun', 'Lobbies, Decor & Collectibles'],
    label: 'Parlor Tables, Slots & Board Games',
    description: 'Ping pong tables, arcade air hockey tables, casino 3-reel slot machines, poker tables, chess boards, stacked board game boxes, puzzle mats with card shufflers, and wall cue racks.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing', 'surface_placed', 'wall_mounted'],
    locationContext: 'interior',
    architecturalStyle: 'modern',
    sizeClass: 'medium',
    functionalRole: 'recreation',
    environmentTags: ['residential_interior', 'game_room', 'recreation_room', 'arcade', 'entertainment_venue'],
    tags: ['ping_pong', 'air_hockey', 'slot_machine', 'poker', 'chess', 'board_games', 'puzzle', 'cue_rack'],
    materialSlots: ['primary', 'accent', 'wood', 'chrome', 'brass', 'glass', 'darkMetal', 'whiteTrim', 'rubber', 'safetyRed', 'warningYellow', 'signalGreen', 'signalAmber'],
    schema: [
      { group: 'Parlor & Tabletop Game', tab: 'structure' },
      {
        key: 'parlorGameStyle',
        label: 'Game Type',
        type: 'select',
        tab: 'structure',
        default: 'regulation_ping_pong_table',
        options: [
          ['regulation_ping_pong_table', 'Regulation Table Tennis Ping Pong'],
          ['arcade_air_hockey_table', 'Arcade Illuminated Air Hockey'],
          ['casino_three_reel_slot', 'Casino Three-Reel Slot Machine'],
          ['octagonal_poker_table', 'Octagonal Felt Poker Table'],
          ['chess_checkers_board', 'Hardwood Chess & Checkers Board'],
          ['stacked_board_game_boxes', 'Stacked Family Board Game Boxes'],
          ['jigsaw_mat_card_shuffler', 'Jigsaw Puzzle Mat & Card Shuffler'],
          ['wall_billiard_cue_rack', 'Wall-Mounted Billiard Cue Rack']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.42, max: 2.8, step: 0.04, unit: 'm', default: 1.56 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 0.08, max: 2.05, step: 0.04, unit: 'm', default: 0.78 },
      { key: 'depth', label: 'Depth', type: 'range', tab: 'structure', min: 0.32, max: 2.75, step: 0.04, unit: 'm', default: 1.32 },
      { key: 'lampLit', label: 'Scoreboard Lit', type: 'toggle', tab: 'details', default: true }
    ],
    presets: [
      { id: 'regulation_ping_pong_table', label: 'Regulation Table Tennis Ping Pong Table', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', accentColor: '#1f5e9e', params: { parlorGameStyle: 'regulation_ping_pong_table', width: 2.68, height: 0.9, depth: 1.52 } },
      { id: 'arcade_air_hockey_table', label: 'Arcade Illuminated Air Hockey Table', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'retro_arcade_90s_bright', primaryColor: '#25438a', params: { parlorGameStyle: 'arcade_air_hockey_table', width: 1.24, height: 1.56, depth: 2.25, lampLit: true } },
      { id: 'casino_three_reel_slot_machine', label: 'Casino Three-Reel Slot Machine', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'retro_arcade_90s_bright', primaryColor: '#a61c24', params: { parlorGameStyle: 'casino_three_reel_slot', width: 0.64, height: 1.64, depth: 0.58, lampLit: true } },
      { id: 'octagonal_poker_table_chips', label: 'Octagonal Felt Poker Table & Chips', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#5c361a', params: { parlorGameStyle: 'octagonal_poker_table', width: 1.48, height: 0.8, depth: 1.48 } },
      { id: 'chess_checkers_board_pieces', label: 'Hardwood Chess & Checkers Board Set', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#694022', params: { parlorGameStyle: 'chess_checkers_board', width: 0.44, height: 0.1, depth: 0.44 } },
      { id: 'stacked_board_game_boxes', label: 'Stacked Family Board Game Boxes', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'retro_arcade_90s_bright', params: { parlorGameStyle: 'stacked_board_game_boxes', width: 0.56, height: 0.24, depth: 0.34 } },
      { id: 'jigsaw_puzzle_mat_card_shuffler', label: 'Jigsaw Puzzle Mat & Card Shuffler', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#754b29', params: { parlorGameStyle: 'jigsaw_mat_card_shuffler', width: 0.92, height: 0.12, depth: 0.56 } },
      { id: 'wall_billiard_cue_rack', label: 'Wall-Mounted Billiard Cue Rack', attachmentProfile: 'wall_mounted', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#694022', params: { parlorGameStyle: 'wall_billiard_cue_rack', width: 0.72, height: 1.38, depth: 0.12 } }
    ],
    buildGeometry: emcBuildTabletopParlorGames
  });

  registerObjectFamily({
    id: 'curiosities_desk_collectibles',
    categoryId: '27_sims_everyday_misc',
    categories: ['27_sims_everyday_misc', '29_residential_household'],
    subcategory: 'Lobbies, Decor & Collectibles',
    subcategories: ['Lobbies, Decor & Collectibles', 'Home Lighting, Decor & Clutter'],
    label: 'Curiosities, Desk Toys & Collectibles',
    description: 'Lava lamps & plasma globes, Newton cradles & hourglasses, ships in bottles, snow globes, glass terrariums & fishbowls, Victorian birdcages, comic bobbleheads, typewriters, and brass telescopes.',
    attachmentProfile: 'surface_placed',
    supportedAttachments: ['surface_placed', 'ground_standing'],
    locationContext: 'interior',
    architecturalStyle: 'modern',
    sizeClass: 'small',
    functionalRole: 'decorative',
    environmentTags: ['residential_interior', 'living_room', 'bedroom', 'office', 'game_room', 'lobby'],
    tags: ['collectible', 'lava_lamp', 'plasma_globe', 'newtons_cradle', 'terrarium', 'birdcage', 'typewriter', 'telescope'],
    materialSlots: ['primary', 'accent', 'wood', 'chrome', 'brass', 'glass', 'stone', 'foliage', 'darkMetal', 'whiteTrim', 'safetyRed', 'warningYellow', 'signalGreen', 'signalAmber', 'holoEnergy', 'neonGlow'],
    schema: [
      { group: 'Curiosity & Decor Set', tab: 'structure' },
      {
        key: 'collectibleStyle',
        label: 'Collectible Type',
        type: 'select',
        tab: 'structure',
        default: 'lava_lamp_plasma_globe',
        options: [
          ['lava_lamp_plasma_globe', 'Retro Lava Lamp & Plasma Globe'],
          ['newtons_cradle_hourglass', 'Newtons Cradle & Brass Hourglass'],
          ['ship_in_bottle_snow_globe', 'Ship in Bottle & Snow Globe'],
          ['glass_terrarium_fishbowl', 'Glass Terrarium & Fishbowl'],
          ['victorian_standing_birdcage', 'Victorian Standing Birdcage'],
          ['framed_comics_bobbleheads', 'Framed Comic Books & Bobbleheads'],
          ['vintage_typewriter_candlesticks', 'Vintage Typewriter & Candlesticks'],
          ['brass_refractor_tripod_telescope', 'Brass Refractor Tripod Telescope']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.22, max: 0.95, step: 0.04, unit: 'm', default: 0.48 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 0.2, max: 1.85, step: 0.04, unit: 'm', default: 0.42 },
      { key: 'lampLit', label: 'Glow Effects On', type: 'toggle', tab: 'details', default: true }
    ],
    presets: [
      { id: 'lava_lamp_plasma_globe', label: 'Retro Lava Lamp & Plasma Globe', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'retro_arcade_90s_bright', emissiveColor: '#ff52d9', params: { collectibleStyle: 'lava_lamp_plasma_globe', width: 0.48, height: 0.4, lampLit: true } },
      { id: 'newtons_cradle_brass_hourglass', label: 'Newtons Cradle & Brass Hourglass', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#5c3c22', params: { collectibleStyle: 'newtons_cradle_hourglass', width: 0.46, height: 0.26 } },
      { id: 'ship_in_bottle_snow_globe', label: 'Ship in Bottle & Winter Snow Globe', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#663c1e', params: { collectibleStyle: 'ship_in_bottle_snow_globe', width: 0.48, height: 0.22 } },
      { id: 'glass_terrarium_fishbowl', label: 'Glass Terrarium & Classic Fishbowl', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'clean_medical_office', params: { collectibleStyle: 'glass_terrarium_fishbowl', width: 0.5, height: 0.24 } },
      { id: 'victorian_standing_birdcage', label: 'Victorian Standing Domed Birdcage', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', params: { collectibleStyle: 'victorian_standing_birdcage', width: 0.54, height: 1.68 } },
      { id: 'framed_comics_bobbleheads', label: 'Framed Comic Books & Bobbleheads', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'retro_arcade_90s_bright', params: { collectibleStyle: 'framed_comics_bobbleheads', width: 0.56, height: 0.32 } },
      { id: 'vintage_typewriter_candlesticks', label: 'Vintage Typewriter & Brass Candlesticks', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'modern_corporate', params: { collectibleStyle: 'vintage_typewriter_candlesticks', width: 0.68, height: 0.34, lampLit: true } },
      { id: 'brass_refractor_tripod_telescope', label: 'Brass Refractor Tripod Telescope', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#6b4423', params: { collectibleStyle: 'brass_refractor_tripod_telescope', width: 0.72, height: 1.56 } }
    ],
    buildGeometry: emcBuildCuriositiesDeskCollectibles
  });
}

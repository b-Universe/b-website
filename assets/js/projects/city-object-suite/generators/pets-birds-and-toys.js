import { clamp } from '../utils.js';
import { registerObjectFamily } from '../core/registry.js';

function pbtMakeMesh(geo, mat, materialRole = 'accent', layer = 'body') {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  m.userData = { layer, materialRole };
  return m;
}

function pbtAddAnimatedBird(parentGroup, mats, x, y, z, opt = {}) {
  const s = clamp(opt.scale || 1.0, 0.55, 2.4);
  const bodyRole = opt.bodyRole || 'warningYellow';
  const wingRole = opt.wingRole || 'accent';
  const bellyRole = opt.bellyRole || 'whiteTrim';
  const rotY = opt.rotY || 0;
  const phase = opt.phase ?? 0;

  const bodyMat = mats[bodyRole] || mats.accent;
  const wingMat = mats[wingRole] || mats.primary;
  const bellyMat = mats[bellyRole] || mats.whiteTrim;
  const beakMat = mats.warningYellow || mats.brass;
  const eyeMat = mats.darkMetal || mats.frame;

  const bird = new THREE.Group();
  bird.name = opt.name || 'AnimatedPerchBird';
  bird.position.set(x, y, z);
  bird.rotation.y = rotY;
  bird.userData = {
    proceduralAnimation: {
      kind: 'perch_bird',
      phase,
      hopHeight: opt.hopHeight || 0.014,
      bobSpeed: opt.bobSpeed || 2.4
    }
  };

  // Plump stylized low-poly bird torso + breast + angled tail feathers
  const torso = pbtMakeMesh(new THREE.BoxGeometry(0.052 * s, 0.056 * s, 0.088 * s), bodyMat, bodyRole, 'body');
  torso.position.set(0, 0.036 * s, 0);
  torso.rotation.x = 0.22;
  bird.add(torso);

  const breast = pbtMakeMesh(new THREE.BoxGeometry(0.044 * s, 0.042 * s, 0.046 * s), bellyMat, bellyRole, 'body');
  breast.position.set(0, 0.03 * s, 0.028 * s);
  bird.add(breast);

  const tail = pbtMakeMesh(new THREE.BoxGeometry(0.026 * s, 0.012 * s, 0.072 * s), wingMat, wingRole, 'body');
  tail.position.set(0, 0.02 * s, -0.068 * s);
  tail.rotation.x = -0.34;
  bird.add(tail);

  // Legs gripped on perch at local y = 0
  for (const lx of [-0.014 * s, 0.014 * s]) {
    const leg = pbtMakeMesh(new THREE.BoxGeometry(0.006 * s, 0.024 * s, 0.006 * s), beakMat, 'warningYellow', 'detail');
    leg.position.set(lx, 0.012 * s, 0.004 * s);
    bird.add(leg);
  }

  // Articulated wing pair that flutters lightly during perch hops
  for (const [side, key] of [[-1, 'left'], [1, 'right']]) {
    const wing = pbtMakeMesh(new THREE.BoxGeometry(0.014 * s, 0.036 * s, 0.068 * s), wingMat, wingRole, 'body');
    wing.position.set(side * 0.03 * s, 0.042 * s, -0.006 * s);
    wing.userData.birdWing = key;
    bird.add(wing);
  }

  // Head pivot group with beak, eyes, and optional crest plume
  const head = new THREE.Group();
  head.position.set(0, 0.068 * s, 0.034 * s);
  head.userData = { birdHead: true };
  const skull = pbtMakeMesh(new THREE.BoxGeometry(0.04 * s, 0.038 * s, 0.042 * s), bodyMat, bodyRole, 'body');
  head.add(skull);

  const beak = pbtMakeMesh(new THREE.BoxGeometry(0.014 * s, 0.014 * s, 0.024 * s), beakMat, 'warningYellow', 'detail');
  beak.position.set(0, -0.004 * s, 0.028 * s);
  beak.rotation.x = 0.25;
  head.add(beak);

  for (const side of [-1, 1]) {
    const eye = pbtMakeMesh(new THREE.BoxGeometry(0.006 * s, 0.008 * s, 0.008 * s), eyeMat, 'darkMetal', 'detail');
    eye.position.set(side * 0.02 * s, 0.005 * s, 0.012 * s);
    head.add(eye);
  }
  if (opt.crested) {
    const crest = pbtMakeMesh(new THREE.BoxGeometry(0.008 * s, 0.028 * s, 0.016 * s), wingMat, wingRole, 'detail');
    crest.position.set(0, 0.028 * s, -0.006 * s);
    crest.rotation.x = -0.35;
    head.add(crest);
  }
  bird.add(head);

  if (parentGroup) parentGroup.add(bird);
  return bird;
}

function pbtAddConnectedPost(b, x, yBot, yTop, z, r = 0.045, role = 'secondary') {
  const h = yTop - yBot + 0.01;
  b.addCylinder(x, (yBot + yTop) * 0.5, z, r, r, h, 10, 'y', role, 'body');
}

function pbtBuildCatTreesAndCondos(group, cfg, b, mats, meta) {
  const mode = cfg.catTreeStyle || 'deluxe_castle_cat_tower';
  const w = clamp(cfg.width || 0.96, 0.48, 1.65);
  const h = clamp(cfg.height || 1.68, 0.65, 2.55);
  const d = clamp(cfg.depth || 0.68, 0.36, 1.15);
  meta.interaction = { interactable: true, actionType: 'cat_play_tower' };

  if (mode === 'wall_mounted_cat_climbing_shelves') {
    // Wall-mounted cat highway flush at z = 0 extending into +z
    const stepCoords = [[-w * 0.34, -h * 0.28], [0, -h * 0.04], [w * 0.34, h * 0.22]];
    for (const [sx, sy] of stepCoords) {
      b.addBox(sx, sy, 0.14, 0.34, 0.036, 0.28, { materialRole: 'wood', layer: 'body' });
      b.addBox(sx, sy + 0.022, 0.14, 0.31, 0.014, 0.25, { materialRole: 'carpet', layer: 'detail' });
      b.addBox(sx - 0.12, sy - 0.055, 0.09, 0.026, 0.09, 0.16, { materialRole: 'darkMetal', layer: 'detail' });
      b.addBox(sx + 0.12, sy - 0.055, 0.09, 0.026, 0.09, 0.16, { materialRole: 'darkMetal', layer: 'detail' });
    }
    b.addPipeSegment(-w * 0.18, -h * 0.26, 0.14, -0.1, -h * 0.02, 0.14, 0.022, 6, 'secondary', 'detail');
    // Wall cat condo box upper-left
    b.addBox(-w * 0.26, h * 0.24, 0.17, 0.38, 0.32, 0.34, { materialRole: 'wood', layer: 'body' });
    b.addCylinder(-w * 0.26, h * 0.24, 0.342, 0.095, 0.095, 0.02, 12, 'z', 'darkMetal', 'detail');
    meta.snapAnchors.push({ id: 'wall_back_mount', socketType: 'wall_mount_surface', position: [0, 0, 0], normal: [0, 0, -1] });
    return;
  }

  if (mode === 'cactus_themed_cat_scratcher') {
    b.addCylinder(0, 0.028, 0, w * 0.42, w * 0.44, 0.056, 14, 'y', 'secondary', 'body');
    b.addCylinder(0, h * 0.48, 0, 0.095, 0.105, h * 0.88, 12, 'y', 'signalGreen', 'body');
    b.addCylinder(0, h * 0.92, 0, 0.088, 0.095, 0.06, 12, 'y', 'signalGreen', 'detail');
    // Connected cactus arms branching smoothly out of main trunk
    for (const [side, ay, ah] of [[-1, h * 0.44, h * 0.28], [1, h * 0.56, h * 0.26]]) {
      b.addBox(side * 0.12, ay, 0, 0.18, 0.085, 0.085, { materialRole: 'signalGreen', layer: 'body' });
      b.addCylinder(side * 0.2, ay + ah * 0.5, 0, 0.06, 0.068, ah, 10, 'y', 'signalGreen', 'body');
      b.addCylinder(side * 0.2, ay + ah + 0.025, 0, 0.048, 0.022, 0.05, 8, 'y', 'warningYellow', 'detail');
    }
    b.addCylinder(0, h * 0.98, 0, 0.065, 0.032, 0.06, 10, 'y', 'warningYellow', 'detail');
    b.addPipeSegment(0.16, h * 0.72, 0.05, 0.16, h * 0.52, 0.05, 0.008, 6, 'secondary', 'detail');
    b.addCylinder(0.16, h * 0.49, 0.05, 0.028, 0.028, 0.045, 8, 'y', 'safetyRed', 'detail');
    return;
  }

  if (mode === 'floor_to_ceiling_cat_climber') {
    b.addCylinder(0, 0.025, 0, w * 0.4, w * 0.42, 0.05, 14, 'y', 'wood', 'body');
    b.addCylinder(0, h * 0.5, 0, 0.055, 0.06, h - 0.04, 12, 'y', 'secondary', 'body');
    b.addCylinder(0, h - 0.025, 0, 0.16, 0.18, 0.05, 12, 'y', 'rubber', 'detail');
    for (let i = 0; i < 4; i++) {
      const a = i * 1.45;
      const ly = 0.45 + i * ((h - 0.85) / 3);
      const px = Math.cos(a) * 0.16;
      const pz = Math.sin(a) * 0.16;
      b.addBox(px, ly, pz, 0.36, 0.038, 0.28, { materialRole: 'wood', layer: 'body', rotYDeg: (a * 180) / Math.PI });
      b.addBox(px, ly + 0.024, pz, 0.32, 0.014, 0.24, { materialRole: 'carpet', layer: 'detail', rotYDeg: (a * 180) / Math.PI });
    }
    return;
  }

  if (mode === 'barrel_scratching_post_tower') {
    b.addCylinder(0, 0.025, 0, w * 0.45, w * 0.46, 0.05, 14, 'y', 'carpet', 'body');
    b.addCylinder(-w * 0.1, 0.46, 0, 0.22, 0.22, 0.84, 14, 'y', 'secondary', 'body');
    for (const py of [0.24, 0.54]) {
      b.addCylinder(-w * 0.1, py, 0.215, 0.095, 0.095, 0.024, 12, 'z', 'darkMetal', 'detail');
    }
    b.addCylinder(-w * 0.1, 0.89, 0, 0.24, 0.24, 0.04, 14, 'y', 'carpet', 'body');
    pbtAddConnectedPost(b, w * 0.18, 0.04, 1.32, 0.06, 0.052, 'secondary');
    b.addCylinder(w * 0.18, 1.34, 0.06, 0.2, 0.18, 0.085, 12, 'y', 'carpet', 'detail');
    return;
  }

  // Deluxe Castle / Modern Wood / Twin Condo / Window Hammock multi-column connected architecture
  const isWood = mode === 'modern_wood_curved_cat_tree' || mode === 'window_perch_cat_hammock_tree';
  const baseRole = isWood ? 'wood' : 'carpet';
  const deckRole = isWood ? 'wood' : 'carpet';

  b.addBox(0, 0.03, 0, w, 0.06, d, { materialRole: baseRole, layer: 'body' });
  pbtAddConnectedPost(b, -w * 0.3, 0.055, 0.62, -d * 0.14, 0.048, 'secondary');
  pbtAddConnectedPost(b, -w * 0.3, 0.055, 0.62, d * 0.14, 0.048, 'secondary');
  pbtAddConnectedPost(b, w * 0.28, 0.055, 0.62, 0.04, 0.052, 'secondary');

  // Connected slanted scratching ramp from base front into lower deck
  b.addPipeSegment(w * 0.04, 0.055, d * 0.4, w * 0.04, 0.62, d * 0.14, 0.075, 6, 'secondary', 'detail');
  // Mid full deck joining all lower columns cleanly
  b.addBox(0, 0.635, 0, w * 0.9, 0.048, d * 0.86, { materialRole: deckRole, layer: 'body' });

  // Lower condo box sitting flush on mid deck (y = 0.655..1.015)
  b.addBox(-w * 0.22, 0.835, -0.02, w * 0.4, 0.36, d * 0.62, { materialRole: baseRole, layer: 'body' });
  b.addCylinder(-w * 0.22, 0.835, d * 0.295, 0.1, 0.1, 0.024, 12, 'z', 'darkMetal', 'detail');
  b.addBox(-w * 0.22, 1.028, -0.02, w * 0.44, 0.032, d * 0.66, { materialRole: deckRole, layer: 'detail' });

  // Right column rising continuously from mid deck through upper deck up to crown perch
  const upperY = Math.min(1.18, h * 0.7);
  pbtAddConnectedPost(b, w * 0.26, 0.655, upperY, 0.04, 0.048, 'secondary');
  pbtAddConnectedPost(b, -w * 0.22, 1.03, upperY, -0.02, 0.046, 'secondary');
  b.addBox(w * 0.04, upperY + 0.02, 0, w * 0.72, 0.045, d * 0.68, { materialRole: deckRole, layer: 'body' });

  if (mode === 'luxury_twin_condo_cat_palace' || mode === 'deluxe_castle_cat_tower') {
    b.addBox(w * 0.18, upperY + 0.2, 0, 0.34, 0.32, 0.34, { materialRole: baseRole, layer: 'body' });
    b.addCylinder(w * 0.18, upperY + 0.2, 0.175, 0.09, 0.09, 0.02, 12, 'z', 'darkMetal', 'detail');
    pbtAddConnectedPost(b, -w * 0.14, upperY + 0.04, h - 0.08, -0.04, 0.045, 'secondary');
    b.addCylinder(-w * 0.14, h - 0.045, -0.04, 0.21, 0.18, 0.09, 12, 'y', 'upholstery', 'detail');
  } else if (mode === 'modern_wood_curved_cat_tree') {
    pbtAddConnectedPost(b, w * 0.16, upperY + 0.04, h - 0.12, 0, 0.046, 'wood');
    b.addCylinder(w * 0.16, h - 0.06, 0, 0.2, 0.14, 0.12, 14, 'y', 'glass', 'detail');
  } else {
    pbtAddConnectedPost(b, w * 0.14, upperY + 0.04, h - 0.08, 0, 0.046, 'secondary');
    b.addBox(w * 0.14, h - 0.045, 0, 0.42, 0.085, 0.36, { materialRole: 'upholstery', layer: 'detail' });
  }
  b.addPipeSegment(w * 0.28, upperY, 0.18, w * 0.28, upperY - 0.2, 0.18, 0.008, 6, 'secondary', 'detail');
  b.addCylinder(w * 0.28, upperY - 0.22, 0.18, 0.026, 0.026, 0.04, 8, 'y', 'safetyRed', 'detail');
}

function pbtBuildPetToysMiceChewsAccessories(group, cfg, b, mats, meta) {
  const mode = cfg.petToyStyle || 'plush_toy_mice_catnip_set';
  const w = clamp(cfg.width || 0.56, 0.28, 1.55);
  const h = clamp(cfg.height || 0.24, 0.1, 0.85);
  const d = clamp(cfg.depth || 0.44, 0.22, 1.45);
  const lit = cfg.lampLit !== false;
  meta.interaction = { interactable: true, actionType: 'toss_pet_toy' };

  if (mode === 'plush_toy_mice_catnip_set') {
    const mice = [[-0.14, 0.04, 18, 'secondary'], [0.06, -0.06, -32, 'whiteTrim'], [0.16, 0.1, 140, 'accent']];
    for (const [mx, mz, ry, bodyRole] of mice) {
      b.addCylinder(mx, 0.032, mz, 0.016, 0.032, 0.095, 10, 'z', bodyRole, 'body', (ry * Math.PI) / 180);
      b.addCylinder(mx - 0.016, 0.058, mz + 0.012, 0.014, 0.014, 0.008, 8, 'x', 'safetyRed', 'detail');
      b.addCylinder(mx + 0.016, 0.058, mz + 0.012, 0.014, 0.014, 0.008, 8, 'x', 'safetyRed', 'detail');
      b.addPipeSegment(mx, 0.026, mz - 0.04, mx + 0.05, 0.018, mz - 0.12, 0.005, 5, 'safetyRed', 'detail');
    }
    b.addBox(-0.14, 0.02, -0.1, 0.1, 0.034, 0.075, { materialRole: 'signalGreen', layer: 'detail', rotYDeg: -14 });
    return;
  }

  if (mode === 'feather_wand_cat_tunnel_set') {
    b.addCylinder(0, 0.14, 0, 0.14, 0.14, w * 0.72, 12, 'x', 'accent', 'body');
    b.addCylinder(0, 0.14, d * 0.24, 0.13, 0.13, d * 0.44, 12, 'z', 'warningYellow', 'body');
    b.addCylinder(0, 0.14, d * 0.46, 0.115, 0.115, 0.018, 12, 'z', 'darkMetal', 'detail');
    b.addPipeSegment(-w * 0.34, 0.04, 0.12, w * 0.18, 0.44, 0.2, 0.008, 6, 'wood', 'detail');
    b.addPipeSegment(w * 0.18, 0.44, 0.2, w * 0.2, 0.18, 0.22, 0.004, 5, 'whiteTrim', 'detail');
    b.addCone(w * 0.2, 0.13, 0.22, 0.032, -0.09, 7, 'safetyRed', 'detail');
    return;
  }

  if (mode === 'dog_chew_bones_rope_tug_set') {
    // Classic dog bone + tug rope + spiky rubber ring + chew Kong + tennis ball
    b.addCylinder(-0.14, 0.032, 0.08, 0.02, 0.02, 0.18, 8, 'x', 'whiteTrim', 'body');
    for (const [bx, bz] of [[-0.23, 0.06], [-0.23, 0.1], [-0.05, 0.06], [-0.05, 0.1]]) {
      b.addCylinder(bx, 0.034, bz, 0.024, 0.024, 0.04, 8, 'y', 'whiteTrim', 'detail');
    }
    b.addPipeSegment(-0.14, 0.026, -0.1, 0.18, 0.026, -0.06, 0.02, 7, 'accent', 'body');
    b.addCylinder(-0.15, 0.03, -0.1, 0.034, 0.034, 0.055, 8, 'x', 'whiteTrim', 'detail');
    b.addCylinder(0.18, 0.03, -0.06, 0.034, 0.034, 0.055, 8, 'x', 'safetyRed', 'detail');
    b.addPrismRing(0.08, 0.025, 0.1, 0.075, 0.045, 0.032, 12, 'y', 'safetyRed', 'detail');
    b.addCylinder(0.22, 0.045, 0.09, 0.036, 0.036, 0.072, 10, 'y', 'signalGreen', 'detail');
    return;
  }

  if (mode === 'plush_squeaky_dog_toys_basket') {
    b.addCylinder(0, 0.15, 0, w * 0.44, w * 0.36, 0.28, 12, 'y', 'wood', 'body');
    b.addCylinder(0, 0.26, -0.04, 0.065, 0.08, 0.16, 10, 'y', 'warningYellow', 'detail');
    b.addPrismRing(-0.09, 0.28, 0.05, 0.07, 0.042, 0.03, 10, 'z', 'safetyRed', 'detail');
    b.addCylinder(0.1, 0.29, 0.06, 0.024, 0.024, 0.18, 8, 'y', 'whiteTrim', 'detail');
    return;
  }

  if (mode === 'interactive_cat_ball_track_tower') {
    const radii = [0.16, 0.13, 0.1];
    const ballRoles = ['safetyRed', 'accent', 'warningYellow'];
    for (let i = 0; i < 3; i++) {
      const ty = 0.03 + i * 0.055;
      b.addPrismRing(0, ty, 0, radii[i], radii[i] - 0.032, 0.048, 14, 'y', i % 2 === 0 ? 'accent' : 'whiteTrim', 'body');
      b.addCylinder(radii[i] - 0.02, ty + 0.01, 0, 0.018, 0.018, 0.034, 8, 'y', ballRoles[i], 'detail');
    }
    b.addPipeSegment(0, 0.16, 0, 0.02, 0.28, 0, 0.006, 6, 'chrome', 'detail');
    b.addCylinder(0.02, 0.29, 0, 0.028, 0.028, 0.04, 8, 'y', 'safetyRed', 'detail');
    return;
  }

  if (mode === 'dog_agility_hoop_ramp_kit') {
    b.addBox(-w * 0.26, 0.02, 0, 0.48, 0.036, 0.32, { materialRole: 'accent', layer: 'body' });
    b.addCylinder(-w * 0.46, 0.36, 0, 0.018, 0.018, 0.68, 8, 'y', 'whiteTrim', 'body');
    b.addCylinder(-w * 0.06, 0.36, 0, 0.018, 0.018, 0.68, 8, 'y', 'whiteTrim', 'body');
    b.addPrismRing(-w * 0.26, 0.38, 0, 0.18, 0.135, 0.048, 14, 'z', 'safetyRed', 'detail');
    // Miniature wooden agility ramp + cones right
    b.addBox(w * 0.24, 0.16, 0, 0.44, 0.032, 0.48, { materialRole: 'wood', layer: 'body', rotXDeg: 24 });
    b.addCone(w * 0.42, 0.12, 0.22, 0.06, 0.24, 8, 'warningYellow', 'detail');
    return;
  }

  if (mode === 'pet_grooming_leash_treat_caddy') {
    b.addBox(0, 0.08, 0, w * 0.84, 0.14, d * 0.68, { materialRole: 'wood', layer: 'body' });
    b.addCylinder(-w * 0.22, 0.18, 0, 0.068, 0.068, 0.18, 12, 'y', 'glass', 'detail');
    b.addCylinder(-w * 0.22, 0.28, 0, 0.072, 0.072, 0.03, 12, 'y', 'wood', 'detail');
    b.addPrismRing(0.06, 0.16, 0.02, 0.06, 0.038, 0.04, 12, 'y', 'safetyRed', 'detail');
    b.addBox(w * 0.26, 0.18, -0.02, 0.09, 0.18, 0.04, { materialRole: 'accent', layer: 'detail' });
    return;
  }

  // luxury_pet_feeding_mat_fountain
  b.addBox(0, 0.01, 0, w * 0.94, 0.02, d * 0.84, { materialRole: 'frame', layer: 'body' });
  b.addCylinder(-w * 0.22, 0.08, 0, 0.1, 0.11, 0.12, 12, 'y', 'whiteTrim', 'body');
  b.addCone(-w * 0.22, 0.18, 0, 0.06, 0.12, 12, 'glass', 'detail');
  if (lit) {
    b.addPrismRing(-w * 0.22, 0.142, 0, 0.08, 0.068, 0.014, 12, 'y', 'holoEnergy', 'detail');
  }
  b.addCylinder(w * 0.14, 0.045, 0, 0.075, 0.082, 0.065, 12, 'y', 'chrome', 'detail');
  b.addCylinder(w * 0.34, 0.045, 0, 0.075, 0.082, 0.065, 12, 'y', 'chrome', 'detail');
}

function pbtAddCageWireFrame(b, cx, cy, cz, rx, rz, cageH, bars, role = 'brass', isGlassBase = false) {
  const stepX = (rx * 2) / Math.max(2, bars);
  const stepZ = (rz * 2) / Math.max(2, bars);
  for (let i = 0; i <= bars; i++) {
    const bx = cx - rx + i * stepX;
    const bz = cz - rz + i * stepZ;
    b.addCylinder(bx, cy, cz + rz, 0.0045, 0.0045, cageH, 5, 'y', role, 'detail');
    b.addCylinder(bx, cy, cz - rz, 0.0045, 0.0045, cageH, 5, 'y', role, 'detail');
    b.addCylinder(cx - rx, cy, bz, 0.0045, 0.0045, cageH, 5, 'y', role, 'detail');
    b.addCylinder(cx + rx, cy, bz, 0.0045, 0.0045, cageH, 5, 'y', role, 'detail');
  }
  if (isGlassBase) {
    b.addBox(cx, cy - cageH * 0.36, cz + rz + 0.004, rx * 2, cageH * 0.24, 0.01, { materialRole: 'glass', layer: 'detail' });
  }
}

function pbtBuildBirdcagesAndAnimatedAviaries(group, cfg, b, mats, meta) {
  const mode = cfg.birdcageStyle || 'ornate_victorian_aviary_stand';
  const w = clamp(cfg.width || 0.72, 0.34, 1.45);
  const h = clamp(cfg.height || 1.64, 0.42, 2.25);
  const d = clamp(cfg.depth || 0.62, 0.3, 1.25);
  let animatedCount = 0;

  if (mode === 'hanging_brass_songbird_cage' || mode === 'bamboo_zen_teahouse_birdcage') {
    const isBamboo = mode === 'bamboo_zen_teahouse_birdcage';
    const cageRole = isBamboo ? 'wood' : 'brass';
    const r = Math.min(w, d) * 0.42;
    b.addPrismRing(0, -0.02, 0, 0.025, 0.014, 0.016, 8, 'z', cageRole, 'detail');
    b.addPipeSegment(0, -0.03, 0, 0, -0.16, 0, 0.007, 6, cageRole, 'detail');
    const topY = -0.18;
    const cageH = clamp(h * 0.65, 0.36, 0.72);
    const botY = topY - cageH;
    b.addCone(0, topY - 0.04, 0, r * 0.96, 0.14, 12, cageRole, 'body');
    b.addCylinder(0, botY, 0, r, r * 0.92, 0.065, 12, 'y', isBamboo ? 'wood' : 'darkMetal', 'body');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      b.addCylinder(Math.cos(a) * r * 0.92, (topY + botY) * 0.5, Math.sin(a) * r * 0.92, 0.0045, 0.0045, cageH, 5, 'y', cageRole, 'detail');
    }
    const perchY = botY + cageH * 0.42;
    b.addPipeSegment(-r * 0.78, perchY, 0, r * 0.78, perchY, 0, 0.008, 6, 'wood', 'detail');
    pbtAddAnimatedBird(group, mats, 0, perchY + 0.006, 0, {
      scale: 1.05,
      bodyRole: isBamboo ? 'accent' : 'warningYellow',
      wingRole: isBamboo ? 'whiteTrim' : 'copper',
      rotY: 0.35,
      phase: 0.4,
      crested: true
    });
    animatedCount = 1;
    meta.snapAnchors.push({ id: 'ceiling_hook', socketType: 'ceiling_hanger', position: [0, 0, 0], normal: [0, 1, 0] });
    meta.interaction = { interactable: true, actionType: 'watch_animated_birds', animatedParts: animatedCount };
    return;
  }

  if (mode === 'wooden_parrot_playstand_gym') {
    b.addCasterWheels(0, 0, w * 0.76, d * 0.76, 0.036, 'rubber', 'darkMetal', 0);
    b.addBox(0, 0.56, 0, w * 0.86, 0.04, d * 0.82, { materialRole: 'chrome', layer: 'body' });
    b.addCylinder(0, 0.3, 0, 0.024, 0.028, 0.5, 8, 'y', 'darkMetal', 'body');
    b.addCylinder(0, 0.98, 0, 0.022, 0.026, 0.86, 8, 'y', 'wood', 'body');
    b.addPipeSegment(-w * 0.34, 1.38, 0, w * 0.34, 1.38, 0, 0.016, 7, 'wood', 'detail');
    b.addCylinder(-w * 0.36, 1.4, 0, 0.048, 0.042, 0.05, 10, 'y', 'chrome', 'detail');
    b.addCylinder(w * 0.36, 1.4, 0, 0.048, 0.042, 0.05, 10, 'y', 'chrome', 'detail');
    b.addPipeSegment(-w * 0.24, 0.58, 0.14, 0, 1.38, 0, 0.014, 6, 'wood', 'detail');
    pbtAddAnimatedBird(group, mats, 0.06, 1.39, 0, {
      scale: 1.55,
      bodyRole: 'safetyRed',
      wingRole: 'accent',
      bellyRole: 'warningYellow',
      rotY: 0.4,
      phase: 0.8,
      hopHeight: 0.022,
      crested: true
    });
    animatedCount = 1;
    meta.interaction = { interactable: true, actionType: 'watch_animated_birds', animatedParts: animatedCount };
    return;
  }

  if (mode === 'tabletop_parakeet_dome_cage' || mode === 'dual_cockatiel_breeding_cage') {
    const isBreeder = mode === 'dual_cockatiel_breeding_cage';
    b.addBox(0, 0.045, 0, w, 0.09, d, { materialRole: isBreeder ? 'whiteTrim' : 'accent', layer: 'body' });
    const cageH = h - 0.1;
    const cy = 0.09 + cageH * 0.5;
    pbtAddCageWireFrame(b, 0, cy, 0, w * 0.46, d * 0.44, cageH, isBreeder ? 8 : 5, isBreeder ? 'chrome' : 'whiteTrim', true);
    b.addBox(0, h - 0.02, 0, w * 0.94, 0.032, d * 0.9, { materialRole: isBreeder ? 'whiteTrim' : 'accent', layer: 'body' });
    const py = 0.09 + cageH * 0.46;
    b.addPipeSegment(-w * 0.42, py, 0, w * 0.42, py, 0, 0.008, 6, 'wood', 'detail');
    if (isBreeder) {
      b.addBox(-w * 0.54, 0.24, 0, 0.14, 0.22, 0.18, { materialRole: 'wood', layer: 'detail' });
      b.addBox(w * 0.54, 0.24, 0, 0.14, 0.22, 0.18, { materialRole: 'wood', layer: 'detail' });
      pbtAddAnimatedBird(group, mats, -w * 0.2, py + 0.006, 0, { scale: 1.05, bodyRole: 'whiteTrim', wingRole: 'secondary', crested: true, phase: 0.2, rotY: 0.4 });
      pbtAddAnimatedBird(group, mats, w * 0.2, py + 0.006, 0, { scale: 1.0, bodyRole: 'warningYellow', wingRole: 'whiteTrim', crested: true, phase: 2.1, rotY: -0.45 });
      animatedCount = 2;
    } else {
      pbtAddAnimatedBird(group, mats, 0, py + 0.006, 0, { scale: 1.0, bodyRole: 'accent', wingRole: 'whiteTrim', phase: 0.9, rotY: 0.25 });
      animatedCount = 1;
    }
    meta.interaction = { interactable: true, actionType: 'watch_animated_birds', animatedParts: animatedCount };
    return;
  }

  // Ornate Victorian / Modern Flight Cabinet / Octagonal Conservatory Aviary (standing floor cages with 2-3 birds)
  const standH = h * 0.42;
  const cageH = h * 0.52;
  const cageCy = standH + cageH * 0.5;
  if (mode === 'modern_flight_birdcage_cabinet') {
    b.addCasterWheels(0, 0, w * 0.82, d * 0.78, 0.036, 'rubber', 'darkMetal', 0);
    b.addBox(0, standH * 0.5 + 0.04, 0, w * 0.96, standH - 0.04, d * 0.92, { materialRole: 'wood', layer: 'body' });
    b.addBox(0, standH + 0.025, 0, w, 0.05, d, { materialRole: 'darkMetal', layer: 'body' });
    pbtAddCageWireFrame(b, 0, cageCy, 0, w * 0.46, d * 0.44, cageH, 7, 'darkMetal', true);
    b.addBox(0, h - 0.03, 0, w * 0.96, 0.04, d * 0.92, { materialRole: 'darkMetal', layer: 'body' });
  } else if (mode === 'tall_octagonal_conservatory_aviary') {
    const r = Math.min(w, d) * 0.46;
    b.addCylinder(0, 0.24, 0, r, r * 1.04, 0.48, 8, 'y', 'wood', 'body');
    const avH = h - 0.68;
    const avCy = 0.48 + avH * 0.5;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      b.addCylinder(Math.cos(a) * r * 0.92, avCy, Math.sin(a) * r * 0.92, 0.006, 0.006, avH, 6, 'y', 'brass', 'detail');
    }
    b.addCylinder(0, 0.62, 0, r * 0.94, r * 0.94, 0.26, 8, 'y', 'glass', 'detail');
    b.addCone(0, h - 0.14, 0, r * 1.04, 0.28, 8, 'brass', 'body');
  } else {
    // ornate_victorian_aviary_stand
    b.addCylinder(0, 0.03, 0, w * 0.36, w * 0.4, 0.06, 12, 'y', 'brass', 'body');
    b.addCylinder(0, standH * 0.5, 0, 0.026, 0.034, standH, 10, 'y', 'brass', 'body');
    b.addBox(0, standH + 0.025, 0, w * 0.92, 0.05, d * 0.88, { materialRole: 'whiteTrim', layer: 'body' });
    pbtAddCageWireFrame(b, 0, cageCy, 0, w * 0.43, d * 0.41, cageH, 6, 'brass', true);
    b.addCone(0, h - 0.08, 0, w * 0.48, 0.2, 8, 'brass', 'body');
  }

  const pLowY = standH + cageH * 0.36;
  const pHighY = standH + cageH * 0.66;
  b.addPipeSegment(-w * 0.36, pLowY, 0.06, w * 0.36, pLowY, 0.06, 0.009, 6, 'wood', 'detail');
  b.addPipeSegment(-w * 0.32, pHighY, -0.06, w * 0.32, pHighY, -0.06, 0.009, 6, 'wood', 'detail');

  pbtAddAnimatedBird(group, mats, -w * 0.14, pLowY + 0.006, 0.06, { scale: 1.1, bodyRole: 'warningYellow', wingRole: 'copper', phase: 0.3, rotY: 0.5, crested: true });
  pbtAddAnimatedBird(group, mats, w * 0.15, pHighY + 0.006, -0.06, { scale: 1.05, bodyRole: 'accent', wingRole: 'whiteTrim', phase: 1.8, rotY: -0.6 });
  if (mode !== 'ornate_victorian_aviary_stand') {
    pbtAddAnimatedBird(group, mats, 0.02, pLowY + 0.006, 0.06, { scale: 0.95, bodyRole: 'signalGreen', wingRole: 'warningYellow', phase: 3.1, rotY: 0.1 });
    animatedCount = 3;
  } else {
    animatedCount = 2;
  }
  meta.interaction = { interactable: true, actionType: 'watch_animated_birds', animatedParts: animatedCount };
}

export function registerPetsBirdsAndToysFamilies() {
  registerObjectFamily({
    id: 'cat_trees_and_condos',
    categoryId: '29_residential_household',
    categories: ['29_residential_household', '27_sims_everyday_misc'],
    subcategory: 'Pets, Kids & Workshop Clutter',
    subcategories: ['Pets, Kids & Workshop Clutter', 'Home Lighting, Decor & Clutter'],
    label: 'Cat Tree Towers, Condos & Wall Climbers',
    description: 'Connected multi-level cat castle towers, modern wood cat trees, cactus scratchers, tension floor-to-ceiling climbers, barrel towers, twin condos, and wall climbing shelves.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing', 'wall_mounted'],
    locationContext: 'interior',
    architecturalStyle: 'modern',
    sizeClass: 'medium',
    functionalRole: 'furniture',
    environmentTags: ['residential_interior', 'living_room', 'bedroom', 'playroom', 'pet_friendly'],
    tags: ['pet', 'cat_tree', 'cat_tower', 'scratching_post', 'cat_condo', 'cactus_scratcher'],
    materialSlots: ['secondary', 'wood', 'carpet', 'upholstery', 'glass', 'rubber', 'darkMetal', 'safetyRed', 'warningYellow', 'signalGreen'],
    schema: [
      { group: 'Cat Tree Model', tab: 'structure' },
      {
        key: 'catTreeStyle',
        label: 'Cat Tree Style',
        type: 'select',
        tab: 'structure',
        default: 'deluxe_castle_cat_tower',
        options: [
          ['deluxe_castle_cat_tower', 'Deluxe Multi-Column Castle Tower'],
          ['modern_wood_curved_cat_tree', 'Modern Hardwood & Glass Bowl Tree'],
          ['cactus_themed_cat_scratcher', 'Cactus Flower Scratcher Tower'],
          ['floor_to_ceiling_cat_climber', 'Floor-To-Ceiling Cat Climber Pole'],
          ['window_perch_cat_hammock_tree', 'Window Perch & Hammock Tree'],
          ['luxury_twin_condo_cat_palace', 'Luxury Twin Condo Cat Palace'],
          ['barrel_scratching_post_tower', 'Sisal Barrel & Saucer Cat Tower'],
          ['wall_mounted_cat_climbing_shelves', 'Wall-Mounted Cat Climbing Highway']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.48, max: 1.65, step: 0.04, unit: 'm', default: 0.96 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 0.65, max: 2.55, step: 0.05, unit: 'm', default: 1.68 },
      { key: 'depth', label: 'Depth', type: 'range', tab: 'structure', min: 0.36, max: 1.15, step: 0.04, unit: 'm', default: 0.68 }
    ],
    presets: [
      { id: 'deluxe_castle_cat_tower', label: 'Deluxe Castle Cat Tree Tower', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', carpetColor: '#d2c2ad', secondaryColor: '#b89462', params: { catTreeStyle: 'deluxe_castle_cat_tower', width: 1.05, height: 1.72, depth: 0.72 } },
      { id: 'modern_wood_curved_cat_tree', label: 'Modern Hardwood & Glass Bowl Cat Tree', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#8c5c34', carpetColor: '#e6ded1', params: { catTreeStyle: 'modern_wood_curved_cat_tree', width: 0.88, height: 1.56, depth: 0.64 } },
      { id: 'cactus_themed_cat_scratcher', label: 'Cactus Flower Cat Scratcher', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'retro_arcade_90s_bright', params: { catTreeStyle: 'cactus_themed_cat_scratcher', width: 0.68, height: 1.24, depth: 0.56 } },
      { id: 'floor_to_ceiling_cat_climber', label: 'Floor-To-Ceiling Tension Cat Climber', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#9c6c3e', secondaryColor: '#b89462', params: { catTreeStyle: 'floor_to_ceiling_cat_climber', width: 0.64, height: 2.45, depth: 0.64 } },
      { id: 'window_perch_cat_hammock_tree', label: 'Window Perch & Hammock Cat Tree', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#855730', upholsteryColor: '#56758f', params: { catTreeStyle: 'window_perch_cat_hammock_tree', width: 0.94, height: 1.48, depth: 0.62 } },
      { id: 'luxury_twin_condo_cat_palace', label: 'Luxury Twin Condo Cat Palace', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', carpetColor: '#bfc6cf', secondaryColor: '#b89462', params: { catTreeStyle: 'luxury_twin_condo_cat_palace', width: 1.18, height: 1.88, depth: 0.78 } },
      { id: 'barrel_scratching_post_tower', label: 'Sisal Barrel & Lookout Cat Tower', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', carpetColor: '#d4c8b8', secondaryColor: '#b58d58', params: { catTreeStyle: 'barrel_scratching_post_tower', width: 0.86, height: 1.44, depth: 0.62 } },
      { id: 'wall_mounted_cat_climbing_shelves', label: 'Wall-Mounted Cat Climbing Highway', attachmentProfile: 'wall_mounted', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#8c5c34', carpetColor: '#ded7cb', params: { catTreeStyle: 'wall_mounted_cat_climbing_shelves', width: 1.38, height: 1.24, depth: 0.42 } }
    ],
    buildGeometry: pbtBuildCatTreesAndCondos
  });

  registerObjectFamily({
    id: 'pet_toys_mice_chews_accessories',
    categoryId: '29_residential_household',
    categories: ['29_residential_household', '27_sims_everyday_misc'],
    subcategory: 'Pets, Kids & Workshop Clutter',
    subcategories: ['Pets, Kids & Workshop Clutter', 'Home Lighting, Decor & Clutter'],
    label: 'Toy Mice, Dog Chew Toys & Pet Gear',
    description: 'Plush catnip toy mice, cat play tunnels with feather wands, dog chew bones & knotted tug ropes, toy baskets, ball track towers, agility hoops, grooming caddies, and glass water fountains.',
    attachmentProfile: 'surface_placed',
    supportedAttachments: ['surface_placed', 'ground_standing'],
    locationContext: 'interior',
    architecturalStyle: 'modern',
    sizeClass: 'small',
    functionalRole: 'decorative',
    environmentTags: ['residential_interior', 'living_room', 'playroom', 'pet_friendly'],
    tags: ['pet', 'toy_mouse', 'catnip', 'dog_bone', 'chew_toy', 'rope_toy', 'cat_tunnel', 'water_fountain'],
    materialSlots: ['secondary', 'accent', 'wood', 'chrome', 'glass', 'darkMetal', 'whiteTrim', 'safetyRed', 'warningYellow', 'signalGreen', 'holoEnergy'],
    schema: [
      { group: 'Pet Toy & Gear Set', tab: 'structure' },
      {
        key: 'petToyStyle',
        label: 'Toy / Accessory',
        type: 'select',
        tab: 'structure',
        default: 'plush_toy_mice_catnip_set',
        options: [
          ['plush_toy_mice_catnip_set', 'Plush Toy Mice & Catnip Set'],
          ['feather_wand_cat_tunnel_set', 'Crinkle Cat Tunnel & Feather Wand'],
          ['dog_chew_bones_rope_tug_set', 'Dog Chew Bones, Kong & Rope Tug'],
          ['plush_squeaky_dog_toys_basket', 'Woven Basket Of Squeaky Dog Toys'],
          ['interactive_cat_ball_track_tower', 'Three-Tier Cat Ball Roller Tower'],
          ['dog_agility_hoop_ramp_kit', 'Indoor Dog Agility Hoop & Ramp'],
          ['pet_grooming_leash_treat_caddy', 'Grooming Brush, Leash & Treat Caddy'],
          ['luxury_pet_feeding_mat_fountain', 'Pet Glass Water Fountain & Bowls']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.28, max: 1.55, step: 0.04, unit: 'm', default: 0.56 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 0.1, max: 0.85, step: 0.04, unit: 'm', default: 0.24 },
      { key: 'depth', label: 'Depth', type: 'range', tab: 'structure', min: 0.22, max: 1.45, step: 0.04, unit: 'm', default: 0.44 },
      { key: 'lampLit', label: 'Fountain Glow On', type: 'toggle', tab: 'details', default: true }
    ],
    presets: [
      { id: 'plush_toy_mice_catnip_set', label: 'Plush Toy Mice & Catnip Set', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'retro_arcade_90s_bright', params: { petToyStyle: 'plush_toy_mice_catnip_set', width: 0.48, height: 0.12, depth: 0.36 } },
      { id: 'feather_wand_cat_tunnel_set', label: 'Crinkle Cat Tunnel & Feather Wand', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'retro_arcade_90s_bright', accentColor: '#2885b8', params: { petToyStyle: 'feather_wand_cat_tunnel_set', width: 0.92, height: 0.48, depth: 0.68 } },
      { id: 'dog_chew_bones_rope_tug_set', label: 'Dog Chew Bones, Ring & Tug Rope', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'retro_arcade_90s_bright', accentColor: '#2d7db8', params: { petToyStyle: 'dog_chew_bones_rope_tug_set', width: 0.56, height: 0.14, depth: 0.38 } },
      { id: 'plush_squeaky_dog_toys_basket', label: 'Woven Basket Of Squeaky Dog Toys', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#9c6b3a', params: { petToyStyle: 'plush_squeaky_dog_toys_basket', width: 0.48, height: 0.36, depth: 0.44 } },
      { id: 'interactive_cat_ball_track_tower', label: 'Three-Tier Cat Ball Roller Tower', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'retro_arcade_90s_bright', accentColor: '#2494b8', params: { petToyStyle: 'interactive_cat_ball_track_tower', width: 0.36, height: 0.32, depth: 0.36 } },
      { id: 'dog_agility_hoop_ramp_kit', label: 'Indoor Dog Agility Hoop & Ramp', attachmentProfile: 'ground_standing', locationContext: 'both', paletteFamily: 'retro_arcade_90s_bright', woodColor: '#8c5c32', params: { petToyStyle: 'dog_agility_hoop_ramp_kit', width: 1.24, height: 0.72, depth: 0.64 } },
      { id: 'pet_grooming_leash_treat_caddy', label: 'Grooming Brush, Leash & Treat Caddy', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#7a4f2b', params: { petToyStyle: 'pet_grooming_leash_treat_caddy', width: 0.52, height: 0.3, depth: 0.32 } },
      { id: 'luxury_pet_feeding_mat_fountain', label: 'Pet Glass Water Fountain & Bowls', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'clean_medical_office', glassColor: '#ccf0ff', params: { petToyStyle: 'luxury_pet_feeding_mat_fountain', width: 0.62, height: 0.26, depth: 0.38, lampLit: true } }
    ],
    buildGeometry: pbtBuildPetToysMiceChewsAccessories
  });

  registerObjectFamily({
    id: 'birdcages_and_animated_aviaries',
    categoryId: '29_residential_household',
    categories: ['29_residential_household', '27_sims_everyday_misc'],
    subcategory: 'Pets, Kids & Workshop Clutter',
    subcategories: ['Pets, Kids & Workshop Clutter', 'Home Lighting, Decor & Clutter'],
    label: 'Birdcages & Animated Aviaries',
    description: 'Victorian ornate cages, rolling flight cabinets, hanging brass & bamboo birdcages, tabletop parakeet domes, parrot playstands, conservatory aviaries, and breeder cages with live animated perched birds.',
    attachmentProfile: 'ground_standing',
    supportedAttachments: ['ground_standing', 'surface_placed', 'hanging'],
    locationContext: 'interior',
    architecturalStyle: 'modern',
    sizeClass: 'medium',
    functionalRole: 'decorative',
    environmentTags: ['residential_interior', 'living_room', 'playroom', 'pet_friendly', 'aviary', 'indoor_garden'],
    tags: ['pet', 'birdcage', 'aviary', 'animated_bird', 'parrot', 'parakeet', 'songbird'],
    materialSlots: ['secondary', 'accent', 'wood', 'chrome', 'brass', 'copper', 'glass', 'darkMetal', 'whiteTrim', 'rubber', 'safetyRed', 'warningYellow', 'signalGreen'],
    schema: [
      { group: 'Birdcage & Aviary Model', tab: 'structure' },
      {
        key: 'birdcageStyle',
        label: 'Aviary Style',
        type: 'select',
        tab: 'structure',
        default: 'ornate_victorian_aviary_stand',
        options: [
          ['ornate_victorian_aviary_stand', 'Ornate Victorian Pedestal Birdcage'],
          ['modern_flight_birdcage_cabinet', 'Modern Flight Aviary Cabinet'],
          ['hanging_brass_songbird_cage', 'Hanging Brass Songbird Bell Cage'],
          ['tabletop_parakeet_dome_cage', 'Tabletop Parakeet Dome Cage'],
          ['wooden_parrot_playstand_gym', 'Parrot Open Playstand Gym'],
          ['tall_octagonal_conservatory_aviary', 'Tall Octagonal Conservatory Aviary'],
          ['dual_cockatiel_breeding_cage', 'Dual Cockatiel Breeding Flight Cage'],
          ['bamboo_zen_teahouse_birdcage', 'Hanging Bamboo Teahouse Birdcage']
        ]
      },
      { key: 'width', label: 'Width', type: 'range', tab: 'structure', min: 0.34, max: 1.45, step: 0.04, unit: 'm', default: 0.72 },
      { key: 'height', label: 'Height', type: 'range', tab: 'structure', min: 0.42, max: 2.25, step: 0.04, unit: 'm', default: 1.64 },
      { key: 'depth', label: 'Depth', type: 'range', tab: 'structure', min: 0.3, max: 1.25, step: 0.04, unit: 'm', default: 0.62 }
    ],
    presets: [
      { id: 'ornate_victorian_aviary_stand', label: 'Ornate Victorian Pedestal Birdcage', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', params: { birdcageStyle: 'ornate_victorian_aviary_stand', width: 0.62, height: 1.68, depth: 0.56 } },
      { id: 'modern_flight_birdcage_cabinet', label: 'Modern Flight Aviary Cabinet', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#7a4f2b', params: { birdcageStyle: 'modern_flight_birdcage_cabinet', width: 0.88, height: 1.76, depth: 0.58 } },
      { id: 'hanging_brass_songbird_cage', label: 'Hanging Brass Songbird Bell Cage', attachmentProfile: 'hanging', locationContext: 'interior', paletteFamily: 'modern_corporate', params: { birdcageStyle: 'hanging_brass_songbird_cage', width: 0.42, height: 0.78, depth: 0.42 } },
      { id: 'tabletop_parakeet_dome_cage', label: 'Tabletop Parakeet Dome Cage', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'clean_medical_office', accentColor: '#3687c9', params: { birdcageStyle: 'tabletop_parakeet_dome_cage', width: 0.48, height: 0.56, depth: 0.38 } },
      { id: 'wooden_parrot_playstand_gym', label: 'Parrot Open Playstand Gym', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#966334', params: { birdcageStyle: 'wooden_parrot_playstand_gym', width: 0.72, height: 1.56, depth: 0.62 } },
      { id: 'tall_octagonal_conservatory_aviary', label: 'Tall Octagonal Conservatory Aviary', attachmentProfile: 'ground_standing', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#5c381c', params: { birdcageStyle: 'tall_octagonal_conservatory_aviary', width: 1.05, height: 2.08, depth: 1.05 } },
      { id: 'dual_cockatiel_breeding_cage', label: 'Dual Cockatiel Breeding Flight Cage', attachmentProfile: 'surface_placed', locationContext: 'interior', paletteFamily: 'clean_medical_office', woodColor: '#8c5c32', params: { birdcageStyle: 'dual_cockatiel_breeding_cage', width: 0.84, height: 0.52, depth: 0.42 } },
      { id: 'bamboo_zen_teahouse_birdcage', label: 'Hanging Bamboo Teahouse Birdcage', attachmentProfile: 'hanging', locationContext: 'interior', paletteFamily: 'modern_corporate', woodColor: '#a67a44', accentColor: '#2f825b', params: { birdcageStyle: 'bamboo_zen_teahouse_birdcage', width: 0.42, height: 0.74, depth: 0.42 } }
    ],
    buildGeometry: pbtBuildBirdcagesAndAnimatedAviaries
  });
}

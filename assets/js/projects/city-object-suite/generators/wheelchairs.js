import { registerObjectFamily } from '../core/registry.js';
import { ObjectBatcher } from '../geometry/primitives.js';

const WHEELCHAIR_TYPES = [
  {
    id: 'medical', label: 'Standard Medical', seat: 0.52, wheels: 0.61, camber: 0, casters: 0.17,
    palettes: [['silver', 'Silver', '#adb8c1', '#20242a', '#a7b2bd', '#424c56'],
      ['charcoal', 'Charcoal', '#454d57', '#25292f', '#9ba5af', '#323b44'],
      ['clinic_blue', 'Clinic Blue', '#788791', '#26435e', '#bfccd5', '#4087ac']]
  },
  {
    id: 'active', label: 'Active Mobility', seat: 0.49, wheels: 0.64, camber: 5, casters: 0.11,
    palettes: [['graphite', 'Graphite', '#3a4047', '#24282d', '#b0b8c0', '#637887'],
      ['teal', 'Teal', '#288277', '#24282d', '#a8c4c2', '#74b0a4'],
      ['copper', 'Copper', '#a85a40', '#292627', '#dba281', '#563a31']]
  },
  {
    id: 'powered', label: 'Powered', seat: 0.55, wheels: 0.36, camber: 0, casters: 0.16,
    palettes: [['graphite', 'Graphite', '#424c55', '#22262b', '#9caab6', '#5482a1'],
      ['blue', 'Blue', '#305c87', '#252a34', '#c3d3df', '#6295b1'],
      ['burgundy', 'Burgundy', '#71394a', '#25252b', '#a99d9b', '#d19885']]
  },
  {
    id: 'performance', label: 'Performance', seat: 0.47, wheels: 0.69, camber: 13, casters: 0.10,
    palettes: [['graphite_silver', 'Graphite and Silver', '#414952', '#24282f', '#bcc7cd', '#a6b2c2'],
      ['red_black', 'Red and Black', '#b63036', '#23242b', '#353741', '#e46458'],
      ['blue_white', 'Blue and White', '#2862ad', '#242a37', '#e8ecf1', '#d9e6ff'],
      ['purple_gold', 'Purple and Gold', '#634695', '#292538', '#cbb167', '#e1b346']]
  }
];

function buildWheelchair(group, cfg, mats, meta, type) {
  const powered = type.id === 'powered';
  const medical = type.id === 'medical';
  const performance = type.id === 'performance';
  const scale = cfg.chairScale;
  const radius = cfg.rearDiameter * 0.5;
  const casterRadius = cfg.casterDiameter * 0.5;
  const halfFrame = cfg.frameWidth * 0.5;
  const halfSeat = cfg.seatWidth * 0.5;
  const seatY = type.seat;
  const backZ = -cfg.seatDepth * 0.5;
  const rearZ = powered ? 0.02 : medical ? -0.20 : -0.14;
  const frontZ = (powered ? 0.07 : 0.12) + cfg.seatDepth * 0.5;
  const footZ = frontZ + 0.09;
  const footY = 0.115;
  const camber = (cfg.wheelCamber ?? 0) * Math.PI / 180;
  const halfTrack = Math.max(halfFrame, halfSeat) + (powered ? 0.07 : 0.052);
  const wheelWidth = powered ? 0.086 : 0.034;
  const axleY = radius * Math.cos(camber) + wheelWidth * 0.5 * Math.sin(camber);
  const model = new THREE.Group();
  model.name = 'Wheelchair';
  model.scale.setScalar(scale);
  group.add(model);
  const local = (point) => point.map((value) => value * scale);

  function component(name, position = [0, 0, 0], parent = model) {
    const node = new THREE.Group();
    node.name = name;
    node.position.set(...position);
    parent.add(node);
    return node;
  }
  function part(name, position, build, parent = model) {
    const node = component(name, position, parent);
    const batch = new ObjectBatcher();
    const box = (x, y, z, w, h, d, role = 'frame') =>
      batch.addBox(x, y, z, w, h, d, { materialRole: role, layer: 'body' });
    const tube = (a, b, r = 0.014, role = 'frame') => batch.addPipeSegment(...a, ...b, r, 8, role, 'body');
    build(batch, box, tube);
    batch.finalize(node, mats);
    return node;
  }
  function wheel(parent, name, r, width, solid, sides) {
    return part(name, [0, 0, 0], (b, box, tube) => {
      const hub = r * (solid ? 0.79 : 0.22);
      b.addPrismRing(0, 0, 0, r, r * 0.82, width, sides, 'x', 'chairTire', 'body');
      b.addCylinder(0, 0, 0, hub, hub, width * 0.64, sides, 'x', 'primary', 'body');
      b.addPrismRing(0, 0, 0, r * 0.85, r * 0.78, width * 0.68, sides, 'x', 'accent', 'body');
      if (!solid) {
        for (let i = 0; i < 8; i++) {
          const angle = i * Math.PI / 4;
          tube([0, 0, 0], [0, Math.cos(angle) * r * 0.81, Math.sin(angle) * r * 0.81], 0.005, 'primary');
        }
      }
    }, parent);
  }

  part('Chassis', [0, 0, 0], (b, box, tube) => {
    if (powered) {
      b.addChamferBox(0, 0.225, 0.015, cfg.frameWidth, 0.235, frontZ - backZ + 0.09, 0.035,
        { materialRole: 'frame', layer: 'body' });
      box(0, 0.17, backZ - 0.03, cfg.frameWidth * 0.84, 0.13, 0.12, 'darkMetal');
      box(0, seatY - 0.095, 0.015, cfg.frameWidth * 0.59, 0.14, cfg.seatDepth * 0.73, 'darkMetal');
      box(0, 0.23, backZ - 0.095, cfg.frameWidth * 0.62, 0.025, 0.014, 'accent');
    }
    for (const side of [-1, 1]) {
      const x = side * halfFrame;
      const tubeRadius = performance ? 0.023 : 0.015;
      tube([x, seatY - 0.055, backZ], [x, seatY - 0.055, -backZ], tubeRadius);
      tube([x, seatY - 0.055, -backZ], [x, casterRadius * 2 + 0.047, frontZ], tubeRadius);
      tube([side * halfTrack, axleY, rearZ], [x, seatY - 0.06, backZ], tubeRadius);
      if (!powered) tube([x, axleY, rearZ], [x, casterRadius * 2 + 0.037, frontZ], tubeRadius);
      if (medical) tube([x, axleY, -0.04], [-x, seatY - 0.07, -0.04], 0.012);
    }
    if (performance) {
      const bumper = [0, 0.185, footZ + 0.13];
      for (const side of [-1, 1]) tube([side * halfFrame, 0.22, frontZ], bumper, 0.023, 'accent');
    }
  });
  part('Seat', [0, seatY, 0], (b, box) => box(0, -0.025, 0, cfg.seatWidth, powered ? 0.068 : 0.05, cfg.seatDepth, 'upholstery'));
  part('Backrest', [0, seatY, backZ], (b, box, tube) => {
    box(0, cfg.backrestHeight * 0.52, 0, cfg.seatWidth, cfg.backrestHeight, powered ? 0.082 : 0.045, 'upholstery');
    for (const side of [-1, 1]) {
      const x = side * halfSeat;
      tube([x, -0.05, -0.026], [x, cfg.backrestHeight, -0.026], 0.014);
      if (cfg.pushHandles) {
        tube([x, cfg.backrestHeight, -0.026], [x, cfg.backrestHeight + 0.08, -0.057]);
        tube([x, cfg.backrestHeight + 0.08, -0.057], [x, cfg.backrestHeight + 0.08, -0.173], 0.018, 'chairTire');
      }
    }
  });
  const wheels = {};
  const casters = {};
  const handRims = {};
  const feet = {};
  const armY = seatY + 0.215;
  const joystickSide = cfg.joystickSide === 'left' ? 1 : -1;
  const joystick = powered ? [joystickSide * (halfSeat + 0.045), armY + 0.09, -backZ + 0.035] : null;
  for (const side of [-1, 1]) {
    // The chair faces +Z, so the seated user's left is local +X.
    const label = side > 0 ? 'Left' : 'Right';
    const key = label.toLowerCase();
    const pivot = [side * halfTrack, axleY, rearZ];
    const axle = component(label + 'DriveCamber', pivot);
    axle.rotation.z = side * camber;
    const driveNode = label + 'DriveWheel';
    const drive = wheel(axle, driveNode, radius, wheelWidth, powered || cfg.wheelCover === 'solid', 20);
    wheels[key] = { node: driveNode, pivot: local(pivot), radius: radius * scale, spinAxis: [1, 0, 0] };
    if (!powered) {
      const offset = side * 0.047;
      part(label + 'HandRim', [offset, 0, 0], (b, box, tube) => {
        b.addPrismRing(0, 0, 0, radius * 0.91, radius * 0.873, 0.014, 20, 'x', 'primary', 'body');
        for (const z of [-0.78, 0.78]) tube([-offset, 0, z * radius], [0, 0, z * radius * 1.14], 0.008, 'primary');
      }, drive);
      handRims[key] = local([pivot[0] + offset * Math.cos(camber) - side * radius * 0.60 * Math.sin(camber),
        axleY + radius * 0.60 * Math.cos(camber) + side * offset * Math.sin(camber), rearZ + radius * 0.65]);
    }
    const casterPivot = [side * halfFrame, casterRadius, frontZ];
    const swivelNode = label + 'CasterSwivel';
    const swivel = part(swivelNode, casterPivot, (b, box, tube) => {
      tube([0, 0, -0.023], [0, casterRadius + 0.045, 0], 0.016);
    });
    const casterAxle = component(label + 'CasterAxle', [0, 0, -0.023], swivel);
    const casterNode = label + 'CasterWheel';
    wheel(casterAxle, casterNode, casterRadius, 0.035, true, 12);
    casters[key] = { node: casterNode, swivelNode, pivot: local(casterPivot),
      wheelPivot: local([casterPivot[0], casterPivot[1], frontZ - 0.023]), radius: casterRadius * scale,
      steeringAxis: [0, 1, 0], spinAxis: [1, 0, 0] };
    feet[key] = local([side * cfg.seatWidth * 0.23, footY + 0.015, footZ]);
    if (cfg.armrests ?? powered) {
      part(label + 'Armrest', [side * (halfSeat + 0.045), armY, -0.047], (b, box, tube) => {
        tube([0, -0.04, -0.07], [-side * 0.026, -0.25, -0.07]);
        box(0, 0, 0.065, 0.065, 0.036, cfg.seatDepth * 0.71, 'upholstery');
      });
    }
    if (cfg.stabilizers || powered) {
      const rollerRadius = powered ? 0.065 : 0.038;
      const rollerY = rollerRadius + (powered ? 0 : 0.037);
      const rollerZ = rearZ - (powered ? 0.34 : radius + 0.025);
      const stabilizer = part(label + 'Stabilizer', [side * halfFrame * 0.77, rollerY, rollerZ], (b, box, tube) => {
        tube([0, 0, 0], [0, 0.11, 0.14], 0.012);
      });
      wheel(stabilizer, label + 'StabilizerWheel', rollerRadius, 0.032, true, 10);
    }
  }
  part('Footrests', [0, footY, footZ], (b, box, tube) => {
    for (const side of [-1, 1]) {
      tube([side * cfg.seatWidth * 0.31, 0, 0], [side * halfFrame, seatY - footY - 0.08, -0.14]);
      if (cfg.footrests === 'split') box(side * cfg.seatWidth * 0.25, 0, 0, cfg.seatWidth * 0.42, 0.024, 0.16, 'darkMetal');
    }
    if (cfg.footrests !== 'split') box(0, 0, 0, cfg.seatWidth * 0.88, 0.026, 0.17, 'darkMetal');
  });
  if (joystick) {
    part('Joystick', joystick, (b, box, tube) => {
      box(0, -0.07, -0.012, 0.062, 0.045, 0.108, 'darkMetal');
      tube([0, -0.058, 0], [0, -0.012, 0], 0.01);
      b.addCylinder(0, -0.006, 0, 0.017, 0.013, 0.021, 8, 'y', 'accent', 'body');
    });
  }
  if (cfg.headrest) {
    part('Headrest', [0, seatY + cfg.backrestHeight, backZ], (b, box, tube) => {
      tube([0, -0.06, -0.043], [0, 0.19, -0.043]);
      box(0, 0.16, 0.004, 0.21, 0.115, 0.078, 'upholstery');
    });
  }
  if (cfg.angularPanels) {
    part('AngularPanels', [0, seatY - 0.12, 0], (b) => {
      for (const side of [-1, 1]) b.addChamferBox(side * halfFrame, 0, 0, 0.038, 0.11, cfg.seatDepth * 0.86,
        0.017, { materialRole: 'accent', layer: 'body' });
    });
  }

  const seatPosition = local([0, seatY + (powered ? 0.009 : 0), -0.035]);
  const pelvisPosition = local([0, seatY + 0.103, -0.09]);
  const clearanceX = (halfTrack + radius * Math.sin(camber) + 0.65) * scale;
  const transfers = [[clearanceX, 0, 0.02 * scale], [-clearanceX, 0, 0.02 * scale]];
  model.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3()).toArray();
  meta.interaction = {
    interactable: false, actionType: 'wheelchair', seatPosition, facingDirection: [0, 0, 1],
    mobility: {
      version: 1, profile: powered ? 'powered' : 'manual', model: type.id, defaultUsage: 'decorative',
      pelvisPosition, feet, handRims, joystick: joystick ? { hand: joystickSide > 0 ? 'left' : 'right', position: local(joystick) } : null,
      approachPoints: transfers, transferPoints: transfers, wheels, casters,
      groundClearance: 0.09 * scale, unoccupiedSize: size,
      occupiedSize: [size[0], Math.max(size[1], seatPosition[1] + 0.93), size[2]],
      accessories: Object.fromEntries(['armrests', 'pushHandles', 'footrests', 'stabilizers', 'headrest', 'angularPanels', 'wheelCover', 'joystickSide']
        .filter((key) => Object.hasOwn(cfg, key)).map((key) => [key, cfg[key]]))
    }
  };
  const anchors = { seat: seatPosition, pelvis: pelvisPosition, leftFoot: feet.left, rightFoot: feet.right,
    leftTransfer: transfers[0], rightTransfer: transfers[1], leftWheel: wheels.left.pivot, rightWheel: wheels.right.pivot,
    leftCaster: casters.left.pivot, rightCaster: casters.right.pivot };
  if (joystick) anchors.joystick = local(joystick);
  else Object.assign(anchors, { leftHandRim: handRims.left, rightHandRim: handRims.right });
  for (const [id, position] of Object.entries(anchors)) meta.snapAnchors.push({ id, position, normal: [0, 1, 0] });
}

export function registerWheelchairFamilies() {
  const number = (key, name, min, max, value, unit = 'm', step = 0.01) =>
    ({ key, name, type: 'number', min, max, default: value, unit, step });
  const flag = (key, name, value = false) => ({ key, name, type: 'boolean', default: value });
  const choice = (key, name, value, options) => ({ key, name, type: 'select', default: value, options });
  for (const type of WHEELCHAIR_TYPES) {
    const powered = type.id === 'powered';
    const medical = type.id === 'medical';
    const performance = type.id === 'performance';
    const id = `wheelchair_${type.id}`;
    registerObjectFamily({
      id, label: `${type.label} Wheelchair`, categoryId: '23_clinics_waiting', subcategory: 'Mobility Equipment',
      description: `${type.label} wheelchair with articulated wheels and occupant attachment points.`,
      attachmentProfile: 'ground_standing', locationContext: 'both', sizeClass: 'small',
      environmentTags: ['medical', 'clinic', 'sidewalk', 'residential'],
      tags: ['wheelchair', 'accessibility', 'mobility', 'medical', powered ? 'powered' : 'manual'],
      materialSlots: ['primary', 'secondary', 'accent', 'frame'],
      schema: [
        { group: 'Wheelchair Dimensions' },
        number('chairScale', 'Overall Scale', 0.8, 1.2, 1, '×'),
        number('seatWidth', 'Seat Width', 0.36, 0.56, performance ? 0.42 : 0.46),
        number('seatDepth', 'Seat Depth', 0.36, 0.53, 0.44),
        number('backrestHeight', 'Backrest Height', 0.23, 0.62, powered ? 0.54 : medical ? 0.43 : 0.32),
        number('frameWidth', 'Frame Width', 0.36, 0.54, powered ? 0.50 : 0.42),
        number('rearDiameter', 'Drive Wheel Diameter', powered ? 0.28 : 0.53, powered ? 0.46 : 0.72, type.wheels),
        number('casterDiameter', 'Front Caster Diameter', 0.08, 0.20, type.casters),
        ...(!powered && !medical ? [number('wheelCamber', 'Wheel Camber', 0, performance ? 18 : 9, type.camber, '°', 1)] : []),
        { group: 'Wheelchair Hardware Options' },
        { key: 'chairTireColor', name: 'Tire Color', type: 'color', default: '#1e2227' },
        ...(medical ? [flag('armrests', 'Armrests', true), flag('pushHandles', 'Push Handles', true),
          choice('footrests', 'Footrests', 'split', [['split', 'Split Footrests'], ['plate', 'Full Footplate']])] : []),
        ...(powered ? [choice('joystickSide', 'Joystick Hand', 'right', [['left', 'Left'], ['right', 'Right']]), flag('headrest', 'Headrest')] : [
          choice('wheelCover', 'Wheel Style', 'spokes', [['spokes', 'Spokes'], ['solid', 'Solid Covers']])
        ]),
        ...(!powered && !medical ? [flag('stabilizers', 'Rear Stabilizers', performance)] : []),
        ...(performance ? [flag('angularPanels', 'Angular Accent Panels')] : [])
      ],
      presets: type.palettes.map(([suffix, name, frameColor, secondaryColor, primaryColor, accentColor]) => ({
        id: `${id}_${suffix}`, label: `${type.label} Wheelchair · ${name}`, condition: 'clean',
        variationMode: 'none', frameMaterial: 'painted_steel', primaryMaterial: 'painted_steel',
        secondaryMaterial: 'upholstery_fabric', accentMaterial: 'painted_steel',
        frameColor, secondaryColor, primaryColor, accentColor,
        params: performance && suffix !== 'graphite_silver' ? { wheelCover: 'solid', angularPanels: true } : {}
      })),
      buildGeometry: (group, cfg, batch, mats, meta) => buildWheelchair(group, cfg, mats, meta, type)
    });
  }
}

import { clamp, roundNum } from '../utils.js';
import { registerSpecialtyFamily } from '../core/registry.js';
import { registerParkingGarageFamily } from './parking-garage/index.js';
import {
  registerAnchor,
  registerBuildingFootprint,
  registerEntranceClearance,
  registerLaneClearance,
  registerRoofBound
} from '../core/placement-anchors.js';
import { solidMaterial, surfaceMaterial, emissiveMaterial, glassMaterial } from '../materials/materials.js';
import {
  addBox,
  addCylinder,
  addStandardBuildingShell,
  addSignboardUnit
} from '../geometry/arch-primitives.js';

function addTransitClockBadge(parent, x, y, z, radius, trimMat, faceMat) {
  addCylinder(parent, x, y, z, radius + 0.08, radius + 0.08, 0.14, trimMat, 12, { rotX: Math.PI / 2 });
  addCylinder(parent, x, y, z + 0.06, radius, radius, 0.06, faceMat, 12, { rotX: Math.PI / 2, cast: false });
}

function buildTransitStationStructure(ctx) {
  const { cfg, mainBuildingGroup, attachedGroup, placementCtx } = ctx;
  const w = clamp(cfg.width || 22, 10, 48);
  const d = clamp(cfg.depth || 9.5, 6, 24);
  const fh = cfg.floorHeight || 4.4;
  const mode = cfg.transitMode || 'bus_terminal';
  const bays = clamp(cfg.platformBays || 3, 2, 5);

  const shell = addStandardBuildingShell(mainBuildingGroup, ctx, {
    width: w,
    depth: d,
    floors: 1,
    floorHeight: fh,
    forceStorefront: true,
    entranceCount: 2,
    entranceAwning: false,
    signY: fh - 0.36
  });
  ctx.entrances.push(...shell.entrances);

  const steelMat = solidMaterial(cfg.trimColor || '#26323d');
  const accentMat = solidMaterial(cfg.accentColor || '#1f77b4');
  const glassMat = glassMaterial(cfg.glassColor, cfg.lightingTime === 'night', { lightingTime: cfg.lightingTime });
  const clockFaceMat = emissiveMaterial('#fff4d6', 0.9, cfg.lightingTime);
  const concMat = surfaceMaterial('concrete', '#8c949c', cfg.condition, cfg.seed + 13, 3, 2);

  // Projecting station clock & illuminated destination sign on headhouse front
  addTransitClockBadge(attachedGroup, 0, fh + 0.55, d * 0.5 + 0.16, 0.65, steelMat, clockFaceMat);

  let topY = shell.roofTopY + 1.25;
  let totalDepth = d;
  let totalSpanW = w;

  if (mode === 'elevated_metro') {
    // Upper Elevated Viaduct Concourse Deck carried on concrete piers
    const deckY = fh + 2.2;
    const deckW = Math.max(w + 8, 28);
    const deckD = 7.4;
    addBox(attachedGroup, 0, deckY, -0.5, deckW, 0.48, deckD, concMat);
    for (const px of [-deckW * 0.36, -deckW * 0.12, deckW * 0.12, deckW * 0.36]) {
      addCylinder(attachedGroup, px, deckY * 0.5, -0.5, 0.55, 0.65, deckY, concMat, 8);
    }
    // Elevated glass concourse canopy + rail guideway track beams
    addBox(attachedGroup, 0, deckY + 2.6, -0.5, deckW * 0.86, 0.22, deckD * 0.92, steelMat);
    addBox(attachedGroup, 0, deckY + 1.4, -0.5 + deckD * 0.44, deckW * 0.86, 2.1, 0.14, glassMat);
    addBox(attachedGroup, 0, deckY + 0.34, -0.5 + deckD * 0.34, deckW, 0.12, 0.25, accentMat);
    totalSpanW = deckW;
    topY = deckY + 3.0;
  } else if (mode === 'subway_headhouse') {
    // Bold angled steel-and-glass station pavilion canopy extending over front plaza
    addBox(attachedGroup, 0, fh + 0.45, d * 0.5 + 1.6, w * 0.92, 0.22, 4.0, steelMat);
    addBox(attachedGroup, -w * 0.38, fh * 0.52, d * 0.5 + 3.3, 0.26, fh, 0.26, accentMat);
    addBox(attachedGroup, w * 0.38, fh * 0.52, d * 0.5 + 3.3, 0.26, fh, 0.26, accentMat);
    addSignboardUnit(attachedGroup, 0, fh + 0.62, d * 0.5 + 3.62, 5.2, 0.72, cfg.signText || 'Metro Station', '#16202a', '#ffd166', cfg);
    totalDepth = d + 3.8;
  } else if (cfg.includePlatformCanopy !== false) {
    // Bus Terminal / Union Rail Boarding Islands + Cantilever Canopy on Rear Side
    const platW = Math.max(w, bays * 5.4);
    const platD = 6.2;
    const pz = -d * 0.5 - platD * 0.5 - 0.1;
    addBox(attachedGroup, 0, 0.12, pz, platW, 0.24, platD, concMat);
    // Yellow passenger safety edge strip
    addBox(attachedGroup, 0, 0.245, pz - platD * 0.44, platW, 0.04, 0.34, solidMaterial('#f2c14e'), { cast: false });
    // Cantilevered steel boarding roof over platform bays
    addBox(attachedGroup, 0, 3.85, pz, platW, 0.22, platD * 0.88, steelMat);
    for (let b = 0; b <= bays; b++) {
      const bx = -platW * 0.44 + (b / bays) * (platW * 0.88);
      addBox(attachedGroup, bx, 1.95, pz + platD * 0.2, 0.24, 3.7, 0.24, accentMat);
    }
    registerBuildingFootprint(placementCtx, {
      id: 'transit_boarding_platform',
      minX: -platW * 0.5,
      maxX: platW * 0.5,
      minZ: pz - platD * 0.5,
      maxZ: pz + platD * 0.5,
      maxY: 4.1
    });
    registerLaneClearance(placementCtx, {
      id: 'transit_bus_rail_lane',
      kind: 'bus_lane',
      minX: -platW * 0.55,
      maxX: platW * 0.55,
      minZ: pz - platD * 0.5 - 4.2,
      maxZ: pz - platD * 0.5
    });
    registerAnchor(placementCtx, {
      id: 'transit_platform_shelter',
      category: 'sidewalk',
      position: [-platW * 0.22, 0.24, pz],
      surfaceY: 0.24,
      rotationY: Math.PI
    });
    registerAnchor(placementCtx, {
      id: 'transit_platform_board',
      category: 'sidewalk',
      position: [platW * 0.22, 0.24, pz + 0.5],
      surfaceY: 0.24,
      rotationY: 0
    });
    totalSpanW = Math.max(w, platW);
    totalDepth = d + platD + 1.0;
  }

  registerBuildingFootprint(placementCtx, { id: 'transit_headhouse', minX: -w * 0.5, maxX: w * 0.5, minZ: -d * 0.5, maxZ: d * 0.5, maxY: fh });
  registerRoofBound(placementCtx, { id: 'main_roof', minX: -w * 0.45, maxX: w * 0.45, minZ: -d * 0.45, maxZ: d * 0.45, y: shell.roofTopY });

  ctx.roofTopY = shell.roofTopY;
  ctx.buildingBounds = { width: totalSpanW, depth: totalDepth, height: topY };
  ctx.lotOptions = { rearMargin: 5.2 };
}

function planTransitStationObjects(ctx, lotLayout) {
  const { cfg } = ctx;
  const specs = [
    { familyId: 'transit_shelter', presetId: 'transit_ticket_vending_machine', groupKey: 'site_amenities', anchorId: 'entrance_main', localOffset: [-2.6, 0, 0.8] },
    { familyId: 'bike_rack', presetId: 'city_bike_share_dock_station', groupKey: 'site_amenities', anchorId: 'sidewalk_front_right', localOffset: [-1.8, 0, 0] },
    { familyId: 'bollard_railing', presetId: 'downtown_street_clock', groupKey: 'signage_lighting', anchorId: 'sidewalk_front_left', localOffset: [1.5, 0, 0] },
    { familyId: 'newspaper_box', presetId: 'quad_newspaper_box_row', groupKey: 'site_amenities', anchorId: 'entrance_main', localOffset: [3.4, 0, 0.8] }
  ];
  if (cfg.transitMode === 'subway_headhouse') {
    specs.push({
      familyId: 'transit_shelter',
      presetId: 'subway_stair_entrance_railing',
      groupKey: 'site_amenities',
      anchorId: 'sidewalk_front_left',
      localOffset: [3.2, 0, -1.6]
    });
  } else if (cfg.includePlatformCanopy !== false && cfg.transitMode !== 'elevated_metro') {
    specs.push(
      { familyId: 'transit_shelter', presetId: 'metro_glass_bus_shelter', groupKey: 'site_amenities', anchorId: 'transit_platform_shelter', localOffset: [0, 0, 0], allowInsideBuilding: true },
      { familyId: 'transit_shelter', presetId: 'electronic_bus_arrival_board', groupKey: 'signage_lighting', anchorId: 'transit_platform_board', localOffset: [0, 0, 0], allowInsideBuilding: true }
    );
  }
  if (cfg.includeRoadsideSign && lotLayout.enabled) {
    specs.push({ familyId: 'newspaper_box', presetId: 'illuminated_city_ad_totem', groupKey: 'signage_lighting', anchorId: 'roadside_sign_corner', localOffset: [0, 0, 0] });
  }
  return specs;
}

registerSpecialtyFamily({
  id: 'transit_station',
  categoryId: 'automotive_transport',
  categories: ['automotive_transport', 'municipal_community'],
  label: 'Transit Stations & Bus Terminals',
  description: 'Municipal bus terminals, historic union rail depots, elevated metro viaduct stations, and subway plaza headhouses.',
  environmentTags: ['transit', 'downtown', 'urban', 'civic'],
  supportedLotTypes: ['standalone_commercial', 'civic_plaza', 'roadside_service', 'compact_urban', 'none'],
  defaultObjectGroups: ['site_amenities', 'signage_lighting', 'seating_patio', 'rooftop_mep'],
  featureSchema: [
    {
      key: 'transitMode',
      label: 'Transit Station Mode',
      type: 'select',
      options: [
        ['bus_terminal', 'Municipal Bus Terminal'],
        ['train_depot', 'Rail / Union Depot'],
        ['elevated_metro', 'Elevated Metro Station'],
        ['subway_headhouse', 'Subway Plaza Headhouse']
      ]
    },
    { key: 'platformBays', label: 'Boarding Platform Bays', type: 'range', min: 2, max: 5, step: 1 },
    { key: 'includePlatformCanopy', label: 'Covered Boarding Platform', type: 'boolean' }
  ],
  defaults: {
    width: 22,
    depth: 9.5,
    floors: 1,
    floorHeight: 4.5,
    exteriorMaterial: 'concrete',
    primaryColor: '#7a8794',
    secondaryColor: '#d9dfe6',
    trimColor: '#22303d',
    accentColor: '#1f77b4',
    signText: 'Central Transit Terminal',
    transitMode: 'bus_terminal',
    platformBays: 3,
    includePlatformCanopy: true,
    lotType: 'standalone_commercial',
    lotWidth: 46,
    lotDepth: 34,
    frontSetback: 8.5,
    parkingCount: 4
  },
  presets: [
    {
      id: 'municipal_bus_terminal',
      label: 'Municipal Bus Terminal',
      environmentTags: ['transit', 'urban'],
      params: { width: 22, depth: 9.5, transitMode: 'bus_terminal', platformBays: 4, primaryColor: '#6f7c88', accentColor: '#2563eb', signText: 'Central Bus Terminal' }
    },
    {
      id: 'elevated_metro_station',
      label: 'Elevated Metro Viaduct Station',
      environmentTags: ['transit', 'downtown'],
      params: { width: 16, depth: 8.5, transitMode: 'elevated_metro', primaryColor: '#566473', accentColor: '#e85d04', signText: 'Skyrail Metro Station', lotType: 'civic_plaza' }
    },
    {
      id: 'historic_union_train_depot',
      label: 'Historic Brick Union Rail Depot',
      environmentTags: ['transit', 'retro', 'civic'],
      params: { width: 24, depth: 10.5, floorHeight: 4.8, architecturalEra: 'early_20th', transitMode: 'train_depot', exteriorMaterial: 'brick', primaryColor: '#8d4337', trimColor: '#dcd2c0', windowStyle: 'arched', roofStyle: 'hip', platformBays: 4, signText: 'Union Rail Depot' }
    },
    {
      id: 'modern_intermodal_transit_hub',
      label: 'Modern Intermodal Transit Hub',
      environmentTags: ['transit', 'downtown', 'superhero_city'],
      params: { width: 26, depth: 11, floorHeight: 4.8, transitMode: 'bus_terminal', exteriorMaterial: 'glass', primaryColor: '#486581', accentColor: '#00a8e8', windowStyle: 'modern', platformBays: 5, signText: 'Paragon Transit Center', lotWidth: 54, lotDepth: 38 }
    },
    {
      id: 'subway_plaza_headhouse',
      label: 'Urban Subway Plaza Headhouse',
      environmentTags: ['transit', 'downtown', 'urban'],
      params: { width: 13, depth: 8, floorHeight: 4.2, transitMode: 'subway_headhouse', exteriorMaterial: 'glass', primaryColor: '#364958', accentColor: '#22c55e', lotType: 'civic_plaza', lotWidth: 30, lotDepth: 26, signText: 'Downtown Metro Entrance' }
    }
  ],
  buildStructure: buildTransitStationStructure,
  planObjects: planTransitStationObjects
});

registerParkingGarageFamily();

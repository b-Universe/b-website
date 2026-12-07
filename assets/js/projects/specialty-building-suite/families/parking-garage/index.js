import { registerSpecialtyFamily } from '../../core/registry.js';
import {
  PARKING_GARAGE_DEFAULTS,
  PARKING_GARAGE_SCHEMA,
  PARKING_GARAGE_PRESETS
} from './config.js';
import { solveParkingGarageLayout } from './layout-solver.js';
import {
  buildParkingGarageGeometry,
  planParkingGarageLayerCObjects
} from './geometry-builder.js';

function buildParkingGarageStructure(ctx) {
  const layout = solveParkingGarageLayout(ctx.cfg);
  ctx._parkingGarageLayout = layout;
  ctx.collision = layout.collision;
  ctx.proxyBoxesMeters = layout.proxyBoxesMeters;
  ctx.parkingGarageMeta = {
    dimensions: layout.dimensions,
    edgeModes: layout.edgeModes,
    portal: layout.portal,
    aisle: layout.aisle,
    ramps: layout.ramps.map(({ collisionBoxes, ...rest }) => rest),
    spiralTower: layout.spiralTower,
    stairwells: layout.stairwells.map(({ collisionBoxes, ...rest }) => rest),
    elevators: layout.elevators.map(({ collisionBoxes, ...rest }) => rest),
    lobby: layout.lobby,
    parkingSpaces: layout.parkingSpaces,
    rooftop: layout.rooftop,
    connections: layout.connections,
    gameplayMarkers: layout.gameplayMarkers,
    validationWarnings: layout.validationWarnings
  };
  buildParkingGarageGeometry(ctx, layout);
}

function planParkingGarageObjects(ctx, lotLayout) {
  return planParkingGarageLayerCObjects(ctx, lotLayout, ctx._parkingGarageLayout);
}

export function registerParkingGarageFamily() {
  registerSpecialtyFamily({
    id: 'parking_garage',
    categoryId: 'automotive_transport',
    categories: ['automotive_transport', 'commercial_services'],
    label: 'Multi-Story Parking Garages',
    description: 'Traversable multi-level concrete, steel, and aerial parking structures with functional ramps, stairwells, elevator-ready cores, signage, and parking space metadata.',
    environmentTags: ['downtown', 'urban', 'medical', 'transit', 'industrial', 'superhero_city'],
    supportedLotTypes: ['compact_urban', 'standalone_commercial', 'corner_commercial', 'industrial_service', 'none'],
    defaultObjectGroups: ['site_amenities', 'rooftop_mep', 'signage_lighting', 'waste_utility'],
    minWidth: 14,
    maxWidth: 56,
    minDepth: 12,
    maxDepth: 42,
    featureSchema: PARKING_GARAGE_SCHEMA,
    defaults: PARKING_GARAGE_DEFAULTS,
    presets: PARKING_GARAGE_PRESETS,
    buildStructure: buildParkingGarageStructure,
    planObjects: planParkingGarageObjects
  });
}

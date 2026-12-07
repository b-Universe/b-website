export const PARKING_GARAGE_DEFAULTS = {
    width: 24,
    depth: 18,
    floors: 4,
    deckLevels: 4,
    floorHeight: 3.8,
    slabThickness: 0.28,
    beamDepth: 0.34,
    entranceClearance: 2.8,
    rampClearance: 2.7,
    columnSpacing: 7.5,
    laneWidth: 6.0,
    stallWidth: 2.65,
    stallLength: 5.2,
    exteriorMaterial: 'concrete',
    primaryColor: '#8d959d',
    secondaryColor: '#b7c0c8',
    trimColor: '#2e3842',
    accentColor: '#f2c14e',
    glassColor: '#4e83a6',
    signText: 'Downtown Parking Deck',
    lotType: 'compact_urban',
    lotWidth: 34,
    lotDepth: 28,
    frontSetback: 6.0,
    parkingCount: 0,
    includeRooftopHvac: false,
    includeUtilityPipes: false,
    includeSecurityCameras: false,

    // General Structure
    garageStyle: 'open_concrete_deck',
    structuralSystem: 'cast_in_place_frame',

    // Parking Layout
    parkingLayoutStyle: 'standard_rows',
    parkingStripeColor: 'yellow',
    parkingAngle: '90',
    accessibleRatio: 0.08,
    evBayCount: 2,
    familyBayCount: 0,
    deliveryBayCount: 0,
    vipBayCount: 0,
    motorcycleBayCount: 2,
    compactRatio: 0.15,
    reservedCount: 2,
    includeRideshareZone: false,
    includeFloorMarkings: true,

    // Ramps and Vehicle Navigation
    rampLayout: 'side_mounted',
    rampWidth: 4.4,
    rampInclineDeg: 8.5,
    spiralCoreRadius: 2.8,
    rampDirection: 'counter_clockwise',
    rampGuardrails: true,

    // Entrances and Exits
    entranceMode: 'split_entry_exit',
    paidAccessMode: 'automated_kiosk',
    payBoothLocation: 'none',
    payBoothLaneCount: 1,
    includeInteriorPayStation: true,
    barrierMountSide: 'left',
    includeClearanceBar: true,
    includeEntranceBollards: true,
    includePedestrianEntry: true,
    includeRetailGround: false,

    // Pedestrian Access
    includeProtectedWalkways: true,
    includeEmergencyExits: true,
    includePedestrianCrossings: true,

    // Elevators and Stairwells
    stairwellMode: 'enclosed_concrete',
    elevatorMode: 'ready_shaft',
    coreCorner: 'front_right',

    // Exterior Walls and Edges
    groundWallCoverage: 'partial_retaining',
    upperPerimeterStyle: 'concrete_spandrel',
    edgeNorth: 'open_perimeter',
    edgeSouth: 'open_perimeter',
    edgeEast: 'open_perimeter',
    edgeWest: 'open_perimeter',

    // Rooftop Configuration
    rooftopMode: 'open_parking',
    includeRoofSolar: false,
    includeRoofUtilityFence: true,
    aerialPadCount: 2,
    aerialPermitHook: 'aerial_parking_permit',

    // Utilities
    utilityDensity: 0.65,
    includeFireSuppression: true,
    includeDrainageRisers: true,
    includeVentilationFans: true,
    includeElectricalRoom: true,

    // Lighting
    lightingFixtureStyle: 'fluorescent_strip',
    includeStairLighting: true,
    includeRooftopLights: true,
    includeExitSigns: true,

    // Signage and Artwork
    rateText: '$4/Hr · Max $24',
    includeAdPosters: true,
    includeFloorSigns: true,
    includeRooftopSign: false,
    includeInteriorWayfinding: true,
    includeRoadMarkings: true,
    includeTrafficSigns: true,

    // Environmental Details
    detailDensity: 0.7,
    includeWheelStops: true,
    includeTrafficMirrors: true,
    includeFloorStains: true,
    includeCombatCover: true,
    includeGameplayMarkers: false,

    // Vehicle Population Preview
    previewOccupancy: '0',
    previewVehicleSeed: 401,

    // Experimental Building Connections
    experimentalConnectionsEnabled: false,
    connectionEdge: 'east',
    connectionFloorStart: 1,
    connectionFloorEnd: 2,
    connectionOffset: 0,
    connectionWidth: 3.0,
    connectionHeight: 2.8,
    connectionDoorwayType: 'double_glass_airlock',
    connectionHasLobby: true,
    connectionMatched: false,

    // Metadata and Validation / View Helpers
    isolatedFloor: -1,
    overlayParkingSpaces: false,
    overlayDrivingLanes: false,
    overlayFloorOpenings: false,
    overlayCollisionBoxes: false,
    overlayClearance: false,
    overlayPedestrianRoutes: false,
    overlayBuildingConnections: false,
    overlayGameplayMarkers: false
};

export const PARKING_GARAGE_SCHEMA = [
    { group: 'General Structure', groupOrder: 1, defaultOpen: true },
    {
        key: 'deckLevels',
        label: 'Total Garage Decks',
        type: 'range',
        min: 2,
        max: 8,
        step: 1,
        tooltip: 'Total parking levels including ground deck and rooftop deck.'
    },
    {
        key: 'garageStyle',
        label: 'Architectural Style',
        type: 'select',
        options: [
            ['open_concrete_deck', 'Open Concrete Deck'],
            ['modern_commercial', 'Modern Commercial Facade'],
            ['municipal_civic', 'Municipal Civic Structure'],
            ['industrial_heavy', 'Industrial Heavy Frame'],
            ['brutalist_ribbed', 'Brutalist Ribbed Concrete'],
            ['aerial_skyport', 'Aerial Skyport Deck']
        ],
        tooltip: 'Controls structural spandrel, column, and facade framing style.'
    },
    {
        key: 'structuralSystem',
        label: 'Structural Frame',
        type: 'select',
        options: [
            ['cast_in_place_frame', 'Cast-In-Place Concrete Frame'],
            ['precast_double_tee', 'Precast Double-Tee Beams'],
            ['steel_composite', 'Exposed Steel Composite']
        ]
    },

    { group: 'Floors And Dimensions', groupOrder: 2, defaultOpen: true },
    {
        key: 'slabThickness',
        label: 'Floor Slab Thickness',
        type: 'range',
        min: 0.2,
        max: 0.5,
        step: 0.02,
        unit: 'm',
        tooltip: 'Structural concrete slab thickness per elevated deck.'
    },
    {
        key: 'beamDepth',
        label: 'Ceiling Beam Depth',
        type: 'range',
        min: 0.16,
        max: 0.65,
        step: 0.02,
        unit: 'm'
    },
    {
        key: 'entranceClearance',
        label: 'Entrance Clearance',
        type: 'range',
        min: 2.2,
        max: 4.8,
        step: 0.1,
        unit: 'm',
        tooltip: 'Clear height beneath ground portal header and clearance bar.'
    },
    {
        key: 'rampClearance',
        label: 'Ramp Headroom Clearance',
        type: 'range',
        min: 2.2,
        max: 4.8,
        step: 0.1,
        unit: 'm',
        tooltip: 'Minimum unobstructed headroom maintained along every ramp.'
    },
    {
        key: 'columnSpacing',
        label: 'Column Bay Spacing',
        type: 'range',
        min: 5.5,
        max: 12.0,
        step: 0.5,
        unit: 'm'
    },
    {
        key: 'laneWidth',
        label: 'Driving Aisle Width',
        type: 'range',
        min: 3.6,
        max: 8.0,
        step: 0.2,
        unit: 'm'
    },
    {
        key: 'stallWidth',
        label: 'Parking Space Width',
        type: 'range',
        min: 2.3,
        max: 3.6,
        step: 0.05,
        unit: 'm'
    },
    {
        key: 'stallLength',
        label: 'Parking Space Length',
        type: 'range',
        min: 4.4,
        max: 7.0,
        step: 0.1,
        unit: 'm'
    },

    { group: 'Parking Layout', groupOrder: 3 },
    {
        key: 'parkingLayoutStyle',
        label: 'Parking Stall Pattern',
        type: 'select',
        options: [
            ['standard_rows', 'Standard Aisle Rows'],
            ['double_loaded_island', 'Double-Loaded Center Island'],
            ['perimeter_only', 'Perimeter Bays Only'],
            ['high_density_compact', 'High-Density Compact Grid']
        ]
    },
    {
        key: 'parkingStripeColor',
        label: 'Stall Striping Color',
        type: 'select',
        options: [
            ['yellow', 'Safety Yellow'],
            ['white', 'Crisp White'],
            ['accent', 'Building Accent'],
            ['high_contrast', 'High-Contrast Cyan & Yellow']
        ]
    },
    {
        key: 'parkingAngle',
        label: 'Parking Stall Angle',
        type: 'select',
        options: [
            ['90', '90 Degrees (Perpendicular)'],
            ['60', '60 Degrees (Angled)'],
            ['45', '45 Degrees (Angled)'],
            ['0', '0 Degrees (Parallel)']
        ]
    },
    { key: 'accessibleRatio', label: 'Accessible Stall Share', type: 'range', min: 0, max: 0.25, step: 0.02 },
    { key: 'evBayCount', label: 'Electric Charging Bays', type: 'range', min: 0, max: 12, step: 1 },
    { key: 'familyBayCount', label: 'Family & Stroller Bays', type: 'range', min: 0, max: 8, step: 1 },
    { key: 'deliveryBayCount', label: 'Delivery & Loading Bays', type: 'range', min: 0, max: 4, step: 1 },
    { key: 'vipBayCount', label: 'Priority & Vip Bays', type: 'range', min: 0, max: 8, step: 1 },
    { key: 'motorcycleBayCount', label: 'Motorcycle Bays', type: 'range', min: 0, max: 8, step: 1 },
    { key: 'compactRatio', label: 'Compact Stall Share', type: 'range', min: 0, max: 0.4, step: 0.05 },
    { key: 'reservedCount', label: 'Reserved Stalls', type: 'range', min: 0, max: 10, step: 1 },
    { key: 'includeRideshareZone', label: 'Rideshare Drop-Off Zone', type: 'boolean' },
    { key: 'includeFloorMarkings', label: 'Pavement Striping & Arrows', type: 'boolean' },

    { group: 'Ramps And Vehicle Navigation', groupOrder: 4, defaultOpen: true },
    {
        key: 'rampLayout',
        label: 'Ramp Configuration',
        type: 'select',
        options: [
            ['side_mounted', 'Side-Mounted Continuous Ramp'],
            ['straight_internal', 'Straight Internal Ramp'],
            ['alternating_switchback', 'Alternating Switchback Ramps'],
            ['parallel_dual', 'Parallel Up/Down Ramps'],
            ['central', 'Central Express Ramp'],
            ['exterior', 'Exterior Attached Ramp'],
            ['split_level', 'Split-Level Half Ramps'],
            ['spiral', 'Spiral Helical Tower']
        ]
    },
    { key: 'rampWidth', label: 'Ramp Width', type: 'range', min: 3.2, max: 7.2, step: 0.2, unit: 'm' },
    { key: 'rampInclineDeg', label: 'Ramp Incline Angle', type: 'range', min: 5.5, max: 14.0, step: 0.5, unit: 'deg' },
    {
        key: 'spiralCoreRadius',
        label: 'Spiral Core Radius',
        type: 'range',
        min: 2.2,
        max: 5.5,
        step: 0.1,
        unit: 'm',
        tooltip: 'Minimum inner concrete core radius for spiral helical ramps (auto-expands for tall floors or gentler gradients).'
    },
    {
        key: 'rampDirection',
        label: 'Circulation Direction',
        type: 'select',
        options: [
            ['counter_clockwise', 'Counter-Clockwise Loop'],
            ['clockwise', 'Clockwise Loop']
        ]
    },
    { key: 'rampGuardrails', label: 'Ramp Edge Curbs & Guardrails', type: 'boolean' },

    { group: 'Entrances And Exits', groupOrder: 5, defaultOpen: true },
    {
        key: 'entranceMode',
        label: 'Vehicle Portal Layout',
        type: 'select',
        options: [
            ['split_entry_exit', 'Split Entry & Exit Lanes'],
            ['combined_two_way', 'Combined Two-Way Portal'],
            ['single_lane', 'Single-Lane Entry Portal'],
            ['open_free_flow', 'Wide Open Free-Flow Bay']
        ]
    },
    {
        key: 'paidAccessMode',
        label: 'Gate & Payment Control',
        type: 'select',
        options: [
            ['automated_kiosk', 'Automated Kiosk + Barrier Arm'],
            ['gated_booth', 'Attendant Booth + Barrier Arm'],
            ['free_open', 'Free / Open Access (No Gate)']
        ]
    },
    {
        key: 'payBoothLocation',
        label: 'Pay Booth Placement',
        type: 'select',
        options: [
            ['none', 'Auto / Kiosk Only'],
            ['interior_entry', 'Interior Entry Plaza'],
            ['exterior_plaza', 'Exterior Gate Plaza'],
            ['dual_interior_exterior', 'Dual Interior + Exterior Booths']
        ]
    },
    {
        key: 'payBoothLaneCount',
        label: 'Pay Booth Gate Lanes',
        type: 'range',
        min: 1,
        max: 4,
        step: 1,
        tooltip: 'Number of vehicle toll/gate lanes (wide lots support 2 to 4 lanes).'
    },
    { key: 'includeInteriorPayStation', label: 'Interior Card Pay Station', type: 'boolean' },
    {
        key: 'barrierMountSide',
        label: 'Barrier Arm Mount Side',
        type: 'select',
        options: [
            ['left', 'Left-Mounted Housing'],
            ['right', 'Right-Mounted Housing']
        ]
    },
    { key: 'includeClearanceBar', label: 'Suspended Clearance Bar', type: 'boolean' },
    { key: 'includeEntranceBollards', label: 'Entrance Protective Bollards', type: 'boolean' },
    { key: 'includePedestrianEntry', label: 'Dedicated Pedestrian Doorway', type: 'boolean' },
    { key: 'includeRetailGround', label: 'Enclosed Ground Retail Bay', type: 'boolean' },

    { group: 'Pedestrian Access', groupOrder: 6 },
    { key: 'includeProtectedWalkways', label: 'Protected Pedestrian Walkways', type: 'boolean' },
    { key: 'includeEmergencyExits', label: 'Emergency Exit Doors', type: 'boolean' },
    { key: 'includePedestrianCrossings', label: 'Crosswalk Striping', type: 'boolean' },

    { group: 'Elevators And Stairwells', groupOrder: 7 },
    {
        key: 'stairwellMode',
        label: 'Stairwell Configuration',
        type: 'select',
        options: [
            ['enclosed_concrete', 'Enclosed Concrete Stair Tower'],
            ['open_industrial', 'Open Industrial Steel Stairs'],
            ['external_attached', 'External Attached Stair Tower'],
            ['dual_cores', 'Dual Opposite Stair Cores'],
            ['none', 'No Stairwell']
        ]
    },
    {
        key: 'elevatorMode',
        label: 'Elevator Core Readiness',
        type: 'select',
        options: [
            ['ready_shaft', 'Concrete Elevator-Ready Shaft'],
            ['glass_scenic', 'Scenic Glass Hoistway Shaft'],
            ['freight_core', 'Heavy Freight Lift Shaft'],
            ['none', 'No Elevator Shaft']
        ]
    },
    {
        key: 'coreCorner',
        label: 'Vertical Core Corner',
        type: 'select',
        options: [
            ['front_right', 'Front Right Corner'],
            ['front_left', 'Front Left Corner'],
            ['rear_right', 'Rear Right Corner'],
            ['rear_left', 'Rear Left Corner']
        ]
    },

    { group: 'Exterior Walls And Edges', groupOrder: 8 },
    {
        key: 'groundWallCoverage',
        label: 'Ground Perimeter Walls',
        type: 'select',
        options: [
            ['partial_retaining', 'Partial Retaining Walls'],
            ['full_enclosed', 'Full Enclosed Ground Perimeter'],
            ['open_pillars', 'Open Structural Pillars'],
            ['retail_corner', 'Corner Retail + Retaining Wall']
        ]
    },
    {
        key: 'upperPerimeterStyle',
        label: 'Upper Deck Barrier Style',
        type: 'select',
        options: [
            ['concrete_spandrel', 'Concrete Spandrel Panels'],
            ['cable_guardrail', 'Open Steel Cable Guardrails'],
            ['louvered_screen', 'Architectural Louvered Screen'],
            ['full_wall', 'Full Solid Wall With Vents']
        ]
    },
    {
        key: 'edgeNorth',
        label: 'Rear (-Z) Edge Mode',
        type: 'select',
        options: [
            ['open_perimeter', 'Standard Open Perimeter'],
            ['partial_wall', 'Partial Perimeter Wall'],
            ['full_wall', 'Full Exterior Wall'],
            ['flush_attachment', 'Flush Attachment Edge'],
            ['building_connection', 'Building Connection Edge'],
            ['pedestrian_bridge', 'Pedestrian Bridge Edge'],
            ['external_core', 'External Stair/Lift Edge']
        ]
    },
    {
        key: 'edgeSouth',
        label: 'Front (+Z) Edge Mode',
        type: 'select',
        options: [
            ['open_perimeter', 'Standard Open Perimeter'],
            ['partial_wall', 'Partial Perimeter Wall'],
            ['full_wall', 'Full Exterior Wall'],
            ['flush_attachment', 'Flush Attachment Edge']
        ]
    },
    {
        key: 'edgeEast',
        label: 'Right (+X) Edge Mode',
        type: 'select',
        options: [
            ['open_perimeter', 'Standard Open Perimeter'],
            ['partial_wall', 'Partial Perimeter Wall'],
            ['full_wall', 'Full Exterior Wall'],
            ['flush_attachment', 'Flush Attachment Edge'],
            ['building_connection', 'Building Connection Edge'],
            ['pedestrian_bridge', 'Pedestrian Bridge Edge'],
            ['external_core', 'External Stair/Lift Edge']
        ]
    },
    {
        key: 'edgeWest',
        label: 'Left (-X) Edge Mode',
        type: 'select',
        options: [
            ['open_perimeter', 'Standard Open Perimeter'],
            ['partial_wall', 'Partial Perimeter Wall'],
            ['full_wall', 'Full Exterior Wall'],
            ['flush_attachment', 'Flush Attachment Edge'],
            ['building_connection', 'Building Connection Edge'],
            ['pedestrian_bridge', 'Pedestrian Bridge Edge'],
            ['external_core', 'External Stair/Lift Edge']
        ]
    },

    { group: 'Rooftop Configuration', groupOrder: 9, defaultOpen: true },
    {
        key: 'rooftopMode',
        label: 'Rooftop Mode',
        type: 'select',
        options: [
            ['open_parking', 'Open Rooftop Parking'],
            ['flying_vehicle', 'Flying Vehicle Landing Deck'],
            ['restricted_utility', 'Restricted Utility Rooftop'],
            ['closed', 'Closed Non-Public Roof'],
            ['mixed', 'Mixed Parking & Utility Deck']
        ]
    },
    { key: 'includeRoofSolar', label: 'Rooftop Solar Panel Canopy', type: 'boolean' },
    { key: 'includeRoofUtilityFence', label: 'Fenced Utility Compound', type: 'boolean' },
    { key: 'aerialPadCount', label: 'Aerial Landing Pads', type: 'range', min: 1, max: 4, step: 1 },
    {
        key: 'aerialPermitHook',
        label: 'Aerial Access Permit Rule',
        type: 'select',
        options: [
            ['aerial_parking_permit', 'Standard Aerial Parking Permit'],
            ['commercial_flight_clearance', 'Commercial Flight Clearance'],
            ['public_hover_access', 'Public Hover Access']
        ]
    },

    { group: 'Utilities', groupOrder: 10 },
    { key: 'utilityDensity', label: 'Utility Detail Density', type: 'range', min: 0, max: 1, step: 0.05 },
    { key: 'includeFireSuppression', label: 'Fire Standpipes & Sprinklers', type: 'boolean' },
    { key: 'includeDrainageRisers', label: 'Aligned Drainage Risers', type: 'boolean' },
    { key: 'includeVentilationFans', label: 'Exhaust Ventilation Fans', type: 'boolean' },
    { key: 'includeElectricalRoom', label: 'Electrical Switchgear Room', type: 'boolean' },

    { group: 'Lighting', groupOrder: 11 },
    {
        key: 'lightingFixtureStyle',
        label: 'Interior Light Fixtures',
        type: 'select',
        options: [
            ['fluorescent_strip', 'Ceiling Fluorescent Strips'],
            ['led_bar', 'Modern Linear Led Bars'],
            ['industrial_pendant', 'Industrial Cage Pendants']
        ]
    },
    { key: 'includeStairLighting', label: 'Stairwell & Lobby Lighting', type: 'boolean' },
    { key: 'includeRooftopLights', label: 'Rooftop Light Masts', type: 'boolean' },
    { key: 'includeExitSigns', label: 'Illuminated Exit Signs', type: 'boolean' },

    { group: 'Signage And Artwork', groupOrder: 12 },
    { key: 'rateText', label: 'Rate Board Text', type: 'text' },
    { key: 'includeAdPosters', label: 'Wall Advertisement Slots', type: 'boolean' },
    { key: 'includeFloorSigns', label: 'Level Identification Signs', type: 'boolean' },
    { key: 'includeRooftopSign', label: 'Rooftop Identification Sign', type: 'boolean' },
    { key: 'includeInteriorWayfinding', label: 'Interior Wayfinding & Zone Signs', type: 'boolean' },
    { key: 'includeRoadMarkings', label: 'Road Stencils & Crosswalks', type: 'boolean' },
    { key: 'includeTrafficSigns', label: 'Traffic & Speed Signs', type: 'boolean' },

    { group: 'Environmental Details', groupOrder: 13 },
    { key: 'detailDensity', label: 'Environmental Detail Density', type: 'range', min: 0, max: 1, step: 0.05 },
    { key: 'includeWheelStops', label: 'Rubber Wheel Stops', type: 'boolean' },
    { key: 'includeTrafficMirrors', label: 'Convex Corner Mirrors', type: 'boolean' },
    { key: 'includeFloorStains', label: 'Oil & Weathering Floor Stains', type: 'boolean' },
    { key: 'includeCombatCover', label: 'Barriers, Cones & Cover Props', type: 'boolean' },
    { key: 'includeGameplayMarkers', label: 'Export Encounter & Patrol Markers', type: 'boolean' },

    { group: 'Vehicle Population Preview', groupOrder: 14 },
    {
        key: 'previewOccupancy',
        label: 'Builder Preview Occupancy',
        type: 'select',
        options: [
            ['0', 'Empty (0%)'],
            ['0.25', '25% Occupied'],
            ['0.5', '50% Occupied'],
            ['0.75', '75% Occupied'],
            ['1', 'Fully Occupied (100%)']
        ],
        tooltip: 'Preview vehicles are visual only and are automatically stripped before .glb export.'
    },
    { key: 'previewVehicleSeed', label: 'Vehicle Mix Seed', type: 'range', min: 1, max: 9999, step: 1 },

    { group: 'Experimental Building Connections', groupOrder: 15 },
    {
        key: 'experimentalConnectionsEnabled',
        label: 'Enable Building Connections (Experimental)',
        type: 'boolean',
        tooltip: 'Disabled by default. Unmatched connections remain sealed with collision bulkheads.'
    },
    {
        key: 'connectionEdge',
        label: 'Connection Edge',
        type: 'select',
        options: [
            ['east', 'Right (+X) Edge'],
            ['west', 'Left (-X) Edge'],
            ['north', 'Rear (-Z) Edge']
        ]
    },
    { key: 'connectionFloorStart', label: 'First Connected Floor', type: 'range', min: 0, max: 7, step: 1 },
    { key: 'connectionFloorEnd', label: 'Last Connected Floor', type: 'range', min: 0, max: 7, step: 1 },
    { key: 'connectionOffset', label: 'Horizontal Offset', type: 'range', min: -10, max: 10, step: 0.5, unit: 'm' },
    { key: 'connectionWidth', label: 'Doorway Width', type: 'range', min: 1.8, max: 6.0, step: 0.2, unit: 'm' },
    { key: 'connectionHeight', label: 'Doorway Height', type: 'range', min: 2.2, max: 4.0, step: 0.1, unit: 'm' },
    {
        key: 'connectionDoorwayType',
        label: 'Connection Doorway Type',
        type: 'select',
        options: [
            ['double_glass_airlock', 'Double Glass Vestibule'],
            ['fire_rated_corridor', 'Fire-Rated Corridor Portal'],
            ['skybridge_portal', 'Enclosed Skybridge Portal']
        ]
    },
    { key: 'connectionHasLobby', label: 'Include Connection Lobby', type: 'boolean' },
    { key: 'connectionMatched', label: 'Matched Neighbor Building Present', type: 'boolean' },

    { group: 'Metadata And Validation', groupOrder: 16 },
    {
        key: 'isolatedFloor',
        label: 'Floor Isolation View',
        type: 'range',
        min: -1,
        max: 8,
        step: 1,
        tooltip: 'Set -1 to view all levels, or 0..N to hide decks above the selected floor.'
    },
    { key: 'overlayParkingSpaces', label: 'Overlay: Parking Space Ids', type: 'boolean' },
    { key: 'overlayDrivingLanes', label: 'Overlay: Driving Lanes & Ramps', type: 'boolean' },
    { key: 'overlayFloorOpenings', label: 'Overlay: Floor Openings', type: 'boolean' },
    { key: 'overlayCollisionBoxes', label: 'Overlay: Collision Geometry', type: 'boolean' },
    { key: 'overlayClearance', label: 'Overlay: Vehicle Clearance', type: 'boolean' },
    { key: 'overlayPedestrianRoutes', label: 'Overlay: Pedestrian & Elevator Anchors', type: 'boolean' },
    { key: 'overlayBuildingConnections', label: 'Overlay: Connection Anchors', type: 'boolean' },
    { key: 'overlayGameplayMarkers', label: 'Overlay: Encounter & Patrol Markers', type: 'boolean' }
];

export const PARKING_GARAGE_PRESETS = [{
        id: 'downtown_concrete_parking_deck',
        label: 'Downtown Concrete Parking Deck',
        description: 'Functional multi-level concrete parking deck with side-mounted ramps, automated kiosk, and open rooftop parking.',
        environmentTags: ['downtown', 'urban'],
        params: {
            width: 24,
            depth: 18,
            deckLevels: 4,
            floorHeight: 3.8,
            primaryColor: '#879099',
            secondaryColor: '#b7c0c8',
            accentColor: '#f2c14e',
            signText: 'Central Parking Garage',
            rampLayout: 'side_mounted',
            rooftopMode: 'open_parking',
            paidAccessMode: 'automated_kiosk',
            entranceMode: 'split_entry_exit',
            includeInteriorPayStation: true,
            includeTrafficSigns: true,
            includeRoadMarkings: true,
            includeRetailGround: false
        }
    },
    {
        id: 'modern_commercial_parking_garage',
        label: 'Modern Commercial Parking Garage',
        description: 'Contemporary glass-core commercial deck with parallel dual ramps, multi-lane pay plaza, LED lighting, and EV charging bays.',
        environmentTags: ['downtown', 'commercial', 'urban'],
        params: {
            width: 28,
            depth: 20,
            deckLevels: 5,
            floorHeight: 3.9,
            garageStyle: 'modern_commercial',
            structuralSystem: 'precast_double_tee',
            primaryColor: '#98a3ad',
            secondaryColor: '#cfd8e0',
            accentColor: '#22c55e',
            signText: 'Metro Plaza Parking',
            rampLayout: 'parallel_dual',
            elevatorMode: 'glass_scenic',
            upperPerimeterStyle: 'cable_guardrail',
            lightingFixtureStyle: 'led_bar',
            parkingLayoutStyle: 'double_loaded_island',
            payBoothLocation: 'interior_entry',
            payBoothLaneCount: 2,
            evBayCount: 6,
            familyBayCount: 2,
            includeRideshareZone: true,
            rooftopMode: 'mixed'
        }
    },
    {
        id: 'municipal_parking_garage',
        label: 'Municipal Parking Garage',
        description: 'Public city-operated garage with free open entry, clear wayfinding, and durable concrete stairs.',
        environmentTags: ['civic', 'urban', 'downtown'],
        params: {
            width: 26,
            depth: 19,
            deckLevels: 4,
            floorHeight: 3.8,
            garageStyle: 'municipal_civic',
            primaryColor: '#7c8791',
            secondaryColor: '#aeb7c0',
            accentColor: '#3b82f6',
            signText: 'Municipal Lot 4',
            paidAccessMode: 'free_open',
            entranceMode: 'combined_two_way',
            stairwellMode: 'dual_cores',
            rooftopMode: 'open_parking',
            rateText: 'Free Public Parking'
        }
    },
    {
        id: 'modern_hospital_transit_garage',
        label: 'Solar-Topped Medical / Transit Garage',
        description: 'High-capacity hospital and transit parking structure with rooftop solar canopy and extra accessible bays.',
        environmentTags: ['medical', 'transit', 'downtown'],
        params: {
            width: 28,
            depth: 20,
            deckLevels: 5,
            floorHeight: 4.0,
            garageStyle: 'modern_commercial',
            primaryColor: '#a8b2bc',
            secondaryColor: '#d4dce3',
            accentColor: '#22c55e',
            signText: 'Medical Center Parking',
            rampLayout: 'alternating_switchback',
            accessibleRatio: 0.16,
            elevatorMode: 'glass_scenic',
            includeRoofSolar: true,
            rooftopMode: 'mixed',
            paidAccessMode: 'gated_booth',
            payBoothLocation: 'exterior_plaza',
            payBoothLaneCount: 2,
            familyBayCount: 2,
            includeRideshareZone: true
        }
    },
    {
        id: 'compact_urban_parking_structure',
        label: 'Mixed-Use Urban Parking Deck',
        description: 'Compact urban parking deck with an enclosed ground-floor retail bay and automated barrier control.',
        environmentTags: ['urban', 'downtown'],
        params: {
            width: 22,
            depth: 17,
            deckLevels: 3,
            floorHeight: 3.8,
            includeRetailGround: true,
            groundWallCoverage: 'retail_corner',
            primaryColor: '#75808a',
            accentColor: '#e07a32',
            signText: 'Market Street Parking',
            lotWidth: 30,
            lotDepth: 25,
            rooftopMode: 'open_parking'
        }
    },
    {
        id: 'residential_parking_garage',
        label: 'Residential Parking Garage',
        description: 'Neighborhood apartment parking structure with gated resident access, louvers, and closed utility roof.',
        environmentTags: ['urban', 'suburban'],
        params: {
            width: 22,
            depth: 17,
            deckLevels: 3,
            floorHeight: 3.6,
            primaryColor: '#9c968b',
            secondaryColor: '#c7bfb2',
            accentColor: '#d97706',
            signText: 'Harborview Resident Deck',
            groundWallCoverage: 'full_enclosed',
            upperPerimeterStyle: 'louvered_screen',
            paidAccessMode: 'gated_booth',
            rooftopMode: 'closed',
            includeAdPosters: false,
            rateText: 'Resident Permit Only'
        }
    },
    {
        id: 'industrial_high_clearance_garage',
        label: 'Industrial High-Clearance Garage',
        description: 'Heavy steel-composite service structure with 4.8m floor height for vans, trucks, and utility fleets.',
        environmentTags: ['industrial', 'service'],
        params: {
            width: 30,
            depth: 22,
            deckLevels: 3,
            floorHeight: 4.8,
            entranceClearance: 4.0,
            rampClearance: 3.9,
            rampWidth: 5.4,
            rampInclineDeg: 7.0,
            laneWidth: 7.0,
            stallWidth: 3.2,
            stallLength: 6.4,
            garageStyle: 'industrial_heavy',
            structuralSystem: 'steel_composite',
            exteriorMaterial: 'industrial_steel',
            primaryColor: '#5d6770',
            secondaryColor: '#3f4852',
            accentColor: '#f59e0b',
            signText: 'Eastside Fleet Garage',
            stairwellMode: 'open_industrial',
            elevatorMode: 'freight_core',
            lightingFixtureStyle: 'industrial_pendant',
            rooftopMode: 'restricted_utility'
        }
    },
    {
        id: 'high_rise_parking_podium',
        label: 'High-Rise Parking Podium',
        description: 'Tall 7-level downtown parking podium with exterior connection readiness and dual stair/lift cores.',
        environmentTags: ['downtown', 'superhero_city'],
        params: {
            width: 32,
            depth: 22,
            deckLevels: 7,
            floorHeight: 3.8,
            garageStyle: 'modern_commercial',
            primaryColor: '#6f7b88',
            secondaryColor: '#9fb0bf',
            accentColor: '#00a8e8',
            signText: 'Apex Tower Podium',
            rampLayout: 'parallel_dual',
            stairwellMode: 'dual_cores',
            elevatorMode: 'ready_shaft',
            includeRetailGround: true,
            groundWallCoverage: 'retail_corner',
            rooftopMode: 'restricted_utility',
            parkingLayoutStyle: 'double_loaded_island',
            payBoothLocation: 'exterior_plaza',
            payBoothLaneCount: 3,
            vipBayCount: 4,
            deliveryBayCount: 1,
            includeRideshareZone: true
        }
    },
    {
        id: 'mixed_ground_aerial_garage',
        label: 'Mixed Ground And Aerial Parking Garage',
        description: 'Conventional multi-level street garage topped with an open aerial vehicle landing deck.',
        environmentTags: ['superhero_city', 'downtown'],
        params: {
            width: 28,
            depth: 20,
            deckLevels: 4,
            floorHeight: 4.0,
            garageStyle: 'aerial_skyport',
            primaryColor: '#7c8a99',
            secondaryColor: '#b9c6d4',
            accentColor: '#38bdf8',
            signText: 'Paragon Auto & Sky Deck',
            rooftopMode: 'flying_vehicle',
            aerialPadCount: 2,
            includeRooftopSign: true,
            elevatorMode: 'glass_scenic'
        }
    },
    {
        id: 'dedicated_aerial_parking_facility',
        label: 'Dedicated Aerial Parking Facility',
        description: 'High-clearance skyport structure engineered for flying vehicles with multi-pad rooftop flight deck.',
        environmentTags: ['superhero_city', 'transit'],
        params: {
            width: 30,
            depth: 22,
            deckLevels: 4,
            floorHeight: 4.6,
            entranceClearance: 3.8,
            rampClearance: 3.7,
            garageStyle: 'aerial_skyport',
            structuralSystem: 'steel_composite',
            primaryColor: '#485869',
            secondaryColor: '#8ea2b8',
            accentColor: '#06b6d4',
            signText: 'Atlas Skyport Parking',
            rooftopMode: 'flying_vehicle',
            aerialPadCount: 4,
            aerialPermitHook: 'commercial_flight_clearance',
            upperPerimeterStyle: 'cable_guardrail',
            includeRooftopSign: true,
            lightingFixtureStyle: 'led_bar'
        }
    },
    {
        id: 'retro_spiral_ramp_garage',
        label: '1970s Brutalist City Garage',
        description: 'Weathered 1970s brutalist parking deck with continuous helical spiral ramp tower.',
        environmentTags: ['retro', 'downtown'],
        params: {
            width: 24,
            depth: 18,
            deckLevels: 4,
            floorHeight: 3.7,
            architecturalEra: '1960s_1970s',
            garageStyle: 'brutalist_ribbed',
            primaryColor: '#918c82',
            secondaryColor: '#736f67',
            accentColor: '#d98a2b',
            signText: 'Municipal Garage B',
            rampLayout: 'spiral',
            rampWidth: 4.8,
            rampInclineDeg: 8.5,
            spiralCoreRadius: 2.8,
            lotWidth: 48,
            lotDepth: 30,
            rooftopMode: 'open_parking'
        }
    },
    {
        id: 'underground_parking_facility',
        label: 'Subsurface Plaza Parking Bunker',
        description: 'Ground-entry enclosed bunker garage modeled after subterranean transit decks with heavy retaining walls.',
        environmentTags: ['urban', 'downtown', 'civic'],
        params: {
            width: 26,
            depth: 18,
            deckLevels: 3,
            floorHeight: 3.9,
            garageStyle: 'brutalist_ribbed',
            primaryColor: '#697078',
            secondaryColor: '#969ea6',
            accentColor: '#eab308',
            signText: 'Sub-Level Plaza Garage',
            groundWallCoverage: 'full_enclosed',
            upperPerimeterStyle: 'full_wall',
            rooftopMode: 'closed',
            includeElectricalRoom: true,
            includeVentilationFans: true
        }
    }
];
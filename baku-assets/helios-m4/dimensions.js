// Single source of truth: real-world dimensions in meters.
// Blender orientation: +Z up, -Y forward (exports to glTF Y-up, +Z forward), +X right (starboard).

export const DIM = {
  // Grounded landing skid footprint (bottom pads rest flush at Z = 0.0)
  skidPadZ: 0.0,
  skidPadHeight: 0.022,
  skidRailRadius: 0.018,
  skidCenterY: 0.0,
  skidLength: 0.94,
  skidHalfSpanX: 0.34,
  skidClearanceZ: 0.038,

  // Fuselage hull core (elevated on struts above skids)
  hullCenterZ: 0.36,
  hullHalfWidth: 0.245,
  hullLength: 0.88,      // -0.44 (nose/-Y) to +0.44 (aft/+Y)
  hullHalfHeight: 0.145,

  // Nose optical gimbal bay (real recessed cavity at -Y)
  gimbalCenterY: -0.37,
  gimbalCenterZ: 0.325,
  gimbalRadius: 0.095,

  // Ventral payload bay (underside cavity)
  bayCenterY: 0.02,
  bayBottomZ: 0.215,
  bayHalfWidth: 0.12,
  bayHalfLength: 0.18,

  // Twin ducted thruster nacelles (symmetric +X starboard / -X port)
  nacelleX: 0.56,
  nacelleY: 0.05,
  nacelleZ: 0.40,
  nacelleOuterR: 0.265,
  nacelleInnerR: 0.218,
  nacelleHeight: 0.155,
  rotorBladeCount: 5,
  rotorBladeRadius: 0.208,

  // Top radar/comms mast
  mastBaseY: 0.11,
  mastBaseZ: 0.505,
  mastHeight: 0.145,

  // Aft heat-sink exhaust & twin ion nozzles
  exhaustY: 0.42,
  exhaustZ: 0.355,
  nozzleOffsetX: 0.115,

  // Animation specs (24 fps)
  fps: 24,
  clips: [
    { name: 'Flight_Hover', duration: 2.0, loop: true, start: 1, end: 49 },
    { name: 'Sensor_Sweep', duration: 4.0, loop: true, start: 1, end: 97 },
    { name: 'Payload_Deploy', duration: 2.5, loop: false, start: 1, end: 61 },
  ],

  // Normal map strength (explicit calibration)
  normalStrength: 0.42,
};

// Derived exact positions
export const DERIVED = {
  hullTopZ: DIM.hullCenterZ + DIM.hullHalfHeight,       // 0.505
  hullBottomZ: DIM.hullCenterZ - DIM.hullHalfHeight,    // 0.215
  skidTopZ: DIM.skidClearanceZ + DIM.skidRailRadius,    // 0.056
  totalSpanX: (DIM.nacelleX + DIM.nacelleOuterR) * 2,   // 1.65 m
};

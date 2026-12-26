// Production-grade procedural 3D asset generator for Baku + Psychoscript.
// Asset: HELIOS-M4 Autonomous Orbital Survey Drone
// Generates parametric beveled geometry, true hollow cavities, +X -> -X mirror
// with inverted winding, embedded PBR PNG textures, named animation pivots,
// 3 Blender 5.x Action clips, .blend save, glTF 2.0 GLB export, and QA report.

import bpy from 'bpy';
import { DIM } from './dimensions.js';
import { generateTextureSet } from './textures.js';

const D = bpy.data;
const C = bpy.context;

// Reset to a clean scene with exact metric scale
D.objects.forEach((o) => D.objects.remove(o, { do_unlink: true }));
D.meshes.forEach((m) => D.meshes.remove(m));
D.materials.forEach((m) => D.materials.remove(m));
D.actions.forEach((a) => D.actions.remove(a));
D.collections.forEach((c) => {
  if (c !== C.scene.collection) D.collections.remove(c);
});

C.scene.unit_settings.system = 'METRIC';
C.scene.unit_settings.scale_length = 1.0;
C.scene.render.fps = DIM.fps;
C.scene.frame_start = 1;
C.scene.frame_end = 97;

// Collection hierarchy
const rootCol = C.scene.collection;
function makeCol(name) {
  const col = D.collections.new(name);
  rootCol.children.link(col);
  return col;
}
const colHero = makeCol('HELIOS_M4');
const colRig = makeCol('Pivots');

// ---- PBR Material Library (Blender 5.3 named sockets + embedded PNGs) ----
const texHull = generateTextureSet('hull_ceramic', 512, {
  baseRgb: [0.87, 0.855, 0.825],
  varRgb: [0.022, 0.020, 0.018],
  roughBase: 0.32,
  roughRange: 0.08,
  seed: 11,
  panelGrid: 2,
  rivetCorners: true,
  normalScale: 1.15,
});
const texSlate = generateTextureSet('chassis_slate', 256, {
  baseRgb: [0.145, 0.162, 0.192],
  varRgb: [0.016, 0.016, 0.018],
  roughBase: 0.58,
  roughRange: 0.10,
  seed: 31,
  panelGrid: 3,
  normalScale: 0.95,
});
const texTitanium = generateTextureSet('frame_titanium', 256, {
  baseRgb: [0.66, 0.70, 0.74],
  varRgb: [0.04, 0.04, 0.045],
  roughBase: 0.22,
  roughRange: 0.08,
  seed: 53,
  brushed: true,
  normalScale: 0.42,
});
const texOchre = generateTextureSet('accent_ochre', 256, {
  baseRgb: [0.84, 0.44, 0.10],
  varRgb: [0.025, 0.018, 0.010],
  roughBase: 0.34,
  roughRange: 0.09,
  seed: 71,
  panelGrid: 2,
  normalScale: 0.85,
});
const texFoil = generateTextureSet('thermal_foil', 256, {
  baseRgb: [0.84, 0.65, 0.28],
  varRgb: [0.09, 0.07, 0.03],
  roughBase: 0.19,
  roughRange: 0.10,
  seed: 97,
  foil: true,
  normalScale: 2.6,
});

function makePbrMaterial(name, opts) {
  const mat = D.materials.new(name);
  mat.use_nodes = true;
  const nt = mat.node_tree;
  nt.nodes.clear();

  const out = nt.nodes.new('ShaderNodeOutputMaterial');
  out.location = [520, 0];

  const bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled');
  bsdf.location = [180, 0];
  nt.links.new(bsdf.outputs.get('BSDF'), out.inputs.get('Surface'));

  if (opts.tex) {
    const texCoord = nt.nodes.new('ShaderNodeTexCoord');
    texCoord.location = [-640, 0];
    const mapping = nt.nodes.new('ShaderNodeMapping');
    mapping.location = [-440, 0];
    const uvScale = opts.uvScale || 1.0;
    mapping.inputs.get('Scale').default_value = [uvScale, uvScale, uvScale];
    nt.links.new(texCoord.outputs.get('UV'), mapping.inputs.get('Vector'));

    const colNode = nt.nodes.new('ShaderNodeTexImage');
    colNode.location = [-180, 260];
    colNode.image = opts.tex.albedo;
    nt.links.new(mapping.outputs.get('Vector'), colNode.inputs.get('Vector'));
    nt.links.new(colNode.outputs.get('Color'), bsdf.inputs.get('Base Color'));

    const rNode = nt.nodes.new('ShaderNodeTexImage');
    rNode.location = [-180, 0];
    rNode.image = opts.tex.roughness;
    nt.links.new(mapping.outputs.get('Vector'), rNode.inputs.get('Vector'));
    nt.links.new(rNode.outputs.get('Color'), bsdf.inputs.get('Roughness'));

    const nNode = nt.nodes.new('ShaderNodeTexImage');
    nNode.location = [-180, -280];
    nNode.image = opts.tex.normal;
    nt.links.new(mapping.outputs.get('Vector'), nNode.inputs.get('Vector'));
    const nm = nt.nodes.new('ShaderNodeNormalMap');
    nm.location = [40, -280];
    nm.inputs.get('Strength').default_value = opts.normalStrength ?? DIM.normalStrength;
    nt.links.new(nNode.outputs.get('Color'), nm.inputs.get('Color'));
    nt.links.new(nm.outputs.get('Normal'), bsdf.inputs.get('Normal'));
  } else {
    bsdf.inputs.get('Base Color').default_value = [...opts.color, 1.0];
    bsdf.inputs.get('Roughness').default_value = opts.roughness;
  }

  bsdf.inputs.get('Metallic').default_value = opts.metallic ?? 0.0;
  if (opts.specular !== undefined) {
    bsdf.inputs.get('Specular IOR Level').default_value = opts.specular;
  }
  if (opts.coat !== undefined) {
    bsdf.inputs.get('Coat Weight').default_value = opts.coat;
    bsdf.inputs.get('Coat Roughness').default_value = opts.coatRoughness ?? 0.08;
  }
  if (opts.emission) {
    bsdf.inputs.get('Emission Color').default_value = [...opts.emission, 1.0];
    bsdf.inputs.get('Emission Strength').default_value = opts.emissionStrength ?? 3.5;
  }
  return mat;
}

const MATS = {
  hull: makePbrMaterial('Mat_Hull_Ceramic', { tex: texHull, metallic: 0.06, uvScale: 1.6, coat: 0.36, coatRoughness: 0.14, normalStrength: 0.24 }),
  slate: makePbrMaterial('Mat_Chassis_Slate', { tex: texSlate, metallic: 0.20, uvScale: 2.0, normalStrength: 0.22 }),
  titanium: makePbrMaterial('Mat_Frame_Titanium', { tex: texTitanium, metallic: 0.94, uvScale: 1.6, normalStrength: 0.14 }),
  ochre: makePbrMaterial('Mat_Accent_Ochre', { tex: texOchre, metallic: 0.06, uvScale: 1.6, coat: 0.38, coatRoughness: 0.14, normalStrength: 0.20 }),
  foil: makePbrMaterial('Mat_Thermal_Foil', { tex: texFoil, metallic: 0.96, uvScale: 1.8, normalStrength: 0.42 }),
  brass: makePbrMaterial('Mat_Ring_Brass', { color: [0.78, 0.58, 0.24], roughness: 0.22, metallic: 0.96 }),
  rubber: makePbrMaterial('Mat_Grip_Rubber', { color: [0.065, 0.072, 0.082], roughness: 0.88, metallic: 0.0 }),
  lens: makePbrMaterial('Mat_Optic_Lens', { color: [0.03, 0.09, 0.14], roughness: 0.04, metallic: 0.18, specular: 0.9, coat: 1.0, coatRoughness: 0.03 }),
  emissiveCyan: makePbrMaterial('Mat_Emissive_Cyan', { color: [0.08, 0.78, 0.92], roughness: 0.2, metallic: 0.0, emission: [0.12, 0.86, 1.0], emissionStrength: 3.8 }),
  emissiveAmber: makePbrMaterial('Mat_Emissive_Amber', { color: [0.95, 0.58, 0.10], roughness: 0.25, metallic: 0.0, emission: [1.0, 0.58, 0.08], emissionStrength: 4.5 }),
  beaconPort: makePbrMaterial('Mat_Beacon_Port', { color: [0.92, 0.14, 0.14], roughness: 0.2, emission: [1.0, 0.15, 0.12], emissionStrength: 5.0 }),
  beaconStbd: makePbrMaterial('Mat_Beacon_Stbd', { color: [0.08, 0.86, 0.36], roughness: 0.2, emission: [0.12, 0.95, 0.42], emissionStrength: 5.0 }),
};

// ---- Geometry Helpers (clean manifold buffers, automatic box UVs, true +X -> -X mirror) ----
function computeBoxUVs(mesh, scale = 1.0) {
  const uvLayer = mesh.uv_layers.new({ name: 'UVMap' });
  const verts = mesh.vertices;
  const polys = mesh.polygons;
  for (let i = 0; i < polys.length; i++) {
    const p = polys[i];
    const n = p.normal;
    const ax = Math.abs(n[0]);
    const ay = Math.abs(n[1]);
    const az = Math.abs(n[2]);
    for (let j = 0; j < p.loop_indices.length; j++) {
      const li = p.loop_indices[j];
      const vi = mesh.loops[li].vertex_index;
      const co = verts[vi].co;
      let u = 0;
      let v = 0;
      if (az >= ax && az >= ay) {
        u = co[0] * scale;
        v = co[1] * scale;
      } else if (ax >= ay) {
        u = co[1] * scale;
        v = co[2] * scale;
      } else {
        u = co[0] * scale;
        v = co[2] * scale;
      }
      uvLayer.data[li].uv = [u, v];
    }
  }
}

function finalizeMesh(name, verts, faces, mat, opts = {}) {
  const mesh = D.meshes.new(name);
  mesh.from_pydata(verts, [], faces);
  mesh.update();
  computeBoxUVs(mesh, opts.uvScale ?? 1.4);
  if (opts.smooth !== false) {
    mesh.shade_smooth();
  }
  mesh.materials.append(mat);
  const obj = D.objects.new(name, mesh);
  (opts.collection || colHero).objects.link(obj);
  if (opts.parent) obj.parent = opts.parent;
  if (opts.location) obj.location = opts.location;
  if (opts.rotation) obj.rotation_euler = opts.rotation;
  return obj;
}

// True +X -> -X mirror helper: mirrors X coordinates and reverses face winding (no negative scale!)
function mirrorVertsFaces(verts, faces) {
  const mVerts = verts.map((v) => [-v[0], v[1], v[2]]);
  const mFaces = faces.map((f) => [...f].reverse());
  return { verts: mVerts, faces: mFaces };
}

function makeMirrorPair(baseName, verts, faces, mat, opts = {}) {
  const stbd = finalizeMesh(`${baseName}_Stbd`, verts, faces, mat, opts);
  const m = mirrorVertsFaces(verts, faces);
  const port = finalizeMesh(`${baseName}_Port`, m.verts, m.faces, opts.portMat || mat, opts);
  return { stbd, port };
}

// Lofted closed tube/shell from rings of [x,y,z] (same vertex count per ring)
function loftRings(rings, closeLoop = true, capStart = false, capEnd = false) {
  const verts = [];
  const faces = [];
  const seg = rings[0].length;
  for (let r = 0; r < rings.length; r++) {
    for (let i = 0; i < seg; i++) {
      verts.push(rings[r][i]);
    }
  }
  for (let r = 0; r < rings.length - 1; r++) {
    const a = r * seg;
    const b = (r + 1) * seg;
    const limit = closeLoop ? seg : seg - 1;
    for (let i = 0; i < limit; i++) {
      const i1 = (i + 1) % seg;
      faces.push([a + i, a + i1, b + i1, b + i]);
    }
  }
  if (capStart) {
    const cIdx = verts.length;
    const ring = rings[0];
    const cx = ring.reduce((s, v) => s + v[0], 0) / seg;
    const cy = ring.reduce((s, v) => s + v[1], 0) / seg;
    const cz = ring.reduce((s, v) => s + v[2], 0) / seg;
    verts.push([cx, cy, cz]);
    for (let i = 0; i < seg; i++) {
      const i1 = (i + 1) % seg;
      faces.push([cIdx, i1, i]);
    }
  }
  if (capEnd) {
    const cIdx = verts.length;
    const base = (rings.length - 1) * seg;
    const ring = rings[rings.length - 1];
    const cx = ring.reduce((s, v) => s + v[0], 0) / seg;
    const cy = ring.reduce((s, v) => s + v[1], 0) / seg;
    const cz = ring.reduce((s, v) => s + v[2], 0) / seg;
    verts.push([cx, cy, cz]);
    for (let i = 0; i < seg; i++) {
      const i1 = (i + 1) % seg;
      faces.push([cIdx, base + i, base + i1]);
    }
  }
  return { verts, faces };
}

// Lathe profile around Z axis: profile = [[radius, z], ...] (closed profile loop makes hollow duct/ring!)
function latheProfile(profile, segments, closedProfile = false, capEnds = false) {
  const rings = [];
  for (let p = 0; p < profile.length; p++) {
    const [rad, z] = profile[p];
    const ring = [];
    for (let s = 0; s < segments; s++) {
      const ang = (s / segments) * Math.PI * 2;
      ring.push([Math.cos(ang) * rad, Math.sin(ang) * rad, z]);
    }
    rings.push(ring);
  }
  if (closedProfile) rings.push(rings[0]);
  const res = loftRings(rings, true, !closedProfile && capEnds, !closedProfile && capEnds);
  // Deduplicate if closedProfile
  if (closedProfile) {
    const seg = segments;
    const nProf = profile.length;
    const verts = [];
    const faces = [];
    for (let p = 0; p < nProf; p++) {
      const [rad, z] = profile[p];
      for (let s = 0; s < seg; s++) {
        const ang = (s / seg) * Math.PI * 2;
        verts.push([Math.cos(ang) * rad, Math.sin(ang) * rad, z]);
      }
    }
    for (let p = 0; p < nProf; p++) {
      const p1 = (p + 1) % nProf;
      const a = p * seg;
      const b = p1 * seg;
      for (let s = 0; s < seg; s++) {
        const s1 = (s + 1) % seg;
        faces.push([a + s, a + s1, b + s1, b + s]);
      }
    }
    return { verts, faces };
  }
  return res;
}

// Beveled rounded-rect ring in XZ plane at Y position
function chamferRectRingXZ(y, hw, hh, zCenter, chamfer) {
  const c = Math.min(chamfer, hw * 0.45, hh * 0.45);
  return [
    [-hw + c, y, zCenter - hh],
    [hw - c, y, zCenter - hh],
    [hw, y, zCenter - hh + c],
    [hw, y, zCenter + hh - c],
    [hw - c, y, zCenter + hh],
    [-hw + c, y, zCenter + hh],
    [-hw, y, zCenter + hh - c],
    [-hw, y, zCenter - hh + c],
  ];
}

// Simple chamfered box builder centered at [cx, cy, cz]
function chamferBoxData(cx, cy, cz, sx, sy, sz, bevel = 0.008) {
  const hx = sx * 0.5;
  const hy = sy * 0.5;
  const hz = sz * 0.5;
  const b = Math.min(bevel, hx * 0.4, hy * 0.4, hz * 0.4);
  const r0 = chamferRectRingXZ(cy - hy, hx - b, hz - b, cz, b * 0.6);
  const r1 = chamferRectRingXZ(cy - hy + b, hx, hz, cz, b);
  const r2 = chamferRectRingXZ(cy + hy - b, hx, hz, cz, b);
  const r3 = chamferRectRingXZ(cy + hy, hx - b, hz - b, cz, b * 0.6);
  const shift = (r) => r.map((v) => [v[0] + cx, v[1], v[2]]);
  return loftRings([shift(r0), shift(r1), shift(r2), shift(r3)], true, true, true);
}

// Build cylinder between two 3D points (for landing gear struts, antennas, actuator arms)
function tubeBetween(p0, p1, r0, r1, seg = 12, cap = true) {
  const dx = p1[0] - p0[0];
  const dy = p1[1] - p0[1];
  const dz = p1[2] - p0[2];
  const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const tz = [dx / len, dy / len, dz / len];
  const ref = Math.abs(tz[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  // cross(ref, tz)
  let ux = ref[1] * tz[2] - ref[2] * tz[1];
  let uy = ref[2] * tz[0] - ref[0] * tz[2];
  let uz = ref[0] * tz[1] - ref[1] * tz[0];
  const uLen = Math.sqrt(ux * ux + uy * uy + uz * uz);
  ux /= uLen; uy /= uLen; uz /= uLen;
  // cross(tz, u)
  const vx = tz[1] * uz - tz[2] * uy;
  const vy = tz[2] * ux - tz[0] * uz;
  const vz = tz[0] * uy - tz[1] * ux;

  const ringA = [];
  const ringB = [];
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    ringA.push([
      p0[0] + (ux * ca + vx * sa) * r0,
      p0[1] + (uy * ca + vy * sa) * r0,
      p0[2] + (uz * ca + vz * sa) * r0,
    ]);
    ringB.push([
      p1[0] + (ux * ca + vx * sa) * r1,
      p1[1] + (uy * ca + vy * sa) * r1,
      p1[2] + (uz * ca + vz * sa) * r1,
    ]);
  }
  return loftRings([ringA, ringB], true, cap, cap);
}

// Pivot Empty helper
function makePivot(name, location, parent = null) {
  const empty = D.objects.new(name, null);
  empty.empty_display_type = 'PLAIN_AXES';
  empty.empty_display_size = 0.08;
  empty.location = location;
  colRig.objects.link(empty);
  if (parent) empty.parent = parent;
  return empty;
}

// Ensure outward winding helper (used on closed lofts if needed)
function applyRecalcNormals(obj) {
  C.view_layer.objects.active = obj;
  obj.select_set(true);
  bpy.ops.object.mode_set({ mode: 'EDIT' });
  bpy.ops.mesh.select_all({ action: 'SELECT' });
  bpy.ops.mesh.normals_make_consistent({ inside: false });
  bpy.ops.object.mode_set({ mode: 'OBJECT' });
  obj.select_set(false);
}

// =========================================================================
// 1. PRIMARY SILHOUETTE — Sculpted Lofted Fuselage Hull & Upper Spine
// =========================================================================
const hullStations = [
  { y: -0.44, hw: 0.140, hh: 0.095, z: 0.345, c: 0.032 }, // nose collar rim
  { y: -0.37, hw: 0.195, hh: 0.122, z: 0.352, c: 0.042 },
  { y: -0.22, hw: 0.238, hh: 0.140, z: 0.360, c: 0.048 },
  { y: 0.02,  hw: 0.248, hh: 0.146, z: 0.362, c: 0.052 }, // widest mid-body
  { y: 0.24,  hw: 0.225, hh: 0.136, z: 0.358, c: 0.045 },
  { y: 0.38,  hw: 0.178, hh: 0.112, z: 0.354, c: 0.036 },
  { y: 0.44,  hw: 0.150, hh: 0.092, z: 0.352, c: 0.028 }, // aft exhaust rim
];
const hullRings = hullStations.map((s) => chamferRectRingXZ(s.y, s.hw, s.hh, s.z, s.c));
const hullData = loftRings(hullRings, true, true, true);
const objHull = finalizeMesh('Fuselage_Hull', hullData.verts, hullData.faces, MATS.hull, { uvScale: 1.5 });
applyRecalcNormals(objHull);

// Lower structural chassis tub (contrasting dark slate polymer, slightly embedded into hull)
const tubStations = [
  { y: -0.33, hw: 0.150, hh: 0.040, z: 0.245, c: 0.02 },
  { y: -0.18, hw: 0.188, hh: 0.046, z: 0.242, c: 0.024 },
  { y: 0.18,  hw: 0.192, hh: 0.046, z: 0.242, c: 0.024 },
  { y: 0.34,  hw: 0.142, hh: 0.038, z: 0.248, c: 0.018 },
];
const tubData = loftRings(tubStations.map((s) => chamferRectRingXZ(s.y, s.hw, s.hh, s.z, s.c)), true, true, true);
const objTub = finalizeMesh('Chassis_Belly', tubData.verts, tubData.faces, MATS.slate, { uvScale: 2.0 });
applyRecalcNormals(objTub);

// Upper avionics spine cowl + industrial ochre safety chevron stripe
const spineData = loftRings([
  chamferRectRingXZ(-0.24, 0.090, 0.022, 0.492, 0.014),
  chamferRectRingXZ(-0.14, 0.118, 0.034, 0.506, 0.018),
  chamferRectRingXZ(0.16,  0.122, 0.035, 0.508, 0.018),
  chamferRectRingXZ(0.32,  0.092, 0.024, 0.496, 0.014),
], true, true, true);
const objSpine = finalizeMesh('Avionics_Spine', spineData.verts, spineData.faces, MATS.ochre, { uvScale: 1.6 });
applyRecalcNormals(objSpine);

// Dorsal grab handles / lift loops (left & right titanium tubes)
const grabTube = tubeBetween([0.135, -0.08, 0.505], [0.135, 0.14, 0.505], 0.009, 0.009, 10, true);
const grabPair = makeMirrorPair('Grab_Handle', grabTube.verts, grabTube.faces, MATS.titanium);
applyRecalcNormals(grabPair.stbd); applyRecalcNormals(grabPair.port);
const grabPostF = tubeBetween([0.135, -0.08, 0.465], [0.135, -0.08, 0.505], 0.010, 0.010, 8, true);
const grabPostR = tubeBetween([0.135, 0.14, 0.465], [0.135, 0.14, 0.505], 0.010, 0.010, 8, true);
makeMirrorPair('Grab_Post_F', grabPostF.verts, grabPostF.faces, MATS.slate);
makeMirrorPair('Grab_Post_R', grabPostR.verts, grabPostR.faces, MATS.slate);

// Shoulder armor cheek plates (mirrored ceramic/ochre secondary layering)
const cheekData = chamferBoxData(0.228, -0.05, 0.398, 0.052, 0.36, 0.082, 0.012);
const cheeks = makeMirrorPair('Side_Fairing', cheekData.verts, cheekData.faces, MATS.slate);
applyRecalcNormals(cheeks.stbd); applyRecalcNormals(cheeks.port);

// Accent ochre shoulder strips (embedded cleanly on outer fairings)
const stripeData = chamferBoxData(0.252, -0.04, 0.402, 0.018, 0.28, 0.030, 0.004);
makeMirrorPair('Accent_Stripe', stripeData.verts, stripeData.faces, MATS.ochre);

// Side intake louver blades (real stepped geometric fins on both flanks)
for (let i = 0; i < 4; i++) {
  const ly = -0.14 + i * 0.068;
  const louver = chamferBoxData(0.244, ly, 0.318, 0.028, 0.014, 0.056, 0.002);
  makeMirrorPair(`Intake_Louver_${i}`, louver.verts, louver.faces, MATS.titanium);
}

// =========================================================================
// 2. REAL HOLLOW NOSE OPTICAL BAY & ARTICULATED 2-AXIS GIMBAL
// =========================================================================
// Hollow beveled shroud ring around the nose cavity (-Y forward)
const noseRingProf = [
  [0.095, -0.045], [0.118, -0.045], [0.130, -0.022],
  [0.132, 0.045],  [0.095, 0.045],  [0.095, -0.045],
];
const noseRingData = latheProfile(noseRingProf, 28, true, false);
const objNoseCollar = finalizeMesh('Nose_Optical_Collar', noseRingData.verts, noseRingData.faces, MATS.slate, {
  location: [0, -0.435, 0.342],
  rotation: [Math.PI * 0.5, 0, 0],
});
applyRecalcNormals(objNoseCollar);

// Deep recessed dark cavity bulkhead behind gimbal (seals hull face cleanly)
const bayBack = latheProfile([[0.001, 0.0], [0.098, 0.0], [0.098, 0.016], [0.001, 0.016]], 28, false, true);
finalizeMesh('Nose_Cavity_Backplate', bayBack.verts, bayBack.faces, MATS.rubber, {
  location: [0, -0.443, 0.342],
  rotation: [Math.PI * 0.5, 0, 0],
});

// Brass outer optical collar accent
const brassTrim = latheProfile([[0.098, -0.008], [0.109, -0.008], [0.109, 0.008], [0.098, 0.008]], 28, true, false);
finalizeMesh('Nose_Brass_Trim', brassTrim.verts, brassTrim.faces, MATS.brass, {
  location: [0, -0.478, 0.342],
  rotation: [Math.PI * 0.5, 0, 0],
});

// Articulated Gimbal Pivots (Yaw -> Pitch)
const pivGimbalYaw = makePivot('Gimbal_Yaw', [0, -0.425, 0.342]);
const yokeData = chamferBoxData(0, 0.012, 0, 0.128, 0.036, 0.046, 0.006);
finalizeMesh('Gimbal_Yoke', yokeData.verts, yokeData.faces, MATS.titanium, { parent: pivGimbalYaw });

const pivGimbalPitch = makePivot('Gimbal_Pitch', [0, -0.025, 0], pivGimbalYaw);
// Hollow optical camera housing
const camBarrel = latheProfile([
  [0.032, -0.042], [0.056, -0.042], [0.064, -0.024],
  [0.064, 0.036],  [0.040, 0.042],  [0.032, 0.030],
], 24, true, false);
const objCam = finalizeMesh('Gimbal_Camera_Barrel', camBarrel.verts, camBarrel.faces, MATS.slate, {
  parent: pivGimbalPitch,
  rotation: [Math.PI * 0.5, 0, 0],
});
applyRecalcNormals(objCam);

// Stepped brass aperture ring + deep sapphire lens + cyan telemetry ring
const lensRing = latheProfile([[0.036, -0.006], [0.052, -0.006], [0.052, 0.006], [0.036, 0.006]], 24, true, false);
finalizeMesh('Gimbal_Lens_Ring', lensRing.verts, lensRing.faces, MATS.brass, {
  parent: pivGimbalPitch,
  location: [0, -0.042, 0],
  rotation: [Math.PI * 0.5, 0, 0],
});

const lensDome = latheProfile([[0.001, -0.009], [0.022, -0.006], [0.036, 0.004], [0.036, 0.016], [0.001, 0.016]], 24, false, true);
finalizeMesh('Gimbal_Optic_Lens', lensDome.verts, lensDome.faces, MATS.lens, {
  parent: pivGimbalPitch,
  location: [0, -0.037, 0],
  rotation: [Math.PI * 0.5, 0, 0],
});

const scanRing = latheProfile([[0.042, -0.003], [0.047, -0.003], [0.047, 0.003], [0.042, 0.003]], 24, true, false);
finalizeMesh('Gimbal_Scan_Ring', scanRing.verts, scanRing.faces, MATS.emissiveCyan, {
  parent: pivGimbalPitch,
  location: [0, -0.045, 0],
  rotation: [Math.PI * 0.5, 0, 0],
});

// =========================================================================
// 3. TWIN SWEPT WING ARMS & HOLLOW DUCTED THRUSTER NACELLES (+X / -X MIRROR)
// =========================================================================
const armStations = [
  { x: 0.21, y: 0.02, w: 0.075, h: 0.042, z: 0.382 },
  { x: 0.34, y: 0.04, w: 0.062, h: 0.036, z: 0.394 },
  { x: 0.45, y: 0.05, w: 0.052, h: 0.032, z: 0.400 },
];
const armRings = armStations.map((s) => [
  [s.x, s.y - s.w, s.z - s.h * 0.6],
  [s.x, s.y + s.w, s.z - s.h * 0.6],
  [s.x, s.y + s.w * 0.85, s.z + s.h * 0.7],
  [s.x, s.y - s.w * 0.85, s.z + s.h * 0.7],
]);
const armData = loftRings(armRings, true, true, true);
const arms = makeMirrorPair('Thruster_Arm', armData.verts, armData.faces, MATS.titanium);
applyRecalcNormals(arms.stbd); applyRecalcNormals(arms.port);

// Sculpted airfoil-section hollow ducted shroud profile (real wall thickness!)
const shroudProf = [
  [0.216, -0.062], // bottom inner lip
  [0.232, -0.078], // bottom chamfer
  [0.258, -0.070], // lower outer edge
  [0.268, -0.020], // mid-lower outer wall
  [0.268,  0.032], // mid-upper outer wall
  [0.256,  0.074], // upper outer bevel
  [0.230,  0.080], // intake lip crest
  [0.216,  0.060], // inner intake flare
  [0.212,  0.000], // inner throat
];
const shroudData = latheProfile(shroudProf, 36, true, false);
for (const side of [{ s: 1, tag: 'Stbd' }, { s: -1, tag: 'Port' }]) {
  const sx = side.s * DIM.nacelleX;
  const sy = DIM.nacelleY;
  const sz = DIM.nacelleZ;

  const objShroud = finalizeMesh(`Nacelle_Shroud_${side.tag}`, shroudData.verts, shroudData.faces, MATS.hull, {
    location: [sx, sy, sz],
  });
  applyRecalcNormals(objShroud);

  // Contrasting dark slate intake lip ring
  const lipRing = latheProfile([[0.218, 0.060], [0.242, 0.080], [0.258, 0.074], [0.232, 0.056]], 36, true, false);
  const objLip = finalizeMesh(`Nacelle_Intake_Lip_${side.tag}`, lipRing.verts, lipRing.faces, MATS.slate, {
    location: [sx, sy, sz],
  });
  applyRecalcNormals(objLip);

  // Navigation beacon pod embedded on outer nacelle rim
  const pod = chamferBoxData(sx + side.s * 0.272, sy - 0.02, sz + 0.012, 0.036, 0.088, 0.042, 0.008);
  finalizeMesh(`Beacon_Pod_${side.tag}`, pod.verts, pod.faces, MATS.slate);
  const lamp = chamferBoxData(sx + side.s * 0.289, sy - 0.02, sz + 0.012, 0.012, 0.044, 0.020, 0.003);
  finalizeMesh(`Beacon_Lamp_${side.tag}`, lamp.verts, lamp.faces, side.s > 0 ? MATS.beaconStbd : MATS.beaconPort);

  // 3 radial stator struts supporting the central motor hub inside the hollow duct
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + Math.PI * 0.16;
    const pIn = [sx + Math.cos(a) * 0.048, sy + Math.sin(a) * 0.048, sz - 0.042];
    const pOut = [sx + Math.cos(a) * 0.222, sy + Math.sin(a) * 0.222, sz - 0.042];
    const strut = tubeBetween(pIn, pOut, 0.012, 0.014, 8, true);
    finalizeMesh(`Nacelle_Stator_${side.tag}_${k}`, strut.verts, strut.faces, MATS.titanium);
  }

  // Central motor stator housing
  const motor = latheProfile([[0.001, -0.058], [0.056, -0.058], [0.060, -0.012], [0.052, 0.008], [0.001, 0.008]], 20, false, true);
  finalizeMesh(`Nacelle_Motor_${side.tag}`, motor.verts, motor.faces, MATS.slate, {
    location: [sx, sy, sz],
  });

  // Glowing lower thruster ring inside bottom of duct
  const ionRing = latheProfile([[0.155, -0.066], [0.185, -0.066], [0.185, -0.056], [0.155, -0.056]], 28, true, false);
  finalizeMesh(`Nacelle_Ion_Ring_${side.tag}`, ionRing.verts, ionRing.faces, MATS.emissiveCyan, {
    location: [sx, sy, sz],
  });

  // Animated Rotor Pivot
  const pivRotor = makePivot(`Rotor_${side.tag}`, [sx, sy, sz + 0.012]);
  const hub = latheProfile([[0.001, -0.014], [0.050, -0.014], [0.046, 0.012], [0.024, 0.038], [0.001, 0.048]], 18, false, true);
  finalizeMesh(`Rotor_Hub_${side.tag}`, hub.verts, hub.faces, MATS.ochre, { parent: pivRotor });

  // 5 pitched airfoil blades
  for (let b = 0; b < DIM.rotorBladeCount; b++) {
    const ba = (b / DIM.rotorBladeCount) * Math.PI * 2;
    const pitch = side.s * 0.34;
    const bladeVerts = [];
    const rSteps = [0.036, 0.095, 0.165, DIM.rotorBladeRadius];
    const chord = [0.032, 0.056, 0.050, 0.028];
    const thick = [0.008, 0.006, 0.005, 0.003];
    const bRings = [];
    for (let ri = 0; ri < rSteps.length; ri++) {
      const rr = rSteps[ri];
      const hc = chord[ri] * 0.5;
      const ht = thick[ri] * 0.5;
      const twist = pitch * (1.2 - ri * 0.18);
      const ct = Math.cos(twist);
      const st = Math.sin(twist);
      const sec = [
        [-hc, -ht * 0.4],
        [0, -ht],
        [hc, -ht * 0.3],
        [hc, ht * 0.3],
        [0, ht],
        [-hc, ht * 0.4],
      ];
      const ring = sec.map(([lx, lz]) => {
        const py = lx * ct - lz * st;
        const pz = lx * st + lz * ct;
        const ca = Math.cos(ba);
        const sa = Math.sin(ba);
        return [rr * ca - py * sa, rr * sa + py * ca, pz];
      });
      bRings.push(ring);
    }
    const bd = loftRings(bRings, true, true, true);
    const objBlade = finalizeMesh(`Rotor_Blade_${side.tag}_${b}`, bd.verts, bd.faces, MATS.slate, { parent: pivRotor });
    applyRecalcNormals(objBlade);
  }
}

// =========================================================================
// 4. VENTRAL PAYLOAD BAY (Real Recessed Cavity + Articulated Doors)
// =========================================================================
// Interior battery core module housed inside underside cavity
const coreBox = chamferBoxData(0, DIM.bayCenterY, 0.228, 0.16, 0.24, 0.068, 0.010);
finalizeMesh('Payload_Battery_Core', coreBox.verts, coreBox.faces, MATS.titanium);
const busbar = chamferBoxData(0, DIM.bayCenterY, 0.194, 0.11, 0.16, 0.014, 0.002);
finalizeMesh('Payload_Amber_Busbar', busbar.verts, busbar.faces, MATS.emissiveAmber);

// Articulated payload bay doors (pivots at outer hinge edges!)
const pivDoorStbd = makePivot('BayDoor_Starboard', [0.118, DIM.bayCenterY, 0.212]);
const doorDataS = chamferBoxData(-0.056, 0, -0.012, 0.112, 0.278, 0.016, 0.003);
finalizeMesh('Payload_Door_Stbd_Mesh', doorDataS.verts, doorDataS.faces, MATS.hull, { parent: pivDoorStbd });

const pivDoorPort = makePivot('BayDoor_Port', [-0.118, DIM.bayCenterY, 0.212]);
const doorDataP = chamferBoxData(0.056, 0, -0.012, 0.112, 0.278, 0.016, 0.003);
finalizeMesh('Payload_Door_Port_Mesh', doorDataP.verts, doorDataP.faces, MATS.hull, { parent: pivDoorPort });

// =========================================================================
// 5. TOP COMMUNICATIONS DISH / RADAR MAST (Animated Pivot)
// =========================================================================
const mastCollar = latheProfile([[0.001, 0.0], [0.064, 0.0], [0.060, 0.028], [0.044, 0.042], [0.001, 0.042]], 20, false, true);
finalizeMesh('Mast_Base_Collar', mastCollar.verts, mastCollar.faces, MATS.slate, {
  location: [0, DIM.mastBaseY, DIM.mastBaseZ - 0.005],
});

const pivMast = makePivot('Radar_Mast', [0, DIM.mastBaseY, DIM.mastBaseZ + 0.028]);
const mastShaft = tubeBetween([0, 0, -0.005], [0, 0, 0.115], 0.019, 0.016, 14, true);
finalizeMesh('Mast_Shaft', mastShaft.verts, mastShaft.faces, MATS.titanium, { parent: pivMast });

// Dish head tilted slightly upward at top of mast
const dishProf = [
  [0.002, 0.000], [0.045, 0.006], [0.092, 0.024], [0.112, 0.042],
  [0.106, 0.048], [0.086, 0.032], [0.042, 0.014], [0.002, 0.008],
];
const dishData = latheProfile(dishProf, 28, true, false);
const objDish = finalizeMesh('Radar_Dish_Reflector', dishData.verts, dishData.faces, MATS.hull, {
  parent: pivMast,
  location: [0, -0.015, 0.132],
  rotation: [1.18, 0, 0],
});
applyRecalcNormals(objDish);

// Gold thermal foil inner dish insert
const foilProf = [
  [0.002, 0.009], [0.040, 0.015], [0.084, 0.033],
  [0.084, 0.036], [0.040, 0.019], [0.002, 0.013],
];
const foilData = latheProfile(foilProf, 24, true, false);
finalizeMesh('Radar_Dish_Foil', foilData.verts, foilData.faces, MATS.foil, {
  parent: pivMast,
  location: [0, -0.015, 0.132],
  rotation: [1.18, 0, 0],
});

// Feedhorn stalk & brass emitter tip
const feedStalk = tubeBetween([0, -0.015, 0.132], [0, -0.092, 0.165], 0.007, 0.005, 8, true);
finalizeMesh('Radar_Feed_Stalk', feedStalk.verts, feedStalk.faces, MATS.slate, { parent: pivMast });
const feedTip = tubeBetween([0, -0.088, 0.163], [0, -0.106, 0.171], 0.013, 0.009, 12, true);
finalizeMesh('Radar_Feed_Tip', feedTip.verts, feedTip.faces, MATS.brass, { parent: pivMast });

// Twin dorsal whip antennas (embedded into aft avionics deck)
const antL = tubeBetween([0.095, 0.27, 0.465], [0.115, 0.31, 0.72], 0.005, 0.0025, 8, true);
makeMirrorPair('Dorsal_Antenna', antL.verts, antL.faces, MATS.slate);

// =========================================================================
// 6. AFT HEAT-SINK EXHAUST & TWIN ION NOZZLES
// =========================================================================
const aftRecess = chamferBoxData(0, 0.415, 0.352, 0.265, 0.068, 0.135, 0.012);
finalizeMesh('Aft_Exhaust_Bay', aftRecess.verts, aftRecess.faces, MATS.slate);

// Beveled radiator cooling vanes inside aft recess
for (let i = -3; i <= 3; i++) {
  const fin = chamferBoxData(i * 0.012, 0.445, 0.352, 0.006, 0.030, 0.092, 0.001);
  finalizeMesh(`Radiator_Fin_${i + 3}`, fin.verts, fin.faces, MATS.titanium);
}

// Twin hollow aft thruster nozzles with recessed amber ion cores
const nozProf = [
  [0.030, -0.030], [0.044, -0.030], [0.052, 0.010],
  [0.042,  0.042], [0.034,  0.042], [0.026, 0.006],
];
const nozData = latheProfile(nozProf, 22, true, false);
for (const side of [{ s: 1, tag: 'Stbd' }, { s: -1, tag: 'Port' }]) {
  const objNoz = finalizeMesh(`Aft_Nozzle_${side.tag}`, nozData.verts, nozData.faces, MATS.titanium, {
    location: [side.s * DIM.nozzleOffsetX, 0.448, 0.352],
    rotation: [-Math.PI * 0.5, 0, 0],
  });
  applyRecalcNormals(objNoz);

  const core = latheProfile([[0.001, -0.012], [0.027, -0.012], [0.027, 0.008], [0.001, 0.008]], 18, false, true);
  finalizeMesh(`Aft_Nozzle_Core_${side.tag}`, core.verts, core.faces, MATS.emissiveAmber, {
    location: [side.s * DIM.nozzleOffsetX, 0.448, 0.352],
    rotation: [-Math.PI * 0.5, 0, 0],
  });
}

// =========================================================================
// 7. GROUNDED LANDING SKIDS (Rubber Foot Pads Flush at Z = 0.0)
// =========================================================================
for (const side of [{ s: 1, tag: 'Stbd' }, { s: -1, tag: 'Port' }]) {
  const sx = side.s * DIM.skidHalfSpanX;
  const railZ = DIM.skidClearanceZ;

  // Main skid rail with angled ski tips (front & rear)
  const railPts = [
    [sx, -0.45, railZ + 0.055],
    [sx, -0.34, railZ],
    [sx,  0.34, railZ],
    [sx,  0.43, railZ + 0.036],
  ];
  for (let i = 0; i < railPts.length - 1; i++) {
    const seg = tubeBetween(railPts[i], railPts[i + 1], DIM.skidRailRadius, DIM.skidRailRadius, 12, true);
    finalizeMesh(`Skid_Rail_${side.tag}_${i}`, seg.verts, seg.faces, MATS.titanium);
  }

  // Rubberized ground-contact foot pads (flush at Z = 0.0)
  for (const py of [-0.26, 0.26]) {
    const pad = chamferBoxData(sx, py, DIM.skidPadHeight * 0.5 + 0.001, 0.054, 0.115, DIM.skidPadHeight + 0.002, 0.005);
    finalizeMesh(`Skid_Pad_${side.tag}_${py < 0 ? 'F' : 'R'}`, pad.verts, pad.faces, MATS.rubber);
  }

  // Angled shock-absorbing struts embedded cleanly into chassis belly & skid rail
  for (const sy of [-0.18, 0.18]) {
    const pTop = [side.s * 0.155, sy, 0.245];
    const pBot = [sx, sy, railZ + 0.004];
    const strut = tubeBetween(pTop, pBot, 0.014, 0.012, 10, true);
    finalizeMesh(`Skid_Strut_${side.tag}_${sy < 0 ? 'F' : 'R'}`, strut.verts, strut.faces, MATS.slate);
    // Brass hydraulic collar sleeve mid-strut
    const mid = [
      pTop[0] + (pBot[0] - pTop[0]) * 0.45,
      sy,
      pTop[2] + (pBot[2] - pTop[2]) * 0.45,
    ];
    const mid2 = [
      pTop[0] + (pBot[0] - pTop[0]) * 0.58,
      sy,
      pTop[2] + (pBot[2] - pTop[2]) * 0.58,
    ];
    const collar = tubeBetween(mid, mid2, 0.019, 0.019, 10, true);
    finalizeMesh(`Skid_Collar_${side.tag}_${sy < 0 ? 'F' : 'R'}`, collar.verts, collar.faces, MATS.brass);
  }
}

// =========================================================================
// 8. EMBEDDED BLENDER 5.x ANIMATIONS (3 Actions on Named Pivots via NLA)
// =========================================================================
function createKeyAction(name, tracks) {
  const act = D.actions.new(name);
  for (const tr of tracks) {
    const ob = tr.obj;
    if (!ob.animation_data) ob.animation_data_create();
    ob.animation_data.action = act;
    const fc = act.fcurve_ensure_for_datablock(ob, tr.prop, { index: tr.index });
    const co = [];
    for (const [f, v] of tr.keys) {
      co.push(f, v);
    }
    fc.keyframe_points.add(tr.keys.length);
    fc.keyframe_points.foreach_set('co', co);
    for (let i = 0; i < tr.keys.length; i++) {
      fc.keyframe_points[i].interpolation = tr.interp || 'BEZIER';
    }
    fc.update();
    const slot = ob.animation_data.action_slot;
    const nla = ob.animation_data.nla_tracks.new();
    nla.name = name;
    const strip = nla.strips.new(name, Math.round(tr.keys[0][0]), act);
    strip.name = name;
    if (slot) strip.action_slot = slot;
    ob.animation_data.action = null;
  }
  return act;
}

const pivRotorStbd = D.objects.get('Rotor_Stbd');
const pivRotorPort = D.objects.get('Rotor_Port');

// Clip 1: Flight_Hover (loop, 2.0s = 48 frames) — high-speed counter-rotating ducted fans
createKeyAction('Flight_Hover', [
  {
    obj: pivRotorStbd, prop: 'rotation_euler', index: 2, interp: 'LINEAR',
    keys: [[1, 0], [49, Math.PI * 16]],
  },
  {
    obj: pivRotorPort, prop: 'rotation_euler', index: 2, interp: 'LINEAR',
    keys: [[1, 0], [49, -Math.PI * 16]],
  },
]);

// Clip 2: Sensor_Sweep (loop, 4.0s = 96 frames) — gimbal pan/tilt scan + rotating radar mast
createKeyAction('Sensor_Sweep', [
  {
    obj: pivGimbalYaw, prop: 'rotation_euler', index: 2,
    keys: [[1, 0], [25, 0.55], [49, 0], [73, -0.55], [97, 0]],
  },
  {
    obj: pivGimbalPitch, prop: 'rotation_euler', index: 0,
    keys: [[1, 0], [25, -0.26], [49, 0.14], [73, -0.22], [97, 0]],
  },
  {
    obj: pivMast, prop: 'rotation_euler', index: 2, interp: 'LINEAR',
    keys: [[1, 0], [97, Math.PI * 2]],
  },
]);

// Clip 3: Payload_Deploy (one-shot, 2.5s = 60 frames) — ventral payload bay doors open smoothly
createKeyAction('Payload_Deploy', [
  {
    obj: pivDoorStbd, prop: 'rotation_euler', index: 1,
    keys: [[1, 0], [18, 0.08], [46, 1.38], [61, 1.38]],
  },
  {
    obj: pivDoorPort, prop: 'rotation_euler', index: 1,
    keys: [[1, 0], [18, -0.08], [46, -1.38], [61, -1.38]],
  },
]);

// Set clean rest pose at frame 1
C.scene.frame_set(1);

// =========================================================================
// 9. STUDIO LIGHTING & HERO CAMERA (for Cycles CPU renders)
// =========================================================================
function addAreaLight(name, loc, target, energy, size, color) {
  const ld = D.lights.new(name, 'AREA');
  ld.energy = energy;
  ld.size = size;
  ld.color = color;
  const lo = D.objects.new(name, ld);
  lo.location = loc;
  rootCol.objects.link(lo);
  const dx = target[0] - loc[0];
  const dy = target[1] - loc[1];
  const dz = target[2] - loc[2];
  const distXY = Math.sqrt(dx * dx + dy * dy);
  const pitch = Math.atan2(distXY, -dz);
  const yaw = Math.atan2(dy, dx) - Math.PI * 0.5;
  lo.rotation_euler = [pitch, 0, yaw];
  return lo;
}

addAreaLight('Key_Warm',   [2.6, -2.5, 2.4],  [0, 0, 0.34], 240, 2.2, [1.0, 0.94, 0.86]);
addAreaLight('Fill_Cool',  [-2.8, -1.4, 1.6], [0, 0, 0.34], 110, 2.8, [0.80, 0.89, 1.0]);
addAreaLight('Rim_Crisp',  [-0.8, 3.0, 2.0],  [0, 0, 0.38], 220, 2.0, [0.95, 0.98, 1.0]);

// Subtle studio cyclorama floor (for Cycles preview renders ONLY, excluded from GLB export!)
const floorMesh = D.meshes.new('Studio_Floor');
floorMesh.from_pydata([[-6, -6, 0], [6, -6, 0], [6, 6, 0], [-6, 6, 0]], [], [[0, 1, 2, 3]]);
floorMesh.update();
const floorMat = makePbrMaterial('Mat_Studio_Floor', { color: [0.11, 0.125, 0.145], roughness: 0.52, metallic: 0.08 });
floorMesh.materials.append(floorMat);
const objFloor = D.objects.new('Studio_Floor', floorMesh);
rootCol.objects.link(objFloor);

// Neutral studio world background
const world = C.scene.world || D.worlds.new('StudioWorld');
C.scene.world = world;
world.use_nodes = true;
const bg = world.node_tree.nodes.get('Background');
if (bg) {
  bg.inputs.get('Color').default_value = [0.065, 0.075, 0.09, 1.0];
  bg.inputs.get('Strength').default_value = 0.8;
}

// Hero 3/4 camera aimed squarely at drone center [0, 0, 0.34]
const camData = D.cameras.new('Hero_Cam');
camData.lens = 50;
const camObj = D.objects.new('Hero_Cam', camData);
const camPos = [1.85, -1.95, 1.15];
const camTarget = [0.0, 0.0, 0.34];
camObj.location = camPos;
const cdx = camTarget[0] - camPos[0];
const cdy = camTarget[1] - camPos[1];
const cdz = camTarget[2] - camPos[2];
const cDistXY = Math.sqrt(cdx * cdx + cdy * cdy);
camObj.rotation_euler = [Math.atan2(cDistXY, -cdz), 0, Math.atan2(cdy, cdx) - Math.PI * 0.5];
rootCol.objects.link(camObj);
C.scene.camera = camObj;

// Configure Cycles CPU for clean studio preview renders
C.scene.render.engine = 'CYCLES';
C.scene.cycles.device = 'CPU';
C.scene.cycles.samples = 48;
C.scene.cycles.use_denoising = false;
C.scene.render.resolution_x = 960;
C.scene.render.resolution_y = 600;

// Save .blend master file
const blendPath = '/app/applet/baku-assets/helios-m4/helios_m4.blend';
await ba.session.save({ path: blendPath });

// Collect exportable hero object names (exclude Studio_Floor, lights, camera!)
const heroObjects = D.objects
  .filter((o) => o.type === 'MESH' && o.name !== 'Studio_Floor')
  .concat(D.objects.filter((o) => o.type === 'EMPTY'))
  .map((o) => o.name);

// Select only hero objects & pivots for clean GLB export
D.objects.forEach((o) => o.select_set(false));
for (const nm of heroObjects) {
  const ob = D.objects.get(nm);
  if (ob) ob.select_set(true);
}

// Export glTF 2.0 binary (.glb) with animations + embedded PBR PNG textures
const glbPath = '/app/applet/baku-assets/helios-m4/helios_m4.glb';
bpy.ops.export_scene.gltf({
  filepath: glbPath,
  export_format: 'GLB',
  use_selection: true,
  export_yup: true,
  export_apply: false,
  export_texcoords: true,
  export_normals: true,
  export_tangents: true,
  export_image_format: 'AUTO',
  export_materials: 'EXPORT',
  export_animations: true,
  export_animation_mode: 'NLA_TRACKS',
});

// Compute exact per-object triangle breakdown
const meshStats = [];
let totalTris = 0;
let totalVerts = 0;
for (const ob of D.objects) {
  if (ob.type !== 'MESH' || ob.name === 'Studio_Floor') continue;
  let tris = 0;
  const polys = ob.data.polygons;
  for (let i = 0; i < polys.length; i++) {
    tris += Math.max(0, polys[i].vertices.length - 2);
  }
  const verts = ob.data.vertices.length;
  totalTris += tris;
  totalVerts += verts;
  meshStats.push({ name: ob.name, tris, verts, material: ob.data.materials[0]?.name || 'none' });
}
meshStats.sort((a, b) => b.tris - a.tris);

return {
  blendPath,
  glbPath,
  totalObjects: meshStats.length,
  totalTris,
  totalVerts,
  topObjects: meshStats.slice(0, 12),
  materials: Object.keys(MATS).map((k) => MATS[k].name),
  animations: DIM.clips,
};

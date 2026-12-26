// High-detail modular humanoid foundation for Baku + Blender.
// Unclothed anatomy base: no clothing, armor, hair, weapons, props, or symbols.
// Z-up, front -Y, metric, ~1.78 m. Export target: one rigged GLB.

import bpy from 'bpy';

const D = bpy.data;
const C = bpy.context;
const OUT = 'baku-assets/build-output/character_base.glb';

// Reset isolated Baku scene.
D.objects.forEach((o) => D.objects.remove(o, { do_unlink: true }));
D.meshes.forEach((m) => D.meshes.remove(m));
D.metaballs.forEach((m) => D.metaballs.remove(m));
D.armatures.forEach((a) => D.armatures.remove(a));
D.materials.forEach((m) => D.materials.remove(m));

C.scene.unit_settings.system = 'METRIC';
C.scene.unit_settings.scale_length = 1.0;
C.scene.render.fps = 30;
C.scene.frame_start = 1;
C.scene.frame_end = 30;

function material(name, color, roughness, metallic = 0.0) {
  const m = D.materials.new(name);
  m.diffuse_color = [...color, 1.0];
  m.use_nodes = true;
  const p = m.node_tree.nodes.get('Principled BSDF');
  p.inputs.get('Base Color').default_value = [...color, 1.0];
  p.inputs.get('Roughness').default_value = roughness;
  p.inputs.get('Metallic').default_value = metallic;
  return m;
}
const skin = material('MAT_Skin_Neutral', [0.30, 0.145, 0.092], 0.62);
const sclera = material('MAT_Eye_Sclera', [0.82, 0.78, 0.70], 0.28);
const iris = material('MAT_Iris', [0.105, 0.045, 0.022], 0.3);
const pupil = material('MAT_Pupil', [0.008, 0.006, 0.005], 0.18);

// Continuous high-resolution anatomical surface built from overlapping sculpt volumes.
const field = D.metaballs.new('Humanoid_Anatomy_Field');
field.resolution = 0.006;
field.render_resolution = 0.004;
field.threshold = 0.62;
const source = D.objects.new('ANATOMY_FIELD', field);
C.collection.objects.link(source);

function vol(x, y, z, sx, sy, sz, stiffness = 2.0) {
  const e = field.elements.new();
  e.type = 'ELLIPSOID';
  e.co = [x, y, z];
  e.radius = 1.0;
  e.size_x = sx; e.size_y = sy; e.size_z = sz;
  e.stiffness = stiffness;
}

// Pelvis, gluteal mass, waist, abdominal wall and obliques.
vol(0, 0.015, 0.91, 0.205, 0.135, 0.15);
vol(0, 0.075, 0.84, 0.19, 0.105, 0.105);
vol(0, 0.008, 1.045, 0.153, 0.112, 0.13);
vol(0, -0.012, 1.155, 0.166, 0.12, 0.14);
for (const s of [-1, 1]) {
  vol(s * 0.135, -0.005, 1.12, 0.052, 0.092, 0.12);
  // Pectoral masses, serratus, trapezius and shoulder girdle.
  vol(s * 0.112, -0.092, 1.365, 0.115, 0.060, 0.095);
  vol(s * 0.19, -0.055, 1.265, 0.042, 0.038, 0.12);
  vol(s * 0.12, 0.035, 1.465, 0.09, 0.075, 0.12);
  vol(s * 0.228, 0.005, 1.405, 0.105, 0.105, 0.11);
  // Deltoids, biceps, triceps, brachialis and forearm muscle groups.
  vol(s * 0.285, -0.005, 1.315, 0.083, 0.084, 0.145);
  vol(s * 0.315, -0.045, 1.245, 0.062, 0.057, 0.13);
  vol(s * 0.325, 0.047, 1.245, 0.059, 0.061, 0.13);
  vol(s * 0.342, -0.012, 1.125, 0.058, 0.062, 0.075);
  vol(s * 0.355, -0.025, 1.035, 0.052, 0.055, 0.115);
  vol(s * 0.36, 0.024, 1.035, 0.048, 0.052, 0.11);
  vol(s * 0.37, -0.012, 0.925, 0.039, 0.043, 0.055);
  // Palm, four individually articulated-looking fingers and thumb.
  vol(s * 0.378, -0.035, 0.858, 0.055, 0.033, 0.065);
  for (let f = 0; f < 4; f++) {
    const fx = s * (0.337 + f * 0.025);
    const length = [0.071, 0.082, 0.078, 0.064][f];
    vol(fx, -0.042, 0.785, 0.0115, 0.013, length, 2.2);
    vol(fx, -0.044, 0.785 - length * 0.58, 0.010, 0.011, length * 0.38, 2.2);
  }
  vol(s * 0.315, -0.048, 0.835, 0.022, 0.018, 0.047);
  vol(s * 0.302, -0.053, 0.805, 0.018, 0.016, 0.035);
  // Hip, quadriceps, hamstrings, knee, gastrocnemius, soleus and ankle.
  vol(s * 0.115, 0.01, 0.875, 0.115, 0.125, 0.13);
  vol(s * 0.12, -0.035, 0.705, 0.095, 0.105, 0.205);
  vol(s * 0.12, 0.065, 0.70, 0.082, 0.086, 0.19);
  vol(s * 0.12, -0.008, 0.49, 0.073, 0.08, 0.078);
  vol(s * 0.12, 0.035, 0.32, 0.067, 0.078, 0.17);
  vol(s * 0.12, -0.018, 0.32, 0.051, 0.063, 0.15);
  vol(s * 0.12, 0.01, 0.125, 0.046, 0.05, 0.06);
  vol(s * 0.12, -0.075, 0.066, 0.069, 0.14, 0.052);
  for (let t = 0; t < 5; t++) {
    const tx = s * (0.075 + t * 0.022);
    vol(tx, -0.17 + Math.abs(t - 2) * 0.012, 0.052, 0.014, 0.055 - t * 0.004, 0.022, 2.0);
  }
}

// Rib cage, clavicles, neck and sculpted head mass.
vol(0, 0.012, 1.315, 0.222, 0.14, 0.18);
vol(0, 0.045, 1.445, 0.105, 0.095, 0.075);
vol(0, 0.008, 1.525, 0.071, 0.073, 0.105);
vol(0, -0.006, 1.666, 0.105, 0.108, 0.145);
vol(0, -0.028, 1.602, 0.085, 0.09, 0.077);
vol(0, -0.073, 1.574, 0.057, 0.052, 0.032); // chin
for (const s of [-1, 1]) {
  vol(s * 0.096, 0.002, 1.655, 0.027, 0.043, 0.052); // ears
  vol(s * 0.052, -0.086, 1.635, 0.047, 0.034, 0.036); // cheek planes
  vol(s * 0.045, -0.091, 1.704, 0.048, 0.031, 0.023); // brow ridge
}
// Nose bridge, tip and alae; subtle lip forms.
vol(0, -0.112, 1.665, 0.019, 0.035, 0.052);
vol(0, -0.139, 1.635, 0.026, 0.03, 0.021);
for (const s of [-1, 1]) vol(s * 0.019, -0.126, 1.635, 0.014, 0.022, 0.014);
vol(0, -0.119, 1.596, 0.035, 0.018, 0.009);
vol(0, -0.118, 1.584, 0.032, 0.016, 0.008);

// Convert and refine the continuous surface.
C.view_layer.objects.active = source;
source.select_set(true);
bpy.ops.object.convert({ target: 'MESH' });
const body = C.active_object;
body.name = 'Body_Mesh';
body.data.name = 'Body_Anatomical_Surface';
body.data.materials.append(skin);
for (const p of body.data.polygons) p.use_smooth = true;
const smooth = body.modifiers.new('Surface_Refinement', 'SMOOTH');
smooth.factor = 1.15;
smooth.iterations = 4;
C.view_layer.objects.active = body;
bpy.ops.object.modifier_apply({ modifier: smooth.name });
bpy.ops.object.mode_set({ mode: 'EDIT' });
bpy.ops.mesh.select_all({ action: 'SELECT' });
bpy.ops.uv.smart_project({ island_margin: 0.008 });
bpy.ops.object.mode_set({ mode: 'OBJECT' });
bpy.ops.object.transform_apply({ location: true, rotation: true, scale: true });

// Eye components: paired sclera, iris and pupil, facing forward (-Y).
function sphere(name, loc, scale, mat, segments = 24, rings = 16) {
  bpy.ops.mesh.primitive_uv_sphere_add({ segments, ring_count: rings, radius: 1, location: loc });
  const o = C.object;
  o.name = name;
  o.scale = scale;
  bpy.ops.object.transform_apply({ location: false, rotation: false, scale: true });
  o.data.materials.append(mat);
  for (const p of o.data.polygons) p.use_smooth = true;
  return o;
}
for (const s of [-1, 1]) {
  sphere(s < 0 ? 'Eye_Sclera_L' : 'Eye_Sclera_R', [s * 0.043, -0.101, 1.672], [0.027, 0.018, 0.018], sclera);
  sphere(s < 0 ? 'Eye_Iris_L' : 'Eye_Iris_R', [s * 0.043, -0.117, 1.672], [0.011, 0.006, 0.011], iris, 20, 12);
  sphere(s < 0 ? 'Eye_Pupil_L' : 'Eye_Pupil_R', [s * 0.043, -0.122, 1.672], [0.005, 0.003, 0.006], pupil, 16, 10);
}

// Full deformation skeleton with torso, neck/head, arms, hands, legs and feet.
const armData = D.armatures.new('Humanoid_Rig');
const rig = D.objects.new('Armature_Humanoid', armData);
C.collection.objects.link(rig);
C.view_layer.objects.active = rig;
rig.select_set(true);
bpy.ops.object.mode_set({ mode: 'EDIT' });
const bones = {};
function bone(name, head, tail, parent = null, connected = false) {
  const b = armData.edit_bones.new(name);
  b.head = head; b.tail = tail;
  if (parent) { b.parent = bones[parent]; b.use_connect = connected; }
  bones[name] = b;
  return b;
}
bone('root', [0, 0, 0.02], [0, 0, 0.90]);
bone('pelvis', [0, 0, 0.86], [0, 0, 1.00], 'root');
bone('spine', [0, 0, 1.00], [0, 0, 1.20], 'pelvis');
bone('chest', [0, 0, 1.20], [0, 0, 1.42], 'spine', true);
bone('neck', [0, 0, 1.42], [0, 0, 1.56], 'chest', true);
bone('head', [0, 0, 1.56], [0, 0, 1.77], 'neck', true);
for (const s of [-1, 1]) {
  const side = s < 0 ? 'L' : 'R';
  bone('clavicle.' + side, [0, 0, 1.40], [s * 0.23, 0, 1.40], 'chest');
  bone('upper_arm.' + side, [s * 0.23, 0, 1.40], [s * 0.34, 0, 1.13], 'clavicle.' + side);
  bone('forearm.' + side, [s * 0.34, 0, 1.13], [s * 0.37, -0.01, 0.91], 'upper_arm.' + side, true);
  bone('hand.' + side, [s * 0.37, -0.01, 0.91], [s * 0.38, -0.04, 0.82], 'forearm.' + side, true);
  for (let f = 0; f < 4; f++) {
    const x = s * (0.337 + f * 0.025);
    bone('finger' + (f + 1) + '.' + side, [x, -0.04, 0.82], [x, -0.045, 0.75], 'hand.' + side);
  }
  bone('thumb.' + side, [s * 0.32, -0.04, 0.85], [s * 0.30, -0.05, 0.79], 'hand.' + side);
  bone('thigh.' + side, [s * 0.11, 0.01, 0.89], [s * 0.12, 0.0, 0.49], 'pelvis');
  bone('shin.' + side, [s * 0.12, 0.0, 0.49], [s * 0.12, 0.01, 0.12], 'thigh.' + side, true);
  bone('foot.' + side, [s * 0.12, 0.01, 0.12], [s * 0.12, -0.16, 0.06], 'shin.' + side, true);
}
bpy.ops.object.mode_set({ mode: 'OBJECT' });
rig.show_in_front = true;
rig.display_type = 'WIRE';

// Automatic skin weights for the body; keep eye meshes rigidly attached to head.
bpy.ops.object.select_all({ action: 'DESELECT' });
body.select_set(true);
rig.select_set(true);
C.view_layer.objects.active = rig;
bpy.ops.object.parent_set({ type: 'ARMATURE_AUTO' });
for (const o of D.objects) {
  if (o.name.startsWith('Eye_')) {
    o.parent = rig;
    o.parent_type = 'ARMATURE';
    const head = armData.bones.get('head');
    if (head) {
      const g = o.vertex_groups.new({ name: 'head' });
      const ids = o.data.vertices.map(v => v.index);
      g.add(ids, 1.0, 'REPLACE');
      const mod = o.modifiers.new('Head_Attachment', 'ARMATURE');
      mod.object = rig;
    }
  }
}

// Neutral A-pose, clean origins and game-engine metadata.
body['asset_type'] = 'modular_humanoid_base';
body['quality_target'] = 'game_ready_rigged_base';
body['height_m'] = 1.78;
body['front_axis'] = '-Y';
body['coordinate_system'] = 'Z_UP_METRIC';
body['status'] = 'rigged_anatomical_base';
body['notes'] = 'Unclothed anatomical foundation. Equipment and clothing are intended as separate modular assets.';
rig['skeleton_type'] = 'humanoid';
rig['deformation_rig'] = true;

// Ensure the scene exports only the character and its skeleton.
C.scene.render.engine = 'BLENDER_EEVEE_NEXT';
C.scene['asset_name'] = 'Character Base';
C.scene['export_format'] = 'glb';
await ba.export.glb({ path: OUT });
console.log('Exported single GLB: rigged anatomical humanoid base.');

// Procedural neutral humanoid base for Baku + Blender.
// Creates a smooth, unclothed, unarmored base body for a modular game character.
// Coordinate convention: Z-up, front = -Y, height ~= 1.78 m.
// This is a first-pass body mesh/blockout; skinning, facial refinement and in-engine QA remain follow-up steps.

import bpy from 'bpy';

const D = bpy.data;
const C = bpy.context;

// Clean only the active scene; this script is intended to run in its own Baku scene.
D.objects.forEach((o) => D.objects.remove(o, { do_unlink: true }));
D.meshes.forEach((m) => D.meshes.remove(m));
D.metaballs.forEach((m) => D.metaballs.remove(m));
D.materials.forEach((m) => D.materials.remove(m));

C.scene.unit_settings.system = 'METRIC';
C.scene.unit_settings.scale_length = 1.0;

// Neutral matte skin material. No clothing, armor, weapons, hair, or accessories.
const skin = D.materials.new('MAT_Skin_Base');
skin.diffuse_color = [0.32, 0.16, 0.105, 1.0];
skin.use_nodes = true;
const bsdf = skin.node_tree.nodes.get('Principled BSDF');
bsdf.inputs.get('Base Color').default_value = [0.32, 0.16, 0.105, 1.0];
bsdf.inputs.get('Roughness').default_value = 0.68;
bsdf.inputs.get('Metallic').default_value = 0.0;

// Metaball ellipsoids fuse into one continuous organic body surface.
const mb = D.metaballs.new('Humanoid_Base_Field');
mb.resolution = 0.018;
mb.render_resolution = 0.012;
mb.threshold = 0.62;
const body = D.objects.new('HUMANOID_BASE_FIELD', mb);
C.collection.objects.link(body);

function ellipsoid(name, x, y, z, sx, sy, sz, stiffness = 2.0) {
  const e = mb.elements.new();
  e.type = 'ELLIPSOID';
  e.co = [x, y, z];
  e.radius = 1.0;
  e.size_x = sx;
  e.size_y = sy;
  e.size_z = sz;
  e.stiffness = stiffness;
  return e;
}

// Pelvis and torso: tapered, gently overlapping volumes.
ellipsoid('pelvis', 0, 0.015, 0.91, 0.205, 0.125, 0.145);
ellipsoid('waist', 0, 0.012, 1.055, 0.155, 0.108, 0.135);
ellipsoid('abdomen', 0, 0.005, 1.17, 0.165, 0.115, 0.145);
ellipsoid('ribcage', 0, 0.012, 1.315, 0.225, 0.135, 0.175);
ellipsoid('upper_chest', 0, 0.018, 1.405, 0.218, 0.13, 0.105);
ellipsoid('neck', 0, 0.01, 1.535, 0.072, 0.073, 0.105);
ellipsoid('head', 0, -0.005, 1.665, 0.105, 0.105, 0.145);
ellipsoid('jaw', 0, -0.022, 1.595, 0.082, 0.086, 0.075);

// Shoulder girdle and arms, relaxed slightly away from the torso.
for (const s of [-1, 1]) {
  ellipsoid('shoulder', s * 0.235, 0.012, 1.405, 0.105, 0.105, 0.105);
  ellipsoid('upper_arm', s * 0.315, 0.005, 1.275, 0.072, 0.075, 0.155);
  ellipsoid('elbow', s * 0.345, -0.002, 1.13, 0.062, 0.064, 0.067);
  ellipsoid('forearm', s * 0.36, -0.008, 1.015, 0.055, 0.061, 0.125);
  ellipsoid('wrist', s * 0.372, -0.012, 0.91, 0.041, 0.045, 0.05);
  ellipsoid('palm', s * 0.38, -0.025, 0.855, 0.055, 0.035, 0.075);
  // Simplified joined fingers: intentionally neutral, suitable for a first rigging pass.
  for (let f = 0; f < 4; f++) {
    const fx = s * (0.345 + f * 0.022);
    ellipsoid('finger', fx, -0.034, 0.785, 0.012, 0.014, 0.055);
  }
  ellipsoid('thumb', s * 0.315, -0.035, 0.835, 0.022, 0.018, 0.052);
}

// Legs and feet: straight neutral stance, with a small gap between the feet.
for (const s of [-1, 1]) {
  ellipsoid('hip', s * 0.112, 0.015, 0.88, 0.112, 0.12, 0.12);
  ellipsoid('thigh', s * 0.12, 0.012, 0.69, 0.095, 0.105, 0.205);
  ellipsoid('knee', s * 0.12, -0.002, 0.49, 0.072, 0.078, 0.075);
  ellipsoid('calf', s * 0.12, 0.025, 0.30, 0.068, 0.078, 0.185);
  ellipsoid('ankle', s * 0.12, 0.012, 0.115, 0.048, 0.052, 0.06);
  ellipsoid('foot', s * 0.12, -0.075, 0.065, 0.068, 0.135, 0.052);
}

// Convert fused field to a polygon mesh and smooth the surface.
C.view_layer.objects.active = body;
body.select_set(true);
bpy.ops.object.convert({ target: 'MESH' });
const meshObj = C.active_object;
meshObj.name = 'Humanoid_Body';
meshObj.data.name = 'Humanoid_Body_Mesh';
meshObj.data.materials.append(skin);

for (const p of meshObj.data.polygons) p.use_smooth = true;

// Generate a UV layer for downstream texturing. Smart projection is a safe initial unwrap.
bpy.ops.object.mode_set({ mode: 'EDIT' });
bpy.ops.mesh.select_all({ action: 'SELECT' });
bpy.ops.uv.smart_project({ island_margin: 0.015 });
bpy.ops.object.mode_set({ mode: 'OBJECT' });

// Origin at the ground plane; apply transforms for predictable game-engine dimensions.
meshObj.location = [0, 0, 0];
bpy.ops.object.transform_apply({ location: true, rotation: true, scale: true });

// Scene metadata for the next rigging/export pass.
meshObj['asset_type'] = 'modular_humanoid_base';
meshObj['height_m'] = 1.78;
meshObj['front_axis'] = '-Y';
meshObj['status'] = 'unrigged_first_pass';
meshObj['notes'] = 'No clothing, armor, weapons, hair, or accessories. Add armature and validate proportions before production use.';

// Save native scene and export a GLB preview.
const outDir = '/app/applet/baku-assets/character-base';
bpy.ops.wm.save_as_mainfile({ filepath: outDir + '/character_base.blend' });
bpy.ops.export_scene.gltf({
  filepath: outDir + '/character_base.glb',
  export_format: 'GLB',
  export_apply: true,
  export_texcoords: true,
  export_normals: true,
  export_materials: 'EXPORT',
});

console.log('Character base generated: Humanoid_Body; approx. 1.78 m; unrigged first pass.');

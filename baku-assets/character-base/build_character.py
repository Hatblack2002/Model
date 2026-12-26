import bpy
import os

# Neutral, unclothed humanoid base. Z-up; front is -Y; nominal height ~1.78m.
scene = bpy.context.scene
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
for datablocks in (bpy.data.meshes, bpy.data.metaballs, bpy.data.materials):
    for block in list(datablocks):
        if block.users == 0:
            datablocks.remove(block)

scene.unit_settings.system = "METRIC"
scene.unit_settings.scale_length = 1.0

skin = bpy.data.materials.new("MAT_Skin_Base")
skin.diffuse_color = (0.32, 0.16, 0.105, 1.0)
skin.use_nodes = True
bsdf = skin.node_tree.nodes.get("Principled BSDF")
bsdf.inputs["Base Color"].default_value = (0.32, 0.16, 0.105, 1.0)
bsdf.inputs["Roughness"].default_value = 0.68
bsdf.inputs["Metallic"].default_value = 0.0

mb = bpy.data.metaballs.new("Humanoid_Base_Field")
mb.resolution = 0.018
mb.render_resolution = 0.012
mb.threshold = 0.62
body = bpy.data.objects.new("HUMANOID_BASE_FIELD", mb)
bpy.context.collection.objects.link(body)

def ellipsoid(x, y, z, sx, sy, sz, stiffness=2.0):
    e = mb.elements.new()
    e.type = "ELLIPSOID"
    e.co = (x, y, z)
    e.radius = 1.0
    e.size_x, e.size_y, e.size_z = sx, sy, sz
    e.stiffness = stiffness

# Core body
ellipsoid(0, .015, .91, .205, .125, .145)
ellipsoid(0, .012, 1.055, .155, .108, .135)
ellipsoid(0, .005, 1.17, .165, .115, .145)
ellipsoid(0, .012, 1.315, .225, .135, .175)
ellipsoid(0, .018, 1.405, .218, .13, .105)
ellipsoid(0, .01, 1.535, .072, .073, .105)
ellipsoid(0, -.005, 1.665, .105, .105, .145)
ellipsoid(0, -.022, 1.595, .082, .086, .075)

for s in (-1, 1):
    # Arms and hands
    ellipsoid(s*.235, .012, 1.405, .105, .105, .105)
    ellipsoid(s*.315, .005, 1.275, .072, .075, .155)
    ellipsoid(s*.345, -.002, 1.13, .062, .064, .067)
    ellipsoid(s*.36, -.008, 1.015, .055, .061, .125)
    ellipsoid(s*.372, -.012, .91, .041, .045, .05)
    ellipsoid(s*.38, -.025, .855, .055, .035, .075)
    for f in range(4):
        ellipsoid(s*(.345 + f*.022), -.034, .785, .012, .014, .055)
    ellipsoid(s*.315, -.035, .835, .022, .018, .052)
    # Legs and feet
    ellipsoid(s*.112, .015, .88, .112, .12, .12)
    ellipsoid(s*.12, .012, .69, .095, .105, .205)
    ellipsoid(s*.12, -.002, .49, .072, .078, .075)
    ellipsoid(s*.12, .025, .30, .068, .078, .185)
    ellipsoid(s*.12, .012, .115, .048, .052, .06)
    ellipsoid(s*.12, -.075, .065, .068, .135, .052)

bpy.context.view_layer.objects.active = body
body.select_set(True)
bpy.ops.object.convert(target="MESH")
mesh_obj = bpy.context.object
mesh_obj.name = "Humanoid_Body"
mesh_obj.data.name = "Humanoid_Body_Mesh"
mesh_obj.data.materials.append(skin)
for poly in mesh_obj.data.polygons:
    poly.use_smooth = True

bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(island_margin=0.015)
bpy.ops.object.mode_set(mode="OBJECT")
mesh_obj.location = (0, 0, 0)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

mesh_obj["asset_type"] = "modular_humanoid_base"
mesh_obj["height_m"] = 1.78
mesh_obj["front_axis"] = "-Y"
mesh_obj["status"] = "unrigged_first_pass"
mesh_obj["notes"] = "Unclothed and unarmored base mesh. Rigging and in-engine QA still required."

out_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "build-output"))
os.makedirs(out_dir, exist_ok=True)
blend_path = os.path.join(out_dir, "character_base.blend")
glb_path = os.path.join(out_dir, "character_base.glb")
bpy.ops.wm.save_as_mainfile(filepath=blend_path)
bpy.ops.export_scene.gltf(filepath=glb_path, export_format="GLB",
                          export_apply=True, export_texcoords=True,
                          export_normals=True, export_materials="EXPORT")
print("BUILD_OK", blend_path, glb_path)

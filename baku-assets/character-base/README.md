# Character Base — Baku asset

This folder is a separate work area for the game's first modular humanoid body. It does not replace or modify HELIOS-M4.

## Current generator

- `build_character.js`: procedural Blender/Baku generator.
- Creates one fused, smooth humanoid body mesh at approximately 1.78 m.
- Neutral standing pose; front faces -Y; Z-up; metric units.
- No clothing, armor, weapons, hair, flag, national symbols, or accessories.
- Adds a simple matte skin material and an initial UV unwrap.
- Exports `character_base.blend` and `character_base.glb` when run in the configured Baku/Blender environment.

## Important status

The generator has been committed, but it has **not** been executed in Baku or Blender from this repository session. Therefore the .blend/.glb exports do not exist yet and the mesh has not passed visual, topology, deformation, or game-engine QA.

This is a first-pass fused body blockout, not a production-ready rigged character. Next steps after execution:

1. Inspect front, side, back, and three-quarter renders.
2. Refine anatomy, hands, feet, face, and proportions.
3. Create an armature and skin weights; test shoulder, elbow, hip, and knee deformation.
4. Validate UVs, normals, scale, and GLB import in the game's runtime.
5. Keep equipment as separate modular assets attached to named body sockets.

## Run

Run `build_character.js` using the same Baku/Blender JavaScript workflow used for `baku-assets/helios-m4/build_helios.js`. Ensure the output directory `/app/applet/baku-assets/character-base` exists in that execution environment before running, since the script writes its native and GLB outputs there.

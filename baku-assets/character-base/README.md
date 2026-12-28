# Character Base — Professional humanoid GLB

Independent game-character asset work area. HELIOS-M4 is not modified.

## Deliverable

- **One downloadable format: GLB 2.0** at `baku-assets/build-output/character_base.glb`.
- The GitHub Actions artifact contains only that GLB.
- No BLEND or source files are included in the downloadable artifact.

## Character specification

- Unclothed anatomical foundation; no armor, clothes, hair, weapons, accessories, flags, or symbols.
- Approximate human height: 1.78 m; metric, Z-up, front facing -Y.
- Refined continuous body surface with torso, shoulder, arm, forearm, hand/finger, pelvis, thigh, calf and foot forms.
- Facial volumes and separate eye components.
- Humanoid deformation skeleton with torso, head, arms, fingers, legs and feet.
- Skin and eye materials, UV unwrap, smooth shading.
- Intended for modular equipment and clothing to be added as separate game assets.

## Automated quality gate

The Baku workflow checks the GLB 2.0 binary header and embedded JSON, verifies mesh/node/material presence, and requires an exported skin with a full joint hierarchy before publishing the artifact.

A successful export and structural check do not replace visual review, deformation testing, retopology review, or import testing in the target game engine. Those checks must be completed before calling the asset production-final.

## Build

The GitHub Actions workflow on `feature/character-base` runs the generator through Baku/Blender and publishes only `character_base.glb`.

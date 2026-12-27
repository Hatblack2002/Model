# GTA IV Android ARM64

This directory tracks the native Android ARM64 port integration. It is not a fake gameplay prototype and does not contain Rockstar game data.

## Upstream implementation

The selected starting point is [Jauidev/LibertyDroid](https://github.com/Jauidev/LibertyDroid), pinned as a Git submodule at:

- Commit: `c06959838a1d7587a512d93946e222345377c2b8`
- License: GPL-3.0 (retain upstream notices and third-party licenses)
- Platform: Android 10+, `arm64-v8a`, Vulkan 1.2
- Architecture: Xbox 360 PowerPC `default.xex` -> XenonRecomp-generated C++ -> Android NDK ARM64; Xbox kernel/runtime compatibility layer; Vulkan renderer; Android launcher/JNI.

This is a real existing native port codebase, not Rockstar source code. Our work must preserve attribution and identify all modifications. Do not represent upstream code as independently authored.

## Scope and repository boundaries

- Keep the existing web studio, Baku assets, character-base work and HELIOS-M4 untouched.
- GTA IV work lives only under `ports/gta-iv-android/` and its dedicated branch `gta4-android-arm64`.
- The upstream implementation is a submodule under `upstream/`; do not copy game data into Git.
- Do not distribute ISO images, XEX executables, title updates, game assets, keys, saves or copyrighted material.
- Build artifacts are not considered verified until a reproducible build completes and an APK is installed and tested on physical ARM64 Android hardware.

## Current upstream compatibility target

The upstream README documents:
- Android 10+ and ARM64 (`arm64-v8a`)
- Vulkan 1.2 with descriptor indexing, buffer device address, depth clamp, sample-rate shading, independent blend and dynamic rendering
- GTA IV USA Xbox 360 image, Title ID `545407F2`, Media ID `6AC07221`, `default.xex` version 5, without title updates
- Approximately 7.3 GB ISO and 6.6 GB installed space
- Touch controls or gamepad

The exact accepted image must be validated by the upstream installer. Never weaken its version checks to accept incompatible dumps.

## Build prerequisites documented upstream

The upstream build guide currently specifies Windows + Git Bash, Python 3, Node.js, Android SDK build-tools 36.0.0, Android platform 34, CMake 3.31.6, Android NDK 27.2.12479018, JDK, Visual Studio Build Tools 2022, plus fetched pinned dependencies and a compatible Turnip driver package. The build scripts use Windows paths and Windows tool binaries; a Linux GitHub Actions job is not a valid substitute.

The upstream build steps include:
1. `bash tools/fetch-deps.sh`
2. Add the required Turnip package to `third_party/turnip/v26.0.0-R8/`
3. Provide the LibertyRecomp assets/dependencies as documented upstream
4. Supply a legally obtained compatible game image locally; extract the required `default.xex` to the documented private paths
5. Run the XenonRecomp and Android build scripts from the upstream README
6. Package and sign the APK locally

No APK is claimed to have been built by this integration commit.

## Development gates

1. Reproducible clean checkout and submodule initialization.
2. Dependency fetch integrity and license/notice audit.
3. Build ARM64 native libraries and launcher with the documented NDK.
4. Validate APK ABI, manifest, native libraries, signing and 16 KiB page alignment.
5. Install and launch on physical devices; capture logs and measure frame pacing, audio, controls, thermals and save persistence.
6. Fix reproducible defects in isolated commits with tests and upstream attribution.

## First technical risks

- Upstream's last recorded source commit is October 30, 2026; verify no newer canonical upstream or security fixes before rebasing.
- Upstream README documents a Windows-specific build chain; clean-clone reproducibility must be tested rather than assumed.
- Vulkan feature support and driver quality vary by GPU. Adreno/Turnip and Mali/system-driver paths need separate device validation.
- A successful APK build does not prove gameplay correctness or performance.
- GTA IV is proprietary. Users must provide their own legally obtained compatible game files; this repository must never contain them.

## Upstream links

- [LibertyDroid source](https://github.com/Jauidev/LibertyDroid)
- [Upstream build guide](https://github.com/Jauidev/LibertyDroid/blob/main/README.md)
- [Upstream license](https://github.com/Jauidev/LibertyDroid/blob/main/LICENSE)
- [XenonRecomp](https://github.com/hedge-dev/XenonRecomp)
- [XenosRecomp](https://github.com/sonicnext-dev/XenosRecomp)
- [Xenia Canary](https://github.com/xenia-canary/xenia-canary)

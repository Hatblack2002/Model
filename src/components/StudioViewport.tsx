import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  type AssetStats,
  CAMERA_PRESETS,
  type CameraPresetId,
  CLIP_METADATA,
  type LightingPreset,
} from '../types/studio';

interface StudioViewportProps {
  cameraPreset: CameraPresetId;
  lighting: LightingPreset;
  wireframe: boolean;
  activeClip: string;
  playing: boolean;
  modelUrl: string;
  onLoaded: (stats: AssetStats) => void;
  onError: (msg: string) => void;
}

const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.5);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.24)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function StudioViewport({
  cameraPreset,
  lighting,
  wireframe,
  activeClip,
  playing,
  modelUrl,
  onLoaded,
  onError,
}: StudioViewportProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  // Refs synced to latest props so Three.js lifecycle never tears down on UI updates
  const presetRef = useRef<CameraPresetId>(cameraPreset);
  const lightingRef = useRef<LightingPreset>(lighting);
  const wireframeRef = useRef<boolean>(wireframe);
  const activeClipRef = useRef<string>(activeClip);
  const playingRef = useRef<boolean>(playing);
  const transitionActiveRef = useRef<boolean>(false);
  const onLoadedRef = useRef(onLoaded);
  const onErrorRef = useRef(onError);

  const sceneApiRef = useRef<{
    applyLighting: (mode: LightingPreset) => void;
    applyWireframe: (on: boolean) => void;
    applyClip: (name: string, isPlaying: boolean) => void;
    triggerCamera: (id: CameraPresetId) => void;
    requestRender: () => void;
  } | null>(null);

  onLoadedRef.current = onLoaded;
  onErrorRef.current = onError;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0e1116);
    scene.fog = new THREE.FogExp2(0x0e1116, 0.065);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.05, 40);
    const heroPreset = CAMERA_PRESETS[0];
    camera.position.set(...heroPreset.position);

    // Extra orthographic-like perspective cameras for 4-view grid
    const quadCams: Array<{ label: string; cam: THREE.PerspectiveCamera }> = [
      { label: '3/4', cam: new THREE.PerspectiveCamera(38, 1, 0.05, 40) },
      { label: 'Frente', cam: new THREE.PerspectiveCamera(35, 1, 0.05, 40) },
      { label: 'Lado', cam: new THREE.PerspectiveCamera(35, 1, 0.05, 40) },
      { label: 'Arriba', cam: new THREE.PerspectiveCamera(35, 1, 0.05, 40) },
    ];
    quadCams[0].cam.position.set(1.85, 1.05, 1.85);
    quadCams[1].cam.position.set(0, 0.42, 2.55);
    quadCams[2].cam.position.set(2.55, 0.48, 0);
    quadCams[3].cam.position.set(0.01, 2.95, 0.01);
    for (const q of quadCams) q.cam.lookAt(0, 0.34, 0);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...heroPreset.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.55;
    controls.maxDistance = 6.5;
    controls.maxPolarAngle = Math.PI * 0.94;
    controls.update();

    controls.addEventListener('start', () => {
      transitionActiveRef.current = false;
    });

    // Studio 3-point lighting rig
    const hemiLight = new THREE.HemisphereLight(0xc8dcf5, 0x252830, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dd, 2.35);
    keyLight.position.set(3.2, 4.0, 2.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -2.2;
    keyLight.shadow.camera.right = 2.2;
    keyLight.shadow.camera.top = 2.2;
    keyLight.shadow.camera.bottom = -2.2;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xb8d4f2, 1.0);
    fillLight.position.set(-3.4, 1.8, 1.6);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 1.35);
    rimLight.position.set(-1.4, 2.6, -3.5);
    scene.add(rimLight);

    // Subtle studio floor & contact shadow grounding
    const floorGeo = new THREE.CircleGeometry(9, 64);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x161a22,
      roughness: 0.72,
      metalness: 0.08,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = -0.002;
    floorMesh.receiveShadow = !isSoftwareGl;
    scene.add(floorMesh);

    const grid = new THREE.GridHelper(6, 24, 0x2f3644, 0x1f2530);
    grid.position.y = 0.001;
    const gridMat = grid.material as THREE.Material;
    gridMat.transparent = true;
    gridMat.opacity = 0.45;
    scene.add(grid);

    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(2.35, 1.55);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    });
    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.position.y = 0.002;
    scene.add(contactShadow);

    // Model + animation mixer state
    let loadedRoot: THREE.Object3D | null = null;
    let mixer: THREE.AnimationMixer | null = null;
    const actions = new Map<string, THREE.AnimationAction>();
    const trackedMaterials: THREE.MeshStandardMaterial[] = [];

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    function applyLighting(mode: LightingPreset) {
      lightingRef.current = mode;
      if (mode === 'studio') {
        scene.background = new THREE.Color(0xe6e8ec);
        (scene.fog as THREE.FogExp2).color.setHex(0xe6e8ec);
        (scene.fog as THREE.FogExp2).density = 0.045;
        floorMat.color.setHex(0xd9dde3);
        floorMat.roughness = 0.82;
        hemiLight.color.setHex(0xffffff);
        hemiLight.groundColor.setHex(0x8e96a3);
        hemiLight.intensity = 1.05;
        keyLight.intensity = 2.05;
        fillLight.intensity = 0.9;
        rimLight.intensity = 0.95;
        shadowMat.opacity = 0.38;
        renderer.toneMappingExposure = 1.02;
        gridMat.opacity = 0.22;
      } else {
        scene.background = new THREE.Color(0x0e1116);
        (scene.fog as THREE.FogExp2).color.setHex(0x0e1116);
        (scene.fog as THREE.FogExp2).density = 0.065;
        floorMat.color.setHex(0x161a22);
        floorMat.roughness = 0.72;
        hemiLight.color.setHex(0xc8dcf5);
        hemiLight.groundColor.setHex(0x252830);
        hemiLight.intensity = 0.85;
        keyLight.intensity = 2.35;
        fillLight.intensity = 1.0;
        rimLight.intensity = 1.35;
        shadowMat.opacity = 0.65;
        renderer.toneMappingExposure = 1.08;
        gridMat.opacity = 0.45;
      }
      requestRender();
    }

    function applyWireframe(on: boolean) {
      wireframeRef.current = on;
      for (const m of trackedMaterials) {
        m.wireframe = on;
      }
      requestRender();
    }

    function applyClip(name: string, isPlaying: boolean) {
      activeClipRef.current = name;
      playingRef.current = isPlaying;
      if (!mixer) return;
      actions.forEach((act, key) => {
        if (key === name) {
          const meta = CLIP_METADATA.find((c) => c.name === key);
          act.loop = meta?.loop === false ? THREE.LoopOnce : THREE.LoopRepeat;
          act.clampWhenFinished = meta?.loop === false;
          if (!act.isRunning()) {
            act.reset().play();
          }
          act.paused = !isPlaying;
          act.setEffectiveWeight(1);
        } else {
          act.stop();
        }
      });
      requestRender();
    }

    function triggerCamera(id: CameraPresetId) {
      presetRef.current = id;
      if (id !== 'quad') {
        const p = CAMERA_PRESETS.find((c) => c.id === id) || CAMERA_PRESETS[0];
        _camTargetPos.set(...p.position);
        _camTargetLook.set(...p.target);
        transitionActiveRef.current = true;
      } else {
        transitionActiveRef.current = false;
      }
      requestRender();
    }

    // Frame pacing loop (handles software WebGL cleanly without starving main thread)
    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function drawFrame() {
      const w = container!.clientWidth;
      const h = container!.clientHeight;
      if (presetRef.current === 'quad') {
        renderer.setScissorTest(true);
        const hw = Math.floor(w / 2);
        const hh = Math.floor(h / 2);
        const viewports = [
          [0, hh, hw, h - hh],
          [hw, hh, w - hw, h - hh],
          [0, 0, hw, hh],
          [hw, 0, w - hw, hh],
        ];
        for (let i = 0; i < 4; i++) {
          const [vx, vy, vw, vh] = viewports[i];
          const qc = quadCams[i].cam;
          qc.aspect = vw / Math.max(1, vh);
          qc.updateProjectionMatrix();
          renderer.setViewport(vx, vy, vw, vh);
          renderer.setScissor(vx, vy, vw, vh);
          renderer.render(scene, qc);
        }
        renderer.setScissorTest(false);
        renderer.setViewport(0, 0, w, h);
      } else {
        renderer.setScissorTest(false);
        renderer.setViewport(0, 0, w, h);
        renderer.render(scene, camera);
      }
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        if (transitionActiveRef.current && presetRef.current !== 'quad') {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTargetPos.x, 7.5, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTargetPos.y, 7.5, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTargetPos.z, 7.5, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _camTargetLook.x, 7.5, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _camTargetLook.y, 7.5, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _camTargetLook.z, 7.5, dt);
          if (
            camera.position.distanceTo(_camTargetPos) < 0.008 &&
            controls.target.distanceTo(_camTargetLook) < 0.008
          ) {
            camera.position.copy(_camTargetPos);
            controls.target.copy(_camTargetLook);
            transitionActiveRef.current = false;
          }
        }

        const shouldContinue =
          transitionActiveRef.current || (mixer !== null && playingRef.current);

        if (mixer && playingRef.current) {
          mixer.update(dt);
        }
        controls.update();
        drawFrame();

        const done = () => {
          renderBusy = false;
          if (disposed) return;
          if (renderDirty || shouldContinue) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    controls.addEventListener('change', requestRender);

    // Load the real Baku-exported GLB asset
    const loader = new GLTFLoader();
    loader.load(
      modelUrl,
      (gltf) => {
        if (disposed) return;
        loadedRoot = gltf.scene;

        let meshCount = 0;
        let triCount = 0;
        let vertCount = 0;
        const matSet = new Set<string>();

        loadedRoot.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const m = obj as THREE.Mesh;
            meshCount++;
            m.castShadow = !isSoftwareGl;
            m.receiveShadow = !isSoftwareGl;
            const geo = m.geometry;
            if (geo.index) triCount += geo.index.count / 3;
            else if (geo.attributes.position) triCount += geo.attributes.position.count / 3;
            if (geo.attributes.position) vertCount += geo.attributes.position.count;

            const mats = Array.isArray(m.material) ? m.material : [m.material];
            for (const mat of mats) {
              if (mat instanceof THREE.MeshStandardMaterial) {
                matSet.add(mat.name || mat.uuid);
                mat.wireframe = wireframeRef.current;
                if (mat.map) mat.map.anisotropy = maxAniso;
                if (mat.normalMap) mat.normalMap.anisotropy = maxAniso;
                if (mat.roughnessMap) mat.roughnessMap.anisotropy = maxAniso;
                mat.envMapIntensity = 1.15;
                trackedMaterials.push(mat);
              }
            }
          }
        });

        // Ground flush at Y = 0
        const box = new THREE.Box3().setFromObject(loadedRoot);
        const size = box.getSize(new THREE.Vector3());
        loadedRoot.position.y -= box.min.y;
        scene.add(loadedRoot);

        // Frame every imported GLB automatically instead of assuming HELIOS dimensions.
        const center = box.getCenter(new THREE.Vector3());
        center.y -= box.min.y;
        controls.target.copy(center);
        const fitDistance = Math.max(size.x, size.y, size.z) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.25;
        camera.position.set(
          center.x + fitDistance * 0.72,
          center.y + fitDistance * 0.38,
          center.z + fitDistance
        );
        camera.near = Math.max(0.01, fitDistance / 100);
        camera.far = Math.max(40, fitDistance * 20);
        camera.updateProjectionMatrix();
        controls.update();

        // Bind embedded glTF animations
        if (gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(loadedRoot);
          for (const clip of gltf.animations) {
            const act = mixer.clipAction(clip);
            actions.set(clip.name, act);
          }
          applyClip(activeClipRef.current, playingRef.current);
        }

        if (!isSoftwareGl) {
          renderer.compile(scene, camera);
        }

        onLoadedRef.current({
          meshes: meshCount,
          triangles: Math.round(triCount),
          vertices: vertCount,
          materials: matSet.size,
          animations: gltf.animations.map((a) => a.name),
          spanX: Number(size.x.toFixed(2)),
          heightY: Number(size.y.toFixed(2)),
          lengthZ: Number(size.z.toFixed(2)),
        });

        applyLighting(lightingRef.current);
        requestRender();
      },
      undefined,
      (err) => {
        if (disposed) return;
        onErrorRef.current(err instanceof Error ? err.message : 'Error al cargar helios_m4.glb');
      }
    );

    const handleResize = () => {
      if (!container || disposed) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      onErrorRef.current('El contexto WebGL se interrumpió.');
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    sceneApiRef.current = {
      applyLighting,
      applyWireframe,
      applyClip,
      triggerCamera,
      requestRender,
    };

    applyLighting(lightingRef.current);
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      mixer?.stopAllAction();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          mats.forEach((mat) => mat.dispose());
        }
      });
      envTex.dispose();
      shadowTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneApiRef.current = null;
    };
  }, [modelUrl]);

  useEffect(() => {
    sceneApiRef.current?.triggerCamera(cameraPreset);
  }, [cameraPreset]);

  useEffect(() => {
    sceneApiRef.current?.applyLighting(lighting);
  }, [lighting]);

  useEffect(() => {
    sceneApiRef.current?.applyWireframe(wireframe);
  }, [wireframe]);

  useEffect(() => {
    sceneApiRef.current?.applyClip(activeClip, playing);
  }, [activeClip, playing]);

  return (
    <div ref={mountRef} className="relative h-full w-full select-none cursor-grab active:cursor-grabbing" />
  );
}

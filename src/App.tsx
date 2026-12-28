/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  Grid2x2,
  Image as ImageIcon,
  Pause,
  Play,
  Sun,
  Moon,
  Box,
  Upload,
} from 'lucide-react';
import { StudioViewport } from './components/StudioViewport';
import { CyclesGalleryModal } from './components/CyclesGalleryModal';
import {
  type AssetStats,
  CAMERA_PRESETS,
  type CameraPresetId,
  CLIP_METADATA,
  type LightingPreset,
} from './types/studio';

export default function App() {
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('hero');
  const [lighting, setLighting] = useState<LightingPreset>('hangar');
  const [wireframe, setWireframe] = useState(false);
  const [activeClip, setActiveClip] = useState<string>('Sensor_Sweep');
  const [playing, setPlaying] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [stats, setStats] = useState<AssetStats | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [modelUrl, setModelUrl] = useState('/assets/helios_m4.glb');
  const [modelName, setModelName] = useState('HELIOS-M4');

  const isLight = lighting === 'studio';

  useEffect(() => {
    return () => {
      if (modelUrl.startsWith('blob:')) URL.revokeObjectURL(modelUrl);
    };
  }, [modelUrl]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockOpen((prev) => !prev);
      } else if (e.code === 'Space') {
        e.preventDefault();
        setPlaying((prev) => !prev);
      } else if (e.key === 'Escape') {
        setGalleryOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const surfaceCls = isLight
    ? 'border-slate-900/10 bg-[#f4f5f7]/92 text-slate-900'
    : 'border-white/10 bg-[#12161f]/92 text-slate-100';

  const mutedTextCls = isLight ? 'text-slate-600' : 'text-slate-400';

  const activeBtnCls = isLight
    ? 'bg-slate-900 text-white'
    : 'bg-amber-500 text-slate-950';

  const idleBtnCls = isLight
    ? 'text-slate-700 hover:bg-slate-900/8'
    : 'text-slate-300 hover:bg-white/10';

  return (
    <main
      className={`relative h-screen w-screen overflow-hidden font-sans transition-colors duration-200 ${
        isLight ? 'bg-[#e6e8ec] text-slate-900' : 'bg-[#0e1116] text-slate-100'
      }`}
    >
      {/* Full-viewport interactive 3D studio scene */}
      <StudioViewport
        cameraPreset={cameraPreset}
        lighting={lighting}
        wireframe={wireframe}
        activeClip={activeClip}
        playing={playing}
        modelUrl={modelUrl}
        onLoaded={setStats}
        onError={setLoadError}
      />

      {/* 4-view grid hairline dividers & corner labels */}
      {cameraPreset === 'quad' && (
        <div className="pointer-events-none absolute inset-0 z-10 grid grid-cols-2 grid-rows-2">
          {['3/4', 'Frente', 'Lado', 'Arriba'].map((lbl) => (
            <div
              key={lbl}
              className={`relative border ${isLight ? 'border-slate-900/15' : 'border-white/12'}`}
            >
              <span
                className={`absolute left-3 top-14 font-mono text-[11px] font-medium ${mutedTextCls}`}
              >
                {lbl}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Minimal top-left title & unboxed real metrics */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-4 px-5 py-4">
        <div className="pointer-events-auto min-w-0">
          <h1 className="text-base font-semibold tracking-tight whitespace-nowrap">
            {modelName}
          </h1>
          <div
            className={`mt-0.5 flex flex-wrap items-center gap-x-2 text-xs tabular-nums ${mutedTextCls}`}
          >
            <span>Baku 0.7.5</span>
            <span aria-hidden="true">·</span>
            {stats ? (
              <>
                <span className="font-mono">{stats.triangles.toLocaleString('es-ES')} tris</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{stats.meshes} mallas</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">
                  {stats.spanX} × {stats.heightY} × {stats.lengthZ} m
                </span>
              </>
            ) : (
              <span>Cargando GLB…</span>
            )}
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          <label
            className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${surfaceCls} hover:opacity-90`}
            title="Importar un archivo GLB local"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Importar GLB</span>
            <input
              type="file"
              accept=".glb,model/gltf-binary"
              className="hidden"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (!file) return;
                const nextUrl = URL.createObjectURL(file);
                setModelUrl(nextUrl);
                setModelName(file.name.replace(/\\.glb$/i, ''));
                setStats(null);
                setLoadError(null);
                setPlaying(false);
                event.currentTarget.value = '';
              }}
            />
          </label>
          <button
            type="button"
            onClick={() => setGalleryOpen(true)}
            className={`inline-flex h-9 items-center gap-2 rounded-md border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${surfaceCls} hover:opacity-90`}
          >
            <ImageIcon className="h-3.5 w-3.5" />
            <span>Renders Cycles</span>
          </button>
          <a
            href="/assets/helios_m4.glb"
            download="helios_m4.glb"
            className={`inline-flex h-9 items-center gap-2 rounded-md px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              isLight
                ? 'bg-slate-900 text-white hover:bg-slate-800'
                : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
            }`}
          >
            <Download className="h-3.5 w-3.5" />
            <span>Descargar GLB</span>
          </a>
        </div>
      </header>

      {/* Error banner if GLB fails */}
      {loadError && (
        <div className="fixed left-1/2 top-20 z-30 -translate-x-1/2 rounded-md border border-red-500/40 bg-red-950/90 px-4 py-2 text-xs text-red-100">
          {loadError}
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock */}
      <div className="fixed bottom-4 left-1/2 z-20 flex w-full max-w-[min(980px,95vw)] -translate-x-1/2 flex-col items-center">
        <button
          type="button"
          onClick={() => setDockOpen((prev) => !prev)}
          className={`mb-1.5 inline-flex items-center gap-1.5 rounded-md border px-3 py-1 text-[11px] font-medium transition-colors ${surfaceCls}`}
          aria-expanded={dockOpen}
          title="Atajo: H"
        >
          {dockOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          <span>{dockOpen ? 'Ocultar controles (H)' : 'Mostrar controles (H)'}</span>
        </button>

        {dockOpen && (
          <div
            className={`flex w-full flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 shadow-xl ${surfaceCls}`}
          >
            {/* Camera view presets */}
            <div className="flex flex-wrap items-center gap-1">
              {CAMERA_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setCameraPreset(p.id)}
                  className={`inline-flex h-8 items-center gap-1 rounded px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    cameraPreset === p.id ? activeBtnCls : idleBtnCls
                  }`}
                >
                  {p.id === 'quad' && <Grid2x2 className="h-3.5 w-3.5" />}
                  <span>{p.label}</span>
                </button>
              ))}
            </div>

            <div className={`hidden h-5 w-px lg:block ${isLight ? 'bg-slate-900/15' : 'bg-white/15'}`} />

            {/* Animation clip & playback */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPlaying((prev) => !prev)}
                className={`inline-flex h-8 w-8 items-center justify-center rounded border transition-colors ${
                  isLight
                    ? 'border-slate-900/15 text-slate-900 hover:bg-slate-900/8'
                    : 'border-white/15 text-white hover:bg-white/10'
                }`}
                aria-label={playing ? 'Pausar animación' : 'Reproducir animación'}
                title="Atajo: Espacio"
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              <select
                value={activeClip}
                onChange={(e) => {
                  setActiveClip(e.target.value);
                  setPlaying(true);
                }}
                aria-label="Seleccionar animación"
                className={`h-8 rounded border px-2 font-mono text-[11px] outline-none ${
                  isLight
                    ? 'border-slate-900/15 bg-white text-slate-900'
                    : 'border-white/15 bg-[#0e1116] text-slate-100'
                }`}
              >
                {CLIP_METADATA.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.label} · {c.duration}s · {c.loop ? 'loop' : 'one-shot'}
                  </option>
                ))}
              </select>
            </div>

            <div className={`hidden h-5 w-px lg:block ${isLight ? 'bg-slate-900/15' : 'bg-white/15'}`} />

            {/* Lighting & Wireframe toggles */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setLighting((prev) => (prev === 'hangar' ? 'studio' : 'hangar'))}
                className={`inline-flex h-8 items-center gap-1.5 rounded px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${idleBtnCls}`}
              >
                {isLight ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
                <span>{isLight ? 'Hangar' : 'Estudio'}</span>
              </button>
              <button
                type="button"
                onClick={() => setWireframe((prev) => !prev)}
                className={`inline-flex h-8 items-center gap-1.5 rounded px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  wireframe ? activeBtnCls : idleBtnCls
                }`}
              >
                <Box className="h-3.5 w-3.5" />
                <span>Wireframe</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <CyclesGalleryModal open={galleryOpen} onClose={() => setGalleryOpen(false)} />
    </main>
  );
}

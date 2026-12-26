export type CameraPresetId =
  | 'hero'
  | 'front'
  | 'side'
  | 'top'
  | 'back'
  | 'bottom'
  | 'detail'
  | 'quad';

export type LightingPreset = 'hangar' | 'studio';

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export const CAMERA_PRESETS: CameraPreset[] = [
  { id: 'hero', label: '3/4', position: [1.85, 1.05, 1.85], target: [0, 0.34, 0] },
  { id: 'front', label: 'Frente', position: [0, 0.42, 2.35], target: [0, 0.34, 0] },
  { id: 'side', label: 'Lado', position: [2.45, 0.48, 0], target: [0, 0.34, 0] },
  { id: 'top', label: 'Arriba', position: [0.01, 2.85, 0.01], target: [0, 0.34, 0] },
  { id: 'back', label: 'Atrás', position: [0, 0.56, -2.35], target: [0, 0.34, 0] },
  { id: 'bottom', label: 'Inferior', position: [0.9, -1.55, 1.2], target: [0, 0.25, 0] },
  { id: 'detail', label: 'Detalle', position: [0.52, 0.46, 1.18], target: [0, 0.34, 0.36] },
  { id: 'quad', label: '4 vistas', position: [1.85, 1.05, 1.85], target: [0, 0.34, 0] },
];

export interface ClipMeta {
  name: string;
  label: string;
  duration: number;
  loop: boolean;
}

export const CLIP_METADATA: ClipMeta[] = [
  { name: 'Flight_Hover', label: 'Flight_Hover', duration: 2.0, loop: true },
  { name: 'Sensor_Sweep', label: 'Sensor_Sweep', duration: 4.0, loop: true },
  { name: 'Payload_Deploy', label: 'Payload_Deploy', duration: 2.5, loop: false },
];

export interface AssetStats {
  meshes: number;
  triangles: number;
  vertices: number;
  materials: number;
  animations: string[];
  spanX: number;
  heightY: number;
  lengthZ: number;
}

export const CYCLES_PREVIEWS = [
  {
    src: '/assets/preview_hero.png',
    title: 'Vista 3/4 de estudio',
    caption: 'Blender 5.3 · Cycles CPU · 36 muestras · 960×600',
  },
  {
    src: '/assets/preview_nose.png',
    title: 'Detalle de cavidad óptica y gimbal',
    caption: 'Collar hueco, anillo de latón, lente zafiro y telemetría',
  },
  {
    src: '/assets/preview_aft.png',
    title: 'Escapes traseros y disipador',
    caption: 'Aletas biseladas y toberas huecas con núcleo emisivo ámbar',
  },
];

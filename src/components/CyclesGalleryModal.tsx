import { X } from 'lucide-react';
import { CYCLES_PREVIEWS } from '../types/studio';

interface CyclesGalleryModalProps {
  open: boolean;
  onClose: () => void;
}

export function CyclesGalleryModal({ open, onClose }: CyclesGalleryModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Renders de estudio en Blender Cycles"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] overflow-y-auto rounded-lg border border-white/10 bg-[#141820] p-6 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-white">
              Renders de referencia en Cycles (CPU)
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Generados directamente por Baku 0.7.5 y Blender 5.3 sobre la malla maestra antes de exportar el GLB.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-md border border-white/10 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Cerrar galería"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {CYCLES_PREVIEWS.map((item) => (
            <figure
              key={item.src}
              className="overflow-hidden rounded-md border border-white/10 bg-[#0d1016]"
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#1a202c]">
                <img
                  src={item.src}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <figcaption className="p-3">
                <div className="text-sm font-medium text-slate-100">{item.title}</div>
                <div className="mt-1 font-mono text-[11px] text-slate-400">{item.caption}</div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </div>
  );
}

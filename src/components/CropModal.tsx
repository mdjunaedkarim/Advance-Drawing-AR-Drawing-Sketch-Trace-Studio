import React, { useEffect, useRef, useState } from 'react';
import { Check, RotateCcw, RotateCw, X } from 'lucide-react';
import { cropCanvas, rotate90 } from '../services/imageProcessor';

interface CropModalProps {
  open: boolean;
  sourceCanvas: HTMLCanvasElement;
  t: (key: string) => string;
  onCancel: () => void;
  onApply: (cropped: HTMLCanvasElement) => void;
}

type AspectPreset = 'FREE' | '1:1' | '3:4' | '4:3' | '9:16';
type DragHandle = 'NONE' | 'MOVE' | 'TL' | 'TR' | 'BL' | 'BR' | 'L' | 'T' | 'R' | 'B';

interface NormRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export const CropModal: React.FC<CropModalProps> = ({
  open,
  sourceCanvas,
  t,
  onCancel,
  onApply,
}) => {
  const [workingCanvas, setWorkingCanvas] = useState<HTMLCanvasElement>(sourceCanvas);
  const [dataUrl, setDataUrl] = useState('');
  const [aspect, setAspect] = useState<AspectPreset>('FREE');
  const [crop, setCrop] = useState<NormRect>({ left: 0.06, top: 0.06, right: 0.94, bottom: 0.94 });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    handle: DragHandle;
    startX: number;
    startY: number;
    startCrop: NormRect;
  }>({
    handle: 'NONE',
    startX: 0,
    startY: 0,
    startCrop: { left: 0.06, top: 0.06, right: 0.94, bottom: 0.94 },
  });

  useEffect(() => {
    if (!open) return;
    setWorkingCanvas(sourceCanvas);
    setDataUrl(sourceCanvas.toDataURL('image/png'));
    setCrop({ left: 0.06, top: 0.06, right: 0.94, bottom: 0.94 });
    setAspect('FREE');
  }, [open, sourceCanvas]);

  if (!open) return null;

  const targetRatioValue = (preset: AspectPreset): number | null => {
    switch (preset) {
      case '1:1':
        return 1;
      case '3:4':
        return 3 / 4;
      case '4:3':
        return 4 / 3;
      case '9:16':
        return 9 / 16;
      default:
        return null;
    }
  };

  const applyAspectPreset = (preset: AspectPreset) => {
    setAspect(preset);
    const ratio = targetRatioValue(preset);
    if (!ratio) return;
    const imgRatio = workingCanvas.width / Math.max(1, workingCanvas.height);
    // In normalized coords, width_norm / height_norm = ratio / imgRatio
    const normRatio = ratio / imgRatio;
    let w = 0.84;
    let h = w / normRatio;
    if (h > 0.86) {
      h = 0.86;
      w = h * normRatio;
    }
    const cx = 0.5;
    const cy = 0.5;
    setCrop({
      left: Math.max(0.02, cx - w / 2),
      right: Math.min(0.98, cx + w / 2),
      top: Math.max(0.02, cy - h / 2),
      bottom: Math.min(0.98, cy + h / 2),
    });
  };

  const handleRotate = () => {
    const next = rotate90(workingCanvas);
    setWorkingCanvas(next);
    setDataUrl(next.toDataURL('image/png'));
    setCrop({ left: 0.06, top: 0.06, right: 0.94, bottom: 0.94 });
    setAspect('FREE');
  };

  const handleReset = () => {
    setCrop({ left: 0.02, top: 0.02, right: 0.98, bottom: 0.98 });
    setAspect('FREE');
  };

  const beginDrag = (handle: DragHandle, e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragStateRef.current = {
      handle,
      startX: e.clientX,
      startY: e.clientY,
      startCrop: { ...crop },
    };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const ds = dragStateRef.current;
    if (ds.handle === 'NONE' || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dx = (e.clientX - ds.startX) / rect.width;
    const dy = (e.clientY - ds.startY) / rect.height;
    const s = ds.startCrop;
    const minSpan = 0.1;

    if (ds.handle === 'MOVE') {
      const w = s.right - s.left;
      const h = s.bottom - s.top;
      const nl = Math.max(0, Math.min(1 - w, s.left + dx));
      const nt = Math.max(0, Math.min(1 - h, s.top + dy));
      setCrop({ left: nl, top: nt, right: nl + w, bottom: nt + h });
      return;
    }

    let l = s.left;
    let r = s.right;
    let top = s.top;
    let b = s.bottom;

    if (ds.handle.includes('L')) l = Math.max(0, Math.min(r - minSpan, s.left + dx));
    if (ds.handle.includes('R')) r = Math.min(1, Math.max(l + minSpan, s.right + dx));
    if (ds.handle.includes('T')) top = Math.max(0, Math.min(b - minSpan, s.top + dy));
    if (ds.handle.includes('B')) b = Math.min(1, Math.max(top + minSpan, s.bottom + dy));

    const ratio = targetRatioValue(aspect);
    if (ratio && (ds.handle === 'TL' || ds.handle === 'TR' || ds.handle === 'BL' || ds.handle === 'BR')) {
      const imgRatio = workingCanvas.width / Math.max(1, workingCanvas.height);
      const normRatio = ratio / imgRatio;
      const curW = r - l;
      const desiredH = Math.max(minSpan, curW / normRatio);
      if (ds.handle.includes('T')) {
        top = Math.max(0, b - desiredH);
      } else {
        b = Math.min(1, top + desiredH);
      }
    }

    setCrop({ left: l, top, right: r, bottom: b });
  };

  const endDrag = () => {
    dragStateRef.current.handle = 'NONE';
  };

  const pxW = Math.max(1, Math.round((crop.right - crop.left) * workingCanvas.width));
  const pxH = Math.max(1, Math.round((crop.bottom - crop.top) * workingCanvas.height));

  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex flex-col">
      {/* Header */}
      <div className="shrink-0 px-4 py-3 flex items-center justify-between border-b border-white/10 text-white">
        <button
          type="button"
          onClick={onCancel}
          className="h-9 px-3 rounded-xl bg-white/10 text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <X className="w-4 h-4" />
          <span>{t('cancel')}</span>
        </button>

        <div className="text-center">
          <div className="font-display font-bold text-[15px]">{t('crop_title')}</div>
          <div className="text-[11px] text-white/70 tabular-nums">
            {pxW} × {pxH} px
          </div>
        </div>

        <button
          type="button"
          onClick={() => onApply(cropCanvas(workingCanvas, crop))}
          className="h-9 px-3.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white font-display font-bold text-[13px] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Check className="w-4 h-4" />
          <span>{t('crop_apply')}</span>
        </button>
      </div>

      {/* Stage */}
      <div
        className="flex-1 flex items-center justify-center p-5 overflow-hidden select-none"
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <div
          ref={containerRef}
          className="relative inline-block max-w-full max-h-full shadow-2xl"
          style={{
            aspectRatio: `${workingCanvas.width} / ${workingCanvas.height}`,
            maxHeight: '100%',
            maxWidth: '100%',
          }}
        >
          {dataUrl && (
            <img
              src={dataUrl}
              alt="Crop target"
              draggable={false}
              className="w-full h-full object-contain block pointer-events-none"
            />
          )}

          {/* Dimmed mask around selection */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: 'rgba(0,0,0,0.52)',
              clipPath: `polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% ${crop.top * 100}%, ${crop.left * 100}% ${crop.top * 100}%, ${crop.left * 100}% ${crop.bottom * 100}%, ${crop.right * 100}% ${crop.bottom * 100}%, ${crop.right * 100}% ${crop.top * 100}%, 0% ${crop.top * 100}%)`,
            }}
          />

          {/* Interactive Crop Box */}
          <div
            onPointerDown={(e) => beginDrag('MOVE', e)}
            style={{
              left: `${crop.left * 100}%`,
              top: `${crop.top * 100}%`,
              width: `${(crop.right - crop.left) * 100}%`,
              height: `${(crop.bottom - crop.top) * 100}%`,
            }}
            className="absolute border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.4)] cursor-move touch-none"
          >
            {/* Rule of thirds lines */}
            <div className="absolute inset-y-0 left-1/3 w-px bg-white/35 pointer-events-none" />
            <div className="absolute inset-y-0 left-2/3 w-px bg-white/35 pointer-events-none" />
            <div className="absolute inset-x-0 top-1/3 h-px bg-white/35 pointer-events-none" />
            <div className="absolute inset-x-0 top-2/3 h-px bg-white/35 pointer-events-none" />

            {/* Corner handles */}
            {(['TL', 'TR', 'BL', 'BR'] as const).map((h) => {
              const posClass =
                h === 'TL'
                  ? '-top-2.5 -left-2.5 cursor-nwse-resize'
                  : h === 'TR'
                    ? '-top-2.5 -right-2.5 cursor-nesw-resize'
                    : h === 'BL'
                      ? '-bottom-2.5 -left-2.5 cursor-nesw-resize'
                      : '-bottom-2.5 -right-2.5 cursor-nwse-resize';
              return (
                <div
                  key={h}
                  onPointerDown={(e) => beginDrag(h, e)}
                  className={`absolute ${posClass} w-6 h-6 flex items-center justify-center touch-none`}
                >
                  <span className="w-4 h-4 rounded-full bg-[#7C3AED] border-2 border-white shadow-md" />
                </div>
              );
            })}

            {/* Edge midpoint handles */}
            <div
              onPointerDown={(e) => beginDrag('T', e)}
              className="absolute -top-2 left-1/2 -translate-x-1/2 w-8 h-4 flex items-center justify-center cursor-ns-resize touch-none"
            >
              <span className="w-6 h-1.5 rounded-full bg-white shadow-xs" />
            </div>
            <div
              onPointerDown={(e) => beginDrag('B', e)}
              className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-8 h-4 flex items-center justify-center cursor-ns-resize touch-none"
            >
              <span className="w-6 h-1.5 rounded-full bg-white shadow-xs" />
            </div>
            <div
              onPointerDown={(e) => beginDrag('L', e)}
              className="absolute -left-2 top-1/2 -translate-y-1/2 w-4 h-8 flex items-center justify-center cursor-ew-resize touch-none"
            >
              <span className="w-1.5 h-6 rounded-full bg-white shadow-xs" />
            </div>
            <div
              onPointerDown={(e) => beginDrag('R', e)}
              className="absolute -right-2 top-1/2 -translate-y-1/2 w-4 h-8 flex items-center justify-center cursor-ew-resize touch-none"
            >
              <span className="w-1.5 h-6 rounded-full bg-white shadow-xs" />
            </div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="shrink-0 bg-[#0F1526] border-t border-white/10 px-4 py-3 space-y-2.5">
        <div className="max-w-lg mx-auto flex items-center justify-center gap-1.5 flex-wrap">
          {(['FREE', '1:1', '3:4', '4:3', '9:16'] as AspectPreset[]).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => applyAspectPreset(preset)}
              className={`h-8 px-3 rounded-lg text-[12px] font-display font-bold cursor-pointer ${
                aspect === preset
                  ? 'bg-[#7C3AED] text-white'
                  : 'bg-white/10 text-white/80 hover:bg-white/15'
              }`}
            >
              {preset === 'FREE' ? t('crop_free') : preset}
            </button>
          ))}
        </div>

        <div className="max-w-lg mx-auto flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={handleRotate}
            className="h-9 px-3.5 rounded-xl bg-white/10 text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>{t('rotate_90')}</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="h-9 px-3.5 rounded-xl bg-white/10 text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t('reset_crop')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

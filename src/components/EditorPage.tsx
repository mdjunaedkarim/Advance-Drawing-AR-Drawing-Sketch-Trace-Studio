import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookmarkCheck,
  Camera,
  Contrast,
  Crop,
  Eraser,
  FlipHorizontal,
  Loader2,
  Pipette,
  RotateCcw,
  RotateCw,
  Sun,
  Undo2,
  Wand2,
} from 'lucide-react';
import {
  cloneCanvas,
  extractInkAndArt,
  flipHorizontal,
  removeColorPerceptual,
  rotate90,
  sampleCanvasRgbAt,
  toCleanBwSketch,
} from '../services/imageProcessor';
import { CropModal } from './CropModal';

interface EditorPageProps {
  initialCanvas: HTMLCanvasElement;
  opacityPercent: number;
  t: (key: string) => string;
  onChangeOpacity: (pct: number) => void;
  onBack: () => void;
  onSaveToGallery: (canvas: HTMLCanvasElement) => Promise<void>;
  onOpenCameraAr: (currentCanvas: HTMLCanvasElement) => void;
  onOpenLightbox: (currentCanvas: HTMLCanvasElement) => void;
  onToast: (msg: string) => void;
}

export const EditorPage: React.FC<EditorPageProps> = ({
  initialCanvas,
  opacityPercent,
  t,
  onChangeOpacity,
  onBack,
  onSaveToGallery,
  onOpenCameraAr,
  onOpenLightbox,
  onToast,
}) => {
  const [originalCanvas] = useState<HTMLCanvasElement>(() => cloneCanvas(initialCanvas));
  const [currentCanvas, setCurrentCanvas] = useState<HTMLCanvasElement>(() => cloneCanvas(initialCanvas));
  const [history, setHistory] = useState<HTMLCanvasElement[]>([]);
  const [previewUrl, setPreviewUrl] = useState(() => initialCanvas.toDataURL('image/png'));

  const [bgRemoved, setBgRemoved] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [colorPickMode, setColorPickMode] = useState(false);
  const [pickedRgb, setPickedRgb] = useState<[number, number, number] | null>(null);
  const [pickedMarker, setPickedMarker] = useState<{ xPct: number; yPct: number } | null>(null);
  const [colorTolerance, setColorTolerance] = useState(38);
  const [showCrop, setShowCrop] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setPreviewUrl(currentCanvas.toDataURL('image/png'));
  }, [currentCanvas]);

  const commitEdit = (next: HTMLCanvasElement) => {
    setHistory((prev) => [...prev.slice(-11), currentCanvas]);
    setCurrentCanvas(next);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setCurrentCanvas(prev);
    setPickedRgb(null);
    setPickedMarker(null);
  };

  const handleReset = () => {
    setHistory((prev) => [...prev.slice(-11), currentCanvas]);
    setCurrentCanvas(cloneCanvas(originalCanvas));
    setBgRemoved(false);
    setColorPickMode(false);
    setPickedRgb(null);
    setPickedMarker(null);
  };

  const handleRemoveBg = () => {
    if (processing) return;
    setProcessing(true);
    window.setTimeout(() => {
      const next = extractInkAndArt(currentCanvas);
      commitEdit(next);
      setBgRemoved(true);
      setProcessing(false);
    }, 20);
  };

  const handleBwSketch = () => {
    if (processing) return;
    setProcessing(true);
    window.setTimeout(() => {
      const next = toCleanBwSketch(currentCanvas);
      commitEdit(next);
      setProcessing(false);
    }, 20);
  };

  const handleCanvasTap = (e: React.MouseEvent<HTMLImageElement>) => {
    if (!colorPickMode || !imgRef.current) return;
    const rect = imgRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const normX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const normY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const rgb = sampleCanvasRgbAt(currentCanvas, normX, normY);
    if (rgb) {
      setPickedRgb(rgb);
      setPickedMarker({ xPct: normX * 100, yPct: normY * 100 });
    }
  };

  const handleErasePickedColor = () => {
    if (!pickedRgb) return;
    const next = removeColorPerceptual(currentCanvas, pickedRgb, colorTolerance, false);
    commitEdit(next);
    setPickedRgb(null);
    setPickedMarker(null);
    setColorPickMode(false);
  };

  const swatchCss = pickedRgb ? `rgb(${pickedRgb[0]}, ${pickedRgb[1]}, ${pickedRgb[2]})` : 'transparent';

  return (
    <div className="h-full flex flex-col bg-[var(--studio-bg)]">
      {/* Header */}
      <header className="shrink-0 bg-[var(--studio-surface)] border-b border-[var(--studio-stroke)] px-3.5 py-2.5">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="w-10 h-10 rounded-xl bg-[var(--studio-surface-alt)] border border-[var(--studio-stroke)] flex items-center justify-center text-[var(--studio-text-main)] shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display font-bold text-[16px] text-[var(--studio-text-main)] truncate">
                {t('edit_image')}
              </h1>
              <p className="text-[11px] text-[var(--studio-text-sub)] truncate">
                {colorPickMode
                  ? t('editor_hint_color')
                  : bgRemoved
                    ? t('editor_hint_bg')
                    : t('editor_subtitle')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length === 0}
              title={t('undo')}
              className="h-9 px-2.5 rounded-xl bg-[var(--studio-surface-alt)] border border-[var(--studio-stroke)] disabled:opacity-40 text-[var(--studio-text-main)] inline-flex items-center gap-1 text-[12px] font-semibold cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('undo')}</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                await onSaveToGallery(currentCanvas);
                onToast(t('saved_toast'));
              }}
              className="h-9 px-3 rounded-xl bg-[#10B981] text-white font-display font-bold text-[12px] inline-flex items-center gap-1.5 shadow-xs whitespace-nowrap cursor-pointer"
            >
              <BookmarkCheck className="w-3.5 h-3.5" />
              <span>{t('save_btn')}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Canvas & Controls */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3">
        <div className="max-w-3xl mx-auto space-y-3 pb-6">
          {/* Preview Box */}
          <div className="relative h-64 sm:h-80 rounded-[24px] checkerboard-bg border border-[var(--studio-stroke)] flex items-center justify-center p-4 overflow-hidden shadow-inner">
            {processing && (
              <div className="absolute inset-0 z-20 bg-black/45 backdrop-blur-xs flex flex-col items-center justify-center gap-2 text-white">
                <Loader2 className="w-8 h-8 animate-spin" />
                <span className="font-display font-bold text-[13px]">{t('removing_bg')}</span>
              </div>
            )}

            <div className="relative inline-flex items-center justify-center max-w-full max-h-full">
              <img
                ref={imgRef}
                src={previewUrl}
                alt="Editor preview"
                onClick={handleCanvasTap}
                style={{ opacity: opacityPercent / 100 }}
                className={`max-h-56 sm:max-h-72 max-w-full object-contain select-none ${
                  colorPickMode ? 'cursor-crosshair' : ''
                }`}
              />
              {colorPickMode && pickedMarker && (
                <div
                  style={{ left: `${pickedMarker.xPct}%`, top: `${pickedMarker.yPct}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                >
                  <div
                    className="w-6 h-6 rounded-full border-2 border-white shadow-lg ring-2 ring-[#7C3AED]"
                    style={{ backgroundColor: swatchCss }}
                  />
                </div>
              )}
            </div>

            <div className="absolute bottom-2.5 right-3 px-2.5 py-1 rounded-full bg-black/65 text-white text-[10.5px] font-semibold tabular-nums">
              {currentCanvas.width} × {currentCanvas.height} px
            </div>
          </div>

          {/* Interactive Eyedropper Bar */}
          {colorPickMode && (
            <div className="rounded-2xl bg-[var(--studio-surface)] border border-[#7C3AED] p-3.5 space-y-2.5 shadow-sm animate-studio-pop">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="w-7 h-7 rounded-lg border border-[var(--studio-stroke-strong)] shrink-0"
                    style={{ backgroundColor: pickedRgb ? swatchCss : '#E2E8F0' }}
                  />
                  <span className="text-[12.5px] font-semibold text-[var(--studio-text-main)]">
                    {pickedRgb ? t('tolerance') : t('tap_color_hint')}
                  </span>
                </div>
                <span className="text-[12px] font-bold text-[#7C3AED] tabular-nums">
                  {colorTolerance}
                </span>
              </div>

              <input
                type="range"
                min={8}
                max={95}
                value={colorTolerance}
                onChange={(e) => setColorTolerance(Number(e.target.value))}
                className="w-full studio-slider bg-[var(--studio-surface-alt)]"
              />

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setColorPickMode(false);
                    setPickedRgb(null);
                    setPickedMarker(null);
                  }}
                  className="h-9 px-3 rounded-xl bg-[var(--studio-surface-alt)] text-[12px] font-semibold text-[var(--studio-text-main)] cursor-pointer"
                >
                  {t('cancel')}
                </button>
                <button
                  type="button"
                  disabled={!pickedRgb}
                  onClick={handleErasePickedColor}
                  className="flex-1 h-9 px-3 rounded-xl bg-gradient-to-r from-[#EC4899] to-[#DB2777] disabled:opacity-40 text-white font-display font-bold text-[12.5px] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  <span>{t('erase_color_now')}</span>
                </button>
              </div>
            </div>
          )}

          {/* Tool Buttons Grid */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            <button
              type="button"
              onClick={handleRemoveBg}
              className="p-2.5 rounded-2xl bg-[var(--studio-surface)] border border-[var(--studio-stroke)] hover:border-[#7C3AED] flex flex-col items-center gap-1 text-center cursor-pointer active:scale-95 transition-all"
            >
              <span className="w-8 h-8 rounded-xl bg-[#7C3AED]/15 text-[#7C3AED] flex items-center justify-center">
                <Wand2 className="w-4 h-4" />
              </span>
              <span className="text-[11px] font-display font-bold text-[var(--studio-text-main)] leading-tight">
                {t('remove_bg')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setColorPickMode((v) => !v)}
              className={`p-2.5 rounded-2xl border flex flex-col items-center gap-1 text-center cursor-pointer active:scale-95 transition-all ${
                colorPickMode
                  ? 'bg-[#EC4899]/10 border-[#EC4899]'
                  : 'bg-[var(--studio-surface)] border-[var(--studio-stroke)] hover:border-[#7C3AED]'
              }`}
            >
              <span className="w-8 h-8 rounded-xl bg-[#EC4899]/15 text-[#EC4899] flex items-center justify-center">
                <Pipette className="w-4 h-4" />
              </span>
              <span className="text-[11px] font-display font-bold text-[var(--studio-text-main)] leading-tight">
                {t('pick_color_erase')}
              </span>
            </button>

            <button
              type="button"
              onClick={handleBwSketch}
              className="p-2.5 rounded-2xl bg-[var(--studio-surface)] border border-[var(--studio-stroke)] hover:border-[#7C3AED] flex flex-col items-center gap-1 text-center cursor-pointer active:scale-95 transition-all"
            >
              <span className="w-8 h-8 rounded-xl bg-[#0EA5E9]/15 text-[#0EA5E9] flex items-center justify-center">
                <Contrast className="w-4 h-4" />
              </span>
              <span className="text-[11px] font-display font-bold text-[var(--studio-text-main)] leading-tight">
                {t('bw_sketch_mode')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowCrop(true)}
              className="p-2.5 rounded-2xl bg-[var(--studio-surface)] border border-[var(--studio-stroke)] hover:border-[#7C3AED] flex flex-col items-center gap-1 text-center cursor-pointer active:scale-95 transition-all"
            >
              <span className="w-8 h-8 rounded-xl bg-[#F59E0B]/15 text-[#F59E0B] flex items-center justify-center">
                <Crop className="w-4 h-4" />
              </span>
              <span className="text-[11px] font-display font-bold text-[var(--studio-text-main)] leading-tight">
                {t('crop')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => commitEdit(rotate90(currentCanvas))}
              className="p-2.5 rounded-2xl bg-[var(--studio-surface)] border border-[var(--studio-stroke)] hover:border-[#7C3AED] flex flex-col items-center gap-1 text-center cursor-pointer active:scale-95 transition-all"
            >
              <span className="w-8 h-8 rounded-xl bg-[#10B981]/15 text-[#10B981] flex items-center justify-center">
                <RotateCw className="w-4 h-4" />
              </span>
              <span className="text-[11px] font-display font-bold text-[var(--studio-text-main)] leading-tight">
                {t('rotate_90')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => commitEdit(flipHorizontal(currentCanvas))}
              className="p-2.5 rounded-2xl bg-[var(--studio-surface)] border border-[var(--studio-stroke)] hover:border-[#7C3AED] flex flex-col items-center gap-1 text-center cursor-pointer active:scale-95 transition-all"
            >
              <span className="w-8 h-8 rounded-xl bg-[#6366F1]/15 text-[#6366F1] flex items-center justify-center">
                <FlipHorizontal className="w-4 h-4" />
              </span>
              <span className="text-[11px] font-display font-bold text-[var(--studio-text-main)] leading-tight">
                {t('flip_h')}
              </span>
            </button>
          </div>

          {/* Opacity + Reset row */}
          <div className="rounded-2xl bg-[var(--studio-surface)] border border-[var(--studio-stroke)] p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[12.5px] font-display font-bold text-[var(--studio-text-main)]">
                {t('opacity')}: <span className="text-[#7C3AED] tabular-nums">{opacityPercent}%</span>
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="text-[11.5px] font-semibold text-[var(--studio-text-sub)] hover:text-[#7C3AED] inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t('reset_original')}</span>
              </button>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              value={opacityPercent}
              onChange={(e) => onChangeOpacity(Number(e.target.value))}
              className="w-full studio-slider bg-[var(--studio-surface-alt)]"
            />
          </div>

          {/* Launch Mode Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onOpenCameraAr(currentCanvas)}
              className="min-h-[60px] p-3.5 rounded-2xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white flex items-center gap-3 text-left shadow-[0_10px_24px_rgba(124,58,237,0.32)] cursor-pointer active:scale-[0.98] transition-transform"
            >
              <span className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <Camera className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <div className="font-display font-bold text-[14.5px] truncate">{t('camera_ar')}</div>
                <div className="text-[11.5px] text-white/80 truncate">{t('mode_camera_sub')}</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenLightbox(currentCanvas)}
              className="min-h-[60px] p-3.5 rounded-2xl bg-gradient-to-r from-[#F59E0B] to-[#D97706] text-white flex items-center gap-3 text-left shadow-[0_10px_24px_rgba(245,158,11,0.28)] cursor-pointer active:scale-[0.98] transition-transform"
            >
              <span className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <Sun className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <div className="font-display font-bold text-[14.5px] truncate">{t('screen_lightbox')}</div>
                <div className="text-[11.5px] text-white/85 truncate">{t('mode_lightbox_sub')}</div>
              </div>
            </button>
          </div>
        </div>
      </div>

      <CropModal
        open={showCrop}
        sourceCanvas={currentCanvas}
        t={t}
        onCancel={() => setShowCrop(false)}
        onApply={(cropped) => {
          commitEdit(cropped);
          setShowCrop(false);
        }}
      />
    </div>
  );
};

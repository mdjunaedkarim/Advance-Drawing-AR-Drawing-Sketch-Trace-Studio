import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  FlipHorizontal,
  Grid3X3,
  Lock,
  RotateCcw,
  Sun,
  Unlock,
} from 'lucide-react';
import type { GridMode } from '../types/app';
import { OverlayCanvas, type OverlayCanvasHandle } from './OverlayCanvas';

interface LightboxViewProps {
  imageSrc: string;
  initialOpacity: number;
  initialBrightness: number;
  t: (key: string) => string;
  onChangeOpacity: (pct: number) => void;
  onChangeBrightness: (pct: number) => void;
  onBack: () => void;
  onCompleteSession: () => Promise<void>;
}

const GRID_SEQUENCE: GridMode[] = ['OFF', 'GRID_3X3', 'GRID_4X4', 'CROSSHAIR'];

export const LightboxView: React.FC<LightboxViewProps> = ({
  imageSrc,
  initialOpacity,
  initialBrightness,
  t,
  onChangeOpacity,
  onChangeBrightness,
  onBack,
  onCompleteSession,
}) => {
  const overlayRef = useRef<OverlayCanvasHandle | null>(null);
  const [locked, setLocked] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [controlsHidden, setControlsHidden] = useState(false);
  const [gridMode, setGridMode] = useState<GridMode>('OFF');
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const surfaceBg = (() => {
    if (initialBrightness >= 100) return '#FFFFFF';
    const ratio = (Math.max(10, initialBrightness) - 10) / 90;
    const shade = Math.round(115 + ratio * 140);
    return `rgb(${shade}, ${shade}, ${shade})`;
  })();

  const contrastBoost = initialBrightness > 100 ? initialBrightness : 100;
  const cycleGrid = () => {
    setGridMode((cur) => GRID_SEQUENCE[(GRID_SEQUENCE.indexOf(cur) + 1) % GRID_SEQUENCE.length]);
  };
  const fmtTime = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

  return (
    <div
      className="relative h-full w-full overflow-hidden select-none transition-colors duration-100"
      style={{ backgroundColor: surfaceBg }}
    >
      {/* Interactive Lightbox Overlay */}
      <div className="absolute inset-0 z-10">
        <OverlayCanvas
          ref={overlayRef}
          imageSrc={imageSrc}
          opacityPercent={initialOpacity}
          contrastPercent={contrastBoost}
          flipped={flipped}
          locked={locked}
          gridMode={gridMode}
          darkBackdrop={false}
        />
      </div>

      {/* Full-Screen Touch Blocker when Screen Locked */}
      {locked && <div className="fixed inset-0 z-40 touch-none bg-transparent" />}

      {/* Floating Unlock Button above Touch Blocker */}
      {locked && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50">
          <button
            type="button"
            onClick={() => setLocked(false)}
            className="h-11 px-5 rounded-full bg-[#10B981] text-white font-display font-bold text-[13.5px] inline-flex items-center gap-2 shadow-[0_10px_28px_rgba(16,185,129,0.45)] cursor-pointer active:scale-95 transition-transform"
          >
            <Unlock className="w-4 h-4" />
            <span>{t('screen_unlock')}</span>
          </button>
        </div>
      )}

      {/* Top HUD */}
      {!controlsHidden && !locked && (
        <div className="absolute top-3 inset-x-3 z-30 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="w-10 h-10 rounded-xl bg-white/90 text-[#0B1120] border border-slate-200 shadow-sm flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="px-3 py-1.5 rounded-full bg-white/90 text-[#0B1120] border border-slate-200 shadow-sm flex items-center gap-2 min-w-0">
              <Sun className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
              <span className="text-[12px] font-display font-bold truncate">
                {t('screen_lightbox')}
              </span>
              <span className="text-[11.5px] font-bold text-[#7C3AED] tabular-nums shrink-0">
                {fmtTime}
              </span>
              {initialBrightness > 100 && (
                <span className="px-1.5 py-0.5 rounded bg-[#F59E0B] text-white text-[9.5px] font-bold uppercase whitespace-nowrap">
                  2× BOOST
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              title={t('flip_h')}
              className={`w-10 h-10 rounded-xl border shadow-sm flex items-center justify-center cursor-pointer ${
                flipped
                  ? 'bg-[#7C3AED] border-[#7C3AED] text-white'
                  : 'bg-white/90 border-slate-200 text-[#0B1120]'
              }`}
            >
              <FlipHorizontal className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={cycleGrid}
              title="Grid"
              className={`w-10 h-10 rounded-xl border shadow-sm flex items-center justify-center cursor-pointer ${
                gridMode !== 'OFF'
                  ? 'bg-[#7C3AED] border-[#7C3AED] text-white'
                  : 'bg-white/90 border-slate-200 text-[#0B1120]'
              }`}
            >
              <Grid3X3 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setControlsHidden(true)}
              title={t('hide_controls')}
              className="w-10 h-10 rounded-xl bg-white/90 text-[#0B1120] border border-slate-200 shadow-sm flex items-center justify-center cursor-pointer"
            >
              <EyeOff className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {controlsHidden && !locked && (
        <button
          type="button"
          onClick={() => setControlsHidden(false)}
          className="absolute top-3 right-3 z-30 h-10 px-3 rounded-full bg-white/90 text-[#0B1120] border border-slate-200 shadow-md text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Eye className="w-4 h-4" />
          <span>{t('show_controls')}</span>
        </button>
      )}

      {/* Bottom Controls Card */}
      {!controlsHidden && !locked && (
        <div className="absolute bottom-3 inset-x-3 z-30 max-w-xl mx-auto rounded-[24px] bg-white/95 backdrop-blur-md border border-slate-200 p-3.5 text-[#0B1120] space-y-2.5 shadow-2xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[12px] font-semibold">
                <span>{t('opacity')}</span>
                <span className="text-[#7C3AED] tabular-nums">{initialOpacity}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={initialOpacity}
                onChange={(e) => onChangeOpacity(Number(e.target.value))}
                className="w-full studio-slider bg-slate-200"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[12px] font-semibold">
                <span>{t('brightness')}</span>
                <span className="text-[#D97706] tabular-nums">{initialBrightness}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={200}
                value={initialBrightness}
                onChange={(e) => onChangeBrightness(Number(e.target.value))}
                className="w-full studio-slider bg-slate-200"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => overlayRef.current?.resetTransform()}
              className="h-10 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0B1120] text-[12px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('reset_pos')}</span>
            </button>

            <button
              type="button"
              onClick={() => setLocked(true)}
              className="flex-1 h-10 px-3 rounded-xl bg-[#0B1120] text-white font-display font-bold text-[12.5px] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{t('screen_lock')}</span>
            </button>

            <button
              type="button"
              onClick={onCompleteSession}
              className="h-10 px-4 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white font-display font-bold text-[12.5px] inline-flex items-center gap-1.5 shadow-md whitespace-nowrap cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{t('next_save')}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

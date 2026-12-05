import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  Flashlight,
  FlipHorizontal,
  Grid3X3,
  Lock,
  RotateCcw,
  Unlock,
} from 'lucide-react';
import type { GridMode } from '../types/app';
import { OverlayCanvas, type OverlayCanvasHandle } from './OverlayCanvas';

interface CameraArViewProps {
  imageSrc: string;
  initialOpacity: number;
  t: (key: string) => string;
  onChangeOpacity: (pct: number) => void;
  onBackToEditor: () => void;
  onCompleteSession: () => Promise<void>;
}

const GRID_SEQUENCE: GridMode[] = ['OFF', 'GRID_3X3', 'GRID_4X4', 'CROSSHAIR'];

export const CameraArView: React.FC<CameraArViewProps> = ({
  imageSrc,
  initialOpacity,
  t,
  onChangeOpacity,
  onBackToEditor,
  onCompleteSession,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const overlayRef = useRef<OverlayCanvasHandle | null>(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraFallback, setCameraFallback] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [locked, setLocked] = useState(false);
  const [controlsHidden, setControlsHidden] = useState(false);
  const [gridMode, setGridMode] = useState<GridMode>('OFF');
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let active = true;
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraFallback(true);
      return;
    }

    navigator.mediaDevices
      .getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      .then((stream) => {
        if (!active) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setCameraReady(true);
      })
      .catch(() => {
        if (active) setCameraFallback(true);
      });

    return () => {
      active = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
      }
    };
  }, []);

  const toggleTorch = async () => {
    const next = !torchOn;
    setTorchOn(next);
    const track = streamRef.current?.getVideoTracks()[0];
    if (track && 'applyConstraints' in track) {
      try {
        await track.applyConstraints({ advanced: [{ torch: next }] } as any);
      } catch {
        // Torch not supported on this device/browser
      }
    }
  };

  const cycleGrid = () => {
    setGridMode((cur) => GRID_SEQUENCE[(GRID_SEQUENCE.indexOf(cur) + 1) % GRID_SEQUENCE.length]);
  };

  const gridLabel = () => {
    switch (gridMode) {
      case 'OFF':
        return t('studio_grid_off');
      case 'GRID_3X3':
        return t('studio_grid_3x3');
      case 'GRID_4X4':
        return t('studio_grid_4x4');
      case 'CROSSHAIR':
        return t('studio_grid_cross');
    }
  };

  const fmtTime = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0B1020] select-none">
      {/* Live Camera Feed or Fallback Paper Backdrop */}
      {!cameraFallback ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#F1F5F9] via-[#E2E8F0] to-[#CBD5E1] flex flex-col items-center justify-end pb-44 px-6 pointer-events-none">
          <div className="max-w-md px-3.5 py-2 rounded-xl bg-black/65 text-white/90 text-[11.5px] text-center backdrop-blur-xs">
            {t('camera_fallback_hint')}
          </div>
        </div>
      )}

      {/* Interactive Sketch Overlay */}
      <div className="absolute inset-0 z-10">
        <OverlayCanvas
          ref={overlayRef}
          imageSrc={imageSrc}
          opacityPercent={initialOpacity}
          flipped={flipped}
          locked={locked}
          gridMode={gridMode}
          darkBackdrop={!cameraFallback}
        />
      </div>

      {/* Top HUD */}
      {!controlsHidden && (
        <div className="absolute top-3 inset-x-3 z-30 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={onBackToEditor}
              aria-label="Back"
              className="w-10 h-10 rounded-xl bg-black/65 text-white backdrop-blur-md border border-white/15 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <div className="px-3 py-1.5 rounded-full bg-black/65 text-white backdrop-blur-md border border-white/15 flex items-center gap-2 min-w-0">
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  locked ? 'bg-[#10B981]' : cameraReady ? 'bg-[#0EA5E9]' : 'bg-[#F59E0B]'
                }`}
              />
              <span className="text-[11.5px] font-medium truncate">
                {locked ? t('hint_locked') : t('hint_unlocked')}
              </span>
              <span className="text-[11.5px] font-display font-bold text-[#A78BFA] tabular-nums shrink-0">
                {fmtTime}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              title={t('flip_h')}
              className={`w-10 h-10 rounded-xl backdrop-blur-md border flex items-center justify-center cursor-pointer ${
                flipped
                  ? 'bg-[#7C3AED] border-[#7C3AED] text-white'
                  : 'bg-black/65 border-white/15 text-white'
              }`}
            >
              <FlipHorizontal className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleTorch}
              title={t('torch')}
              className={`w-10 h-10 rounded-xl backdrop-blur-md border flex items-center justify-center cursor-pointer ${
                torchOn
                  ? 'bg-[#F59E0B] border-[#F59E0B] text-white'
                  : 'bg-black/65 border-white/15 text-white'
              }`}
            >
              <Flashlight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={cycleGrid}
              title={gridLabel()}
              className={`h-10 px-2.5 rounded-xl backdrop-blur-md border inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer ${
                gridMode !== 'OFF'
                  ? 'bg-[#7C3AED] border-[#7C3AED] text-white'
                  : 'bg-black/65 border-white/15 text-white'
              }`}
            >
              <Grid3X3 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline whitespace-nowrap">{gridLabel()}</span>
            </button>

            <button
              type="button"
              onClick={() => setControlsHidden(true)}
              title={t('hide_controls')}
              className="w-10 h-10 rounded-xl bg-black/65 text-white backdrop-blur-md border border-white/15 flex items-center justify-center cursor-pointer"
            >
              <EyeOff className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Restore HUD button when hidden */}
      {controlsHidden && (
        <button
          type="button"
          onClick={() => setControlsHidden(false)}
          className="absolute top-3 right-3 z-30 h-10 px-3 rounded-full bg-black/70 text-white backdrop-blur-md border border-white/20 text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Eye className="w-4 h-4" />
          <span>{t('show_controls')}</span>
        </button>
      )}

      {/* Bottom Controls Dock */}
      {!controlsHidden && (
        <div className="absolute bottom-3 inset-x-3 z-30 max-w-xl mx-auto rounded-[24px] bg-black/75 backdrop-blur-md border border-white/15 p-3.5 text-white space-y-3 shadow-2xl">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[12px] font-semibold">
              <span>{t('opacity')}</span>
              <span className="text-[#A78BFA] tabular-nums">{initialOpacity}%</span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              value={initialOpacity}
              onChange={(e) => onChangeOpacity(Number(e.target.value))}
              className="w-full studio-slider bg-white/20"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => overlayRef.current?.resetTransform()}
              className="h-10 px-3 rounded-xl bg-white/15 hover:bg-white/20 text-[12px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('reset_pos')}</span>
            </button>

            <button
              type="button"
              onClick={() => setLocked((l) => !l)}
              className={`flex-1 h-10 px-3 rounded-xl font-display font-bold text-[12.5px] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                locked
                  ? 'bg-[#10B981] text-white'
                  : 'bg-white/15 hover:bg-white/20 text-white'
              }`}
            >
              {locked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              <span>{locked ? t('unlock_sketch') : t('lock_sketch')}</span>
            </button>

            <button
              type="button"
              onClick={onCompleteSession}
              className="h-10 px-4 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] font-display font-bold text-[12.5px] inline-flex items-center gap-1.5 shadow-md whitespace-nowrap cursor-pointer"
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

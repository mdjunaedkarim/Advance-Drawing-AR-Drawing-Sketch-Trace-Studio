import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { GridMode } from '../types/app';

export interface OverlayCanvasHandle {
  resetTransform: () => void;
}

interface OverlayCanvasProps {
  imageSrc: string;
  opacityPercent: number;
  contrastPercent?: number;
  flipped: boolean;
  locked: boolean;
  gridMode: GridMode;
  darkBackdrop?: boolean;
}

export const OverlayCanvas = React.forwardRef<OverlayCanvasHandle, OverlayCanvasProps>(
  (
    {
      imageSrc,
      opacityPercent,
      contrastPercent = 100,
      flipped,
      locked,
      gridMode,
      darkBackdrop = true,
    },
    ref
  ) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [tx, setTx] = useState(0);
    const [ty, setTy] = useState(0);
    const [scale, setScale] = useState(1);
    const [rotation, setRotation] = useState(0);

    const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
    const lastMidRef = useRef<{ x: number; y: number } | null>(null);
    const lastPinchRef = useRef<{ dist: number; angle: number } | null>(null);

    useImperativeHandle(ref, () => ({
      resetTransform: () => {
        setTx(0);
        setTy(0);
        setScale(1);
        setRotation(0);
      },
    }));

    useEffect(() => {
      setTx(0);
      setTy(0);
      setScale(1);
      setRotation(0);
    }, [imageSrc]);

    const onWheel = (e: React.WheelEvent) => {
      if (locked) return;
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.07 : 0.93;
      setScale((s) => Math.max(0.2, Math.min(5, s * factor)));
    };

    const getMidAndPinch = (pts: { x: number; y: number }[]) => {
      if (pts.length === 1) return { mid: pts[0], dist: 0, angle: 0 };
      const [a, b] = pts;
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      return { mid, dist, angle };
    };

    const onPointerDown = (e: React.PointerEvent) => {
      if (locked) return;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const pts = Array.from(pointersRef.current.values());
      const info = getMidAndPinch(pts);
      lastMidRef.current = info.mid;
      lastPinchRef.current = pts.length >= 2 ? { dist: info.dist, angle: info.angle } : null;
    };

    const onPointerMove = (e: React.PointerEvent) => {
      if (locked || !pointersRef.current.has(e.pointerId)) return;
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const pts = Array.from(pointersRef.current.values());
      const info = getMidAndPinch(pts);

      if (lastMidRef.current) {
        const dx = info.mid.x - lastMidRef.current.x;
        const dy = info.mid.y - lastMidRef.current.y;
        setTx((v) => v + dx);
        setTy((v) => v + dy);
      }
      lastMidRef.current = info.mid;

      if (pts.length >= 2 && lastPinchRef.current && lastPinchRef.current.dist > 5) {
        const ratio = info.dist / lastPinchRef.current.dist;
        const dAngle = info.angle - lastPinchRef.current.angle;
        setScale((s) => Math.max(0.2, Math.min(5, s * ratio)));
        setRotation((r) => r + dAngle);
        lastPinchRef.current = { dist: info.dist, angle: info.angle };
      }
    };

    const onPointerUp = (e: React.PointerEvent) => {
      pointersRef.current.delete(e.pointerId);
      const pts = Array.from(pointersRef.current.values());
      if (pts.length === 0) {
        lastMidRef.current = null;
        lastPinchRef.current = null;
      } else {
        const info = getMidAndPinch(pts);
        lastMidRef.current = info.mid;
        lastPinchRef.current = pts.length >= 2 ? { dist: info.dist, angle: info.angle } : null;
      }
    };

    const gridColor = darkBackdrop ? 'rgba(255,255,255,0.34)' : 'rgba(11,17,32,0.22)';
    const reticleColor = darkBackdrop ? 'rgba(124,58,237,0.85)' : 'rgba(91,70,246,0.75)';

    return (
      <div
        ref={containerRef}
        onWheel={onWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className={`relative w-full h-full overflow-hidden flex items-center justify-center touch-none select-none ${
          locked ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'
        }`}
      >
        {/* Grid Guides */}
        {gridMode === 'GRID_3X3' && (
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute inset-y-0 left-1/3 w-px" style={{ backgroundColor: gridColor }} />
            <div className="absolute inset-y-0 left-2/3 w-px" style={{ backgroundColor: gridColor }} />
            <div className="absolute inset-x-0 top-1/3 h-px" style={{ backgroundColor: gridColor }} />
            <div className="absolute inset-x-0 top-2/3 h-px" style={{ backgroundColor: gridColor }} />
          </div>
        )}

        {gridMode === 'GRID_4X4' && (
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute inset-y-0 left-1/4 w-px" style={{ backgroundColor: gridColor }} />
            <div className="absolute inset-y-0 left-2/4 w-px" style={{ backgroundColor: gridColor }} />
            <div className="absolute inset-y-0 left-3/4 w-px" style={{ backgroundColor: gridColor }} />
            <div className="absolute inset-x-0 top-1/4 h-px" style={{ backgroundColor: gridColor }} />
            <div className="absolute inset-x-0 top-2/4 h-px" style={{ backgroundColor: gridColor }} />
            <div className="absolute inset-x-0 top-3/4 h-px" style={{ backgroundColor: gridColor }} />
          </div>
        )}

        {gridMode === 'CROSSHAIR' && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="absolute inset-y-0 left-1/2 w-px" style={{ backgroundColor: gridColor }} />
            <div className="absolute inset-x-0 top-1/2 h-px" style={{ backgroundColor: gridColor }} />
            <div
              className="w-14 h-14 rounded-full border border-dashed"
              style={{ borderColor: reticleColor }}
            />
          </div>
        )}

        {/* Corner framing reticles when unlocked */}
        {!locked && (
          <div className="absolute inset-6 pointer-events-none opacity-60">
            <div className="absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 rounded-tl" style={{ borderColor: reticleColor }} />
            <div className="absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 rounded-tr" style={{ borderColor: reticleColor }} />
            <div className="absolute bottom-0 left-0 w-5 h-5 border-b-2 border-l-2 rounded-bl" style={{ borderColor: reticleColor }} />
            <div className="absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 rounded-br" style={{ borderColor: reticleColor }} />
          </div>
        )}

        {/* Transformable Sketch Image */}
        <img
          src={imageSrc}
          alt="Tracing sketch overlay"
          draggable={false}
          style={{
            transform: `translate3d(${tx}px, ${ty}px, 0) rotate(${rotation}deg) scale(${
              flipped ? -scale : scale
            }, ${scale})`,
            opacity: Math.max(0.08, Math.min(1, opacityPercent / 100)),
            filter: contrastPercent > 100 ? `contrast(${contrastPercent}%)` : undefined,
          }}
          className="max-w-[78%] max-h-[72%] object-contain pointer-events-none transition-opacity duration-75"
        />
      </div>
    );
  }
);

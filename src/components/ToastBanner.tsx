import React from 'react';
import { CheckCircle2, Info } from 'lucide-react';

interface ToastBannerProps {
  message: string | null;
}

export const ToastBanner: React.FC<ToastBannerProps> = ({ message }) => {
  if (!message) return null;
  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[100] px-4 py-2.5 rounded-2xl bg-[#0B1120]/95 text-white border border-white/15 shadow-2xl flex items-center gap-2 max-w-[90vw] animate-studio-pop pointer-events-none">
      <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
      <span className="text-[13px] font-medium leading-snug">{message}</span>
    </div>
  );
};

interface CaptureCameraModalProps {
  open: boolean;
  t: (key: string) => string;
  onClose: () => void;
  onCaptureCanvas: (canvas: HTMLCanvasElement) => void;
  onPickFallbackFile: () => void;
}

export const CaptureCameraModal: React.FC<CaptureCameraModalProps> = ({
  open,
  t,
  onClose,
  onCaptureCanvas,
  onPickFallbackFile,
}) => {
  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const [streamErr, setStreamErr] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    let active = true;
    let stream: MediaStream | null = null;
    setStreamErr(false);

    if (!navigator.mediaDevices?.getUserMedia) {
      setStreamErr(true);
      return;
    }

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      .then((s) => {
        if (!active) {
          s.getTracks().forEach((tr) => tr.stop());
          return;
        }
        stream = s;
        if (videoRef.current) {
          videoRef.current.srcObject = s;
        }
      })
      .catch(() => {
        if (active) setStreamErr(true);
      });

    return () => {
      active = false;
      if (stream) stream.getTracks().forEach((tr) => tr.stop());
    };
  }, [open]);

  if (!open) return null;

  const snap = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth || !v.videoHeight) return;
    const maxDim = 1080;
    const scale = Math.min(1, maxDim / Math.max(v.videoWidth, v.videoHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(v.videoWidth * scale));
    c.height = Math.max(1, Math.round(v.videoHeight * scale));
    c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height);
    onCaptureCanvas(c);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-[26px] bg-[var(--studio-surface)] border border-[var(--studio-stroke)] overflow-hidden shadow-2xl animate-studio-pop">
        <div className="px-4 py-3 border-b border-[var(--studio-stroke)] flex items-center justify-between">
          <span className="font-display font-bold text-[16px] text-[var(--studio-text-main)]">
            {t('take_photo')}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-xl bg-[var(--studio-surface-alt)] text-[12.5px] font-semibold text-[var(--studio-text-sub)] cursor-pointer"
          >
            {t('cancel')}
          </button>
        </div>

        <div className="relative aspect-[4/3] bg-black flex items-center justify-center">
          {!streamErr ? (
            <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
          ) : (
            <div className="p-6 text-center text-white/80 space-y-3">
              <Info className="w-8 h-8 mx-auto text-[#F59E0B]" />
              <p className="text-[13px] leading-relaxed">{t('camera_error')}</p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPickFallbackFile();
                }}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white font-semibold text-[13px] cursor-pointer"
              >
                {t('upload_gallery')}
              </button>
            </div>
          )}
        </div>

        {!streamErr && (
          <div className="p-4 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={snap}
              className="flex-1 min-h-[48px] rounded-2xl bg-gradient-to-r from-[#0EA5E9] to-[#2563EB] text-white font-display font-bold text-[15px] shadow-md cursor-pointer active:scale-95 transition-transform"
            >
              {t('take_photo')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

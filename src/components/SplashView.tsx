import React, { useEffect, useState } from 'react';

interface SplashViewProps {
  t: (key: string) => string;
  onFinish: () => void;
}

export const SplashView: React.FC<SplashViewProps> = ({ t, onFinish }) => {
  const [progress, setProgress] = useState(1);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        const next = Math.min(100, prev + 7);
        if (next >= 100) {
          window.clearInterval(timer);
          window.setTimeout(onFinish, 140);
        }
        return next;
      });
    }, 45);
    return () => window.clearInterval(timer);
  }, [onFinish]);

  return (
    <div className="relative h-full w-full flex flex-col justify-between items-center overflow-hidden bg-gradient-to-br from-[#F2EFFE] via-[#F7ECFC] to-[#FCE7F3] dark:from-[#07090F] dark:via-[#11102A] dark:to-[#1A153E] px-6 py-10 select-none">
      <div />

      {/* Center Hero Logo */}
      <div className="flex flex-col items-center animate-studio-pop">
        <div className="relative w-56 h-56 flex items-center justify-center mb-2">
          {/* Outer Aura */}
          <div className="absolute inset-2 rounded-full bg-gradient-to-tr from-[#7C3AED]/20 via-[#EC4899]/15 to-[#0EA5E9]/20 blur-xl animate-studio-aura" />
          <div className="absolute inset-6 rounded-full border border-[#7C3AED]/20 animate-studio-aura" />
          {/* Floating Logo Card */}
          <div className="relative w-36 h-36 rounded-[32px] bg-white p-1.5 shadow-[0_18px_40px_rgba(124,58,237,0.32)] border-2 border-white/70 animate-studio-float overflow-hidden">
            <img
              src="/app_logo.png"
              alt={t('app')}
              className="w-full h-full object-cover rounded-[26px]"
            />
          </div>
        </div>

        <h1 className="font-display font-bold text-[26px] leading-tight text-center text-[var(--studio-text-main)] mt-1">
          {t('app')}
        </h1>
        <p className="text-[13.5px] text-[var(--studio-text-sub)] text-center mt-1.5 max-w-xs">
          {t('splash_sub')}
        </p>
      </div>

      {/* Bottom Progress */}
      <div className="w-full max-w-xs flex flex-col items-center pb-4">
        <div className="text-[12.5px] font-display font-bold text-[#7C3AED] tabular-nums mb-2">
          {t('loading')}... {progress}%
        </div>
        <div className="w-full h-2 rounded-full bg-[var(--studio-stroke)] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] via-[#5B46F6] to-[#EC4899] transition-all duration-75"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-[11.5px] text-[var(--studio-text-sub)] mt-2.5 text-center">
          {t('ad_notice')}
        </p>
      </div>
    </div>
  );
};

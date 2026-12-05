import React from 'react';
import { Award, Home, Sparkles } from 'lucide-react';

interface CongratsPageProps {
  t: (key: string) => string;
  onGoHome: () => void;
}

export const CongratsPage: React.FC<CongratsPageProps> = ({ t, onGoHome }) => {
  return (
    <div className="h-full w-full flex items-center justify-center p-6 bg-[var(--studio-bg)]">
      <div className="w-full max-w-md rounded-[28px] bg-[var(--studio-surface)] border border-[var(--studio-stroke)] p-7 text-center shadow-xl animate-studio-pop space-y-5">
        <div className="relative w-32 h-32 mx-auto flex items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#7C3AED]/25 via-[#EC4899]/20 to-[#10B981]/25 blur-xl animate-studio-aura" />
          <div className="relative w-24 h-24 rounded-[28px] bg-gradient-to-br from-[#7C3AED] via-[#5B46F6] to-[#EC4899] flex items-center justify-center text-white shadow-[0_14px_30px_rgba(124,58,237,0.38)]">
            <Award className="w-12 h-12" />
            <Sparkles className="w-5 h-5 absolute -top-2 -right-2 text-[#F59E0B]" />
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="font-display font-bold text-[26px] text-[var(--studio-text-main)] leading-tight">
            {t('congrats')}
          </h1>
          <p className="text-[14.5px] text-[var(--studio-text-sub)] leading-relaxed">
            {t('good_luck')}
          </p>
        </div>

        <button
          type="button"
          onClick={onGoHome}
          className="w-full min-h-[54px] rounded-[18px] bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white font-display font-bold text-[15px] inline-flex items-center justify-center gap-2 shadow-[0_10px_24px_rgba(124,58,237,0.38)] cursor-pointer active:scale-[0.98] transition-transform"
        >
          <Home className="w-5 h-5" />
          <span>{t('go_home')}</span>
        </button>
      </div>
    </div>
  );
};

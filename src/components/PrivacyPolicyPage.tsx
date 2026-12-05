import React from 'react';
import { ArrowLeft, ExternalLink, ShieldCheck } from 'lucide-react';
import { PRIVACY_URL, getPrivacySections } from '../data/privacyContent';

interface PrivacyPolicyPageProps {
  lang: string;
  t: (key: string) => string;
  onBack: () => void;
}

export const PrivacyPolicyPage: React.FC<PrivacyPolicyPageProps> = ({ lang, t, onBack }) => {
  const sections = getPrivacySections(lang);

  return (
    <div className="h-full flex flex-col bg-[var(--studio-bg)]">
      <header className="shrink-0 bg-[var(--studio-surface)] border-b border-[var(--studio-stroke)] px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="w-10 h-10 rounded-xl bg-[var(--studio-surface-alt)] border border-[var(--studio-stroke)] flex items-center justify-center text-[var(--studio-text-main)] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display font-bold text-[17px] text-[var(--studio-text-main)] truncate">
              {t('privacy_policy')}
            </h1>
            <p className="text-[11.5px] text-[var(--studio-text-sub)] truncate">{t('app')}</p>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="max-w-3xl mx-auto space-y-3 pb-8">
          <div className="rounded-[22px] bg-gradient-to-r from-[#10B981] to-[#059669] p-5 text-white shadow-md">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-[10.5px] font-display font-bold uppercase tracking-wider mb-2">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{t('privacy_badge')}</span>
            </div>
            <h2 className="font-display font-bold text-[19px]">{t('privacy_policy')}</h2>
            <p className="text-[12.5px] text-white/90 mt-1">{t('app')}</p>
          </div>

          {sections.map((sec) => (
            <article
              key={sec.title}
              className="rounded-2xl bg-[var(--studio-surface)] border border-[var(--studio-stroke)] p-4 space-y-1.5"
            >
              <h3 className="font-display font-bold text-[14.5px] text-[var(--studio-text-main)]">
                {sec.title}
              </h3>
              <p className="text-[13px] leading-relaxed text-[var(--studio-text-sub)] whitespace-pre-line">
                {sec.body}
              </p>
            </article>
          ))}

          <a
            href={PRIVACY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[48px] rounded-2xl bg-[var(--studio-surface)] border border-[var(--studio-stroke)] text-[#7C3AED] font-display font-bold text-[13.5px] inline-flex items-center justify-center gap-2 hover:border-[#7C3AED] transition-colors"
          >
            <span>{t('privacy_view_online')}</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>
    </div>
  );
};

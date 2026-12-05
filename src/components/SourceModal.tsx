import React from 'react';
import { Camera, Images, Sun, Upload, X } from 'lucide-react';

interface SourceModalProps {
  open: boolean;
  t: (key: string) => string;
  onClose: () => void;
  onTakePhoto: () => void;
  onUploadImage: () => void;
  onOpenGallery: () => void;
  onTraceLightbox: () => void;
}

export const SourceModal: React.FC<SourceModalProps> = ({
  open,
  t,
  onClose,
  onTakePhoto,
  onUploadImage,
  onOpenGallery,
  onTraceLightbox,
}) => {
  if (!open) return null;

  const actions = [
    {
      label: t('take_photo'),
      Icon: Camera,
      grad: 'from-[#0EA5E9] to-[#2563EB]',
      onClick: () => {
        onClose();
        onTakePhoto();
      },
    },
    {
      label: t('upload_gallery'),
      Icon: Upload,
      grad: 'from-[#7C3AED] to-[#5B46F6]',
      onClick: () => {
        onClose();
        onUploadImage();
      },
    },
    {
      label: t('my_activity'),
      Icon: Images,
      grad: 'from-[#EC4899] to-[#DB2777]',
      onClick: () => {
        onClose();
        onOpenGallery();
      },
    },
    {
      label: t('trace_lightbox'),
      Icon: Sun,
      grad: 'from-[#F59E0B] to-[#D97706]',
      onClick: () => {
        onClose();
        onTraceLightbox();
      },
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-[28px] bg-[var(--studio-surface)] border border-[var(--studio-stroke)] p-5 shadow-2xl animate-studio-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#4F46E5] flex items-center justify-center text-white shadow-md">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display font-bold text-[17px] text-[var(--studio-text-main)] leading-tight">
                {t('choose_source')}
              </h3>
              <p className="text-[11.5px] text-[var(--studio-text-sub)]">{t('hero_create_sub')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('cancel')}
            className="w-9 h-9 rounded-full bg-[var(--studio-surface-alt)] border border-[var(--studio-stroke)] flex items-center justify-center text-[var(--studio-text-sub)] hover:text-[var(--studio-text-main)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          {actions.map(({ label, Icon, grad, onClick }) => (
            <button
              key={label}
              type="button"
              onClick={onClick}
              className={`w-full min-h-[52px] px-4 py-3 rounded-2xl bg-gradient-to-r ${grad} text-white font-display font-semibold text-[14.5px] flex items-center gap-3 shadow-md cursor-pointer active:scale-[0.98] transition-transform`}
            >
              <span className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" />
              </span>
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-3 w-full min-h-[44px] rounded-xl bg-[var(--studio-surface-alt)] border border-[var(--studio-stroke)] text-[var(--studio-text-main)] font-semibold text-[13.5px] cursor-pointer"
        >
          {t('cancel')}
        </button>
      </div>
    </div>
  );
};

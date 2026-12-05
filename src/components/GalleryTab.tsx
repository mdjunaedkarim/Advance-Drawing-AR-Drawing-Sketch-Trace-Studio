import React, { useRef, useState } from 'react';
import {
  CheckSquare,
  Download,
  FileArchive,
  FolderOpen,
  Link2,
  Pencil,
  PenTool,
  Share2,
  Square,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { exportGalleryItemsAsZip, importFilesIntoGallery, triggerDownload } from '../services/storage';
import type { GalleryItem } from '../types/app';

interface GalleryTabProps {
  items: GalleryItem[];
  t: (key: string) => string;
  onRefresh: () => Promise<void>;
  onDrawItem: (dataUrl: string) => void;
  onImportUrl: (url: string) => Promise<void>;
  onRenameItem: (id: string, name: string) => Promise<void>;
  onDeleteItems: (ids: string[]) => Promise<void>;
  onToast: (msg: string) => void;
}

export const GalleryTab: React.FC<GalleryTabProps> = ({
  items,
  t,
  onRefresh,
  onDrawItem,
  onImportUrl,
  onRenameItem,
  onDeleteItems,
  onToast,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showImportModal, setShowImportModal] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [importingUrl, setImportingUrl] = useState(false);
  const [renameTarget, setRenameTarget] = useState<GalleryItem | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deleteTargets, setDeleteTargets] = useState<GalleryItem[] | null>(null);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === items.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(items.map((i) => i.id)));
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    try {
      const added = await importFilesIntoGallery(files, items.length);
      await onRefresh();
      onToast(
        added.length > 0
          ? t('imported_n').replace('{n}', String(added.length))
          : t('image_failed')
      );
    } catch {
      onToast(t('image_failed'));
    } finally {
      e.target.value = '';
    }
  };

  const handleExportZip = async () => {
    const targets = selectedIds.size > 0 ? items.filter((i) => selectedIds.has(i.id)) : items;
    if (targets.length === 0) return;
    await exportGalleryItemsAsZip(targets);
    onToast(`${t('export_zip')} (${targets.length})`);
  };

  const handleShareOrDownload = async (item: GalleryItem) => {
    try {
      if (navigator.share) {
        const res = await fetch(item.dataUrl);
        const blob = await res.blob();
        const file = new File([blob], `${item.displayName || 'sketch'}.png`, { type: 'image/png' });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({ title: item.displayName, files: [file] });
          return;
        }
      }
    } catch {
      // Fallback to direct download below
    }
    triggerDownload(item.dataUrl, `${item.displayName || 'sketch'}.png`);
  };

  const submitUrlImport = async (e: React.FormEvent) => {
    e.preventDefault();
    const u = urlInput.trim();
    if (!u) return;
    setImportingUrl(true);
    try {
      await onImportUrl(u);
      setUrlInput('');
      setShowImportModal(false);
    } finally {
      setImportingUrl(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-3.5 py-4 space-y-4 pb-8">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,.zip"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--studio-surface)] border border-[var(--studio-stroke)] rounded-2xl p-3 shadow-xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowImportModal(true)}
            className="h-10 px-3.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white font-display font-semibold text-[12.5px] inline-flex items-center gap-1.5 shadow-sm whitespace-nowrap cursor-pointer active:scale-95 transition-transform"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{t('import_photos')}</span>
          </button>

          {items.length > 0 && (
            <button
              type="button"
              onClick={handleExportZip}
              className="h-10 px-3.5 rounded-xl bg-[#0EA5E9] text-white font-display font-semibold text-[12.5px] inline-flex items-center gap-1.5 shadow-sm whitespace-nowrap cursor-pointer active:scale-95 transition-transform"
            >
              <FileArchive className="w-3.5 h-3.5" />
              <span>
                {selectedIds.size > 0
                  ? `${t('export_zip')} (${selectedIds.size})`
                  : t('export_zip')}
              </span>
            </button>
          )}
        </div>

        {items.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSelectAll}
              className="h-10 px-3 rounded-xl bg-[var(--studio-surface-alt)] border border-[var(--studio-stroke)] text-[12px] font-semibold text-[var(--studio-text-main)] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              {selectedIds.size === items.length ? (
                <CheckSquare className="w-3.5 h-3.5 text-[#7C3AED]" />
              ) : (
                <Square className="w-3.5 h-3.5" />
              )}
              <span>{t('selected_n').replace('{n}', String(selectedIds.size))}</span>
            </button>

            {selectedIds.size > 0 && (
              <button
                type="button"
                onClick={() => setDeleteTargets(items.filter((i) => selectedIds.has(i.id)))}
                aria-label={t('delete_btn')}
                className="h-10 px-3 rounded-xl bg-[#EF4444]/15 text-[#EF4444] font-semibold text-[12px] inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{selectedIds.size}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Empty State or Grid */}
      {items.length === 0 ? (
        <div className="rounded-[24px] bg-[var(--studio-surface)] border border-[var(--studio-stroke)] p-8 text-center space-y-3 shadow-xs">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[var(--studio-accent-soft)] flex items-center justify-center text-[#7C3AED]">
            <FolderOpen className="w-8 h-8" />
          </div>
          <h3 className="font-display font-bold text-[17px] text-[var(--studio-text-main)]">
            {t('no_drawings')}
          </h3>
          <p className="text-[13px] text-[var(--studio-text-sub)] max-w-xs mx-auto">
            {t('gallery_empty_sub')}
          </p>
          <button
            type="button"
            onClick={() => setShowImportModal(true)}
            className="mt-1 h-11 px-5 rounded-2xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white font-display font-bold text-[13.5px] inline-flex items-center gap-2 shadow-md cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>{t('import_photos')}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {items.map((item) => {
            const isSel = selectedIds.has(item.id);
            return (
              <div
                key={item.id}
                className={`rounded-[20px] bg-[var(--studio-surface)] border overflow-hidden shadow-xs transition-all ${
                  isSel ? 'border-[#7C3AED] ring-2 ring-[#7C3AED]/30' : 'border-[var(--studio-stroke)]'
                }`}
              >
                <div className="relative h-36 checkerboard-bg flex items-center justify-center p-2">
                  <img
                    src={item.dataUrl}
                    alt={item.displayName}
                    className="max-h-full max-w-full object-contain cursor-pointer"
                    onClick={() => onDrawItem(item.dataUrl)}
                  />
                  <button
                    type="button"
                    onClick={() => toggleSelect(item.id)}
                    aria-label="Select artwork"
                    className={`absolute top-2 left-2 w-7 h-7 rounded-lg flex items-center justify-center border shadow-xs cursor-pointer ${
                      isSel
                        ? 'bg-[#7C3AED] border-[#7C3AED] text-white'
                        : 'bg-white/90 border-slate-300 text-slate-600'
                    }`}
                  >
                    {isSel ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                  </button>
                </div>

                <div className="p-2.5 space-y-2">
                  <div className="font-display font-semibold text-[13px] text-[var(--studio-text-main)] truncate">
                    {item.displayName}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onDrawItem(item.dataUrl)}
                      className="flex-1 h-9 px-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white text-[11.5px] font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer"
                    >
                      <PenTool className="w-3 h-3" />
                      <span>{t('draw_btn')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRenameTarget(item);
                        setRenameValue(item.displayName);
                      }}
                      aria-label={t('rename_title')}
                      className="w-9 h-9 rounded-xl bg-[var(--studio-surface-alt)] text-[var(--studio-text-main)] flex items-center justify-center cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShareOrDownload(item)}
                      aria-label={t('share_btn')}
                      className="w-9 h-9 rounded-xl bg-[var(--studio-surface-alt)] text-[var(--studio-text-main)] flex items-center justify-center cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTargets([item])}
                      aria-label={t('delete_btn')}
                      className="w-9 h-9 rounded-xl bg-[#EF4444]/12 text-[#EF4444] flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Import Modal */}
      {showImportModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-5"
          onClick={() => setShowImportModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-[26px] bg-[var(--studio-surface)] border border-[var(--studio-stroke)] p-5 shadow-2xl space-y-4 animate-studio-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-[17px] text-[var(--studio-text-main)]">
                {t('import_title')}
              </h3>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="w-8 h-8 rounded-full bg-[var(--studio-surface-alt)] flex items-center justify-center text-[var(--studio-text-sub)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowImportModal(false);
                fileInputRef.current?.click();
              }}
              className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white flex items-center gap-3 text-left shadow-md cursor-pointer"
            >
              <span className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <Download className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <div className="font-display font-bold text-[14px]">{t('import_file_zip')}</div>
                <div className="text-[11.5px] text-white/80 truncate">{t('import_file_sub')}</div>
              </div>
            </button>

            <form onSubmit={submitUrlImport} className="space-y-2.5 pt-1 border-t border-[var(--studio-stroke)]">
              <label className="block text-[12px] font-semibold text-[var(--studio-text-main)] flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-[#0EA5E9]" />
                <span>{t('import_url_btn')}</span>
              </label>
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder={t('paste_url_hint')}
                className="w-full px-3 py-2.5 rounded-xl bg-[var(--studio-surface-alt)] border border-[var(--studio-stroke)] text-[13px] text-[var(--studio-text-main)] outline-none focus:border-[#7C3AED]"
              />
              <button
                type="submit"
                disabled={importingUrl || !urlInput.trim()}
                className="w-full min-h-[44px] rounded-xl bg-[#0EA5E9] disabled:opacity-50 text-white font-display font-bold text-[13.5px] cursor-pointer"
              >
                {importingUrl ? t('saving_image') : t('import_btn')}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Rename Modal */}
      {renameTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-5"
          onClick={() => setRenameTarget(null)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await onRenameItem(renameTarget.id, renameValue);
              setRenameTarget(null);
            }}
            className="w-full max-w-sm rounded-[24px] bg-[var(--studio-surface)] border border-[var(--studio-stroke)] p-5 shadow-2xl space-y-3 animate-studio-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display font-bold text-[16px] text-[var(--studio-text-main)]">
              {t('rename_title')}
            </h3>
            <input
              type="text"
              autoFocus
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[var(--studio-surface-alt)] border border-[var(--studio-stroke)] text-[14px] text-[var(--studio-text-main)] outline-none focus:border-[#7C3AED]"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="flex-1 min-h-[44px] rounded-xl bg-[var(--studio-surface-alt)] text-[var(--studio-text-main)] font-semibold text-[13.5px] cursor-pointer"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[44px] rounded-xl bg-[#7C3AED] text-white font-display font-bold text-[13.5px] cursor-pointer"
              >
                {t('save_btn')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTargets && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-5"
          onClick={() => setDeleteTargets(null)}
        >
          <div
            className="w-full max-w-sm rounded-[24px] bg-[var(--studio-surface)] border border-[var(--studio-stroke)] p-5 shadow-2xl space-y-4 text-center animate-studio-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#EF4444]/15 text-[#EF4444] flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-display font-bold text-[17px] text-[var(--studio-text-main)]">
                {t('delete_confirm')}
              </h3>
              {deleteTargets.length === 1 && (
                <p className="text-[12.5px] text-[var(--studio-text-sub)] mt-1 truncate">
                  {deleteTargets[0].displayName}
                </p>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDeleteTargets(null)}
                className="flex-1 min-h-[44px] rounded-xl bg-[var(--studio-surface-alt)] text-[var(--studio-text-main)] font-semibold text-[13.5px] cursor-pointer"
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const ids = deleteTargets.map((d) => d.id);
                  await onDeleteItems(ids);
                  setSelectedIds((prev) => {
                    const next = new Set(prev);
                    ids.forEach((id) => next.delete(id));
                    return next;
                  });
                  setDeleteTargets(null);
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-[#EF4444] text-white font-display font-bold text-[13.5px] cursor-pointer"
              >
                {t('delete_btn')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

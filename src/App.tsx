import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ANIME_SERIES } from './data/animeCatalog';
import { isRtlLang, translate } from './data/locales';
import { srcToCanvas } from './services/imageProcessor';
import {
  deleteGalleryItems,
  getAllGalleryItems,
  loadStudioPrefs,
  renameGalleryItem,
  saveCanvasToGallery,
  saveStudioPrefs,
} from './services/storage';
import type {
  AdFreePass,
  AnimeSeries,
  Flow,
  GalleryItem,
  StorePack,
  Tab,
  TopicItem,
} from './types/app';
import { AnimeCharsPage } from './components/AnimeCharsPage';
import { BingBrowserPage } from './components/BingBrowserPage';
import { CameraArView } from './components/CameraArView';
import { CharacterGalleryPage } from './components/CharacterGalleryPage';
import { CongratsPage } from './components/CongratsPage';
import { EditorPage } from './components/EditorPage';
import { GalleryTab } from './components/GalleryTab';
import { HomeTab } from './components/HomeTab';
import { LanguagePage } from './components/LanguagePage';
import { LightboxView } from './components/LightboxView';
import { PrivacyPolicyPage } from './components/PrivacyPolicyPage';
import { TermsPage } from './components/TermsPage';
import { SettingsTab } from './components/SettingsTab';
import { SourceModal } from './components/SourceModal';
import { SplashView } from './components/SplashView';
import { StoreTab } from './components/StoreTab';
import { CaptureCameraModal, ToastBanner } from './components/ToastBanner';
import { BottomDock, TopBar } from './components/TopBar';

export default function App() {
  const initialPrefs = useRef(loadStudioPrefs());

  const [flow, setFlow] = useState<Flow>('SPLASH');
  const [currentTab, setCurrentTab] = useState<Tab>('HOME');
  const [lang, setLang] = useState(initialPrefs.current.lang);
  const [darkMode, setDarkMode] = useState(initialPrefs.current.darkMode);
  const [coins, setCoins] = useState(initialPrefs.current.coins);
  const [permanentAdsRemoved, setPermanentAdsRemoved] = useState(
    initialPrefs.current.permanentAdsRemoved
  );
  const [adFreeUntilMs, setAdFreeUntilMs] = useState(initialPrefs.current.adFreeUntilMs);

  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  const [selectedSeries, setSelectedSeries] = useState<AnimeSeries>(ANIME_SERIES[0]);
  const [selectedCharacter, setSelectedCharacter] = useState({ name: '', series: '' });
  const [charReturnFlow, setCharReturnFlow] = useState<Flow>('MAIN');
  const [browserQuery, setBrowserQuery] = useState('Anime black and white sketch drawing');
  const [browserReturnFlow, setBrowserReturnFlow] = useState<Flow>('MAIN');

  const [editorCanvas, setEditorCanvas] = useState<HTMLCanvasElement | null>(null);
  const [overlayDataUrl, setOverlayDataUrl] = useState<string>('');
  const [opacityPercent, setOpacityPercent] = useState(80);
  const [brightnessPercent, setBrightnessPercent] = useState(80);
  const [lightboxReturnFlow, setLightboxReturnFlow] = useState<Flow>('EDITOR');

  const [showSourceModal, setShowSourceModal] = useState(false);
  const [showCaptureCamera, setShowCaptureCamera] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const openLightboxAfterPickRef = useRef(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const t = useCallback((key: string) => translate(lang, key), [lang]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2600);
  }, []);

  const adsRemoved = permanentAdsRemoved || adFreeUntilMs > Date.now();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    saveStudioPrefs({ darkMode });
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.dir = isRtlLang(lang) ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    saveStudioPrefs({ lang });
  }, [lang]);

  useEffect(() => {
    saveStudioPrefs({ coins, permanentAdsRemoved, adFreeUntilMs });
  }, [coins, permanentAdsRemoved, adFreeUntilMs]);

  const refreshGallery = useCallback(async () => {
    const items = await getAllGalleryItems();
    setGalleryItems(items);
  }, []);

  useEffect(() => {
    refreshGallery();
  }, [refreshGallery]);

  const openCanvasInEditor = (canvas: HTMLCanvasElement) => {
    setEditorCanvas(canvas);
    setOverlayDataUrl(canvas.toDataURL('image/png'));
    setFlow('EDITOR');
  };

  const openUrlInEditor = async (url: string) => {
    try {
      showToast(t('saving_image'));
      const canvas = await srcToCanvas(url, 1080);
      openCanvasInEditor(canvas);
    } catch {
      showToast(t('image_failed'));
    }
  };

  const handlePhotoFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) {
      openLightboxAfterPickRef.current = false;
      return;
    }
    const objUrl = URL.createObjectURL(file);
    try {
      const canvas = await srcToCanvas(objUrl, 1080);
      if (openLightboxAfterPickRef.current) {
        openLightboxAfterPickRef.current = false;
        setEditorCanvas(canvas);
        setOverlayDataUrl(canvas.toDataURL('image/png'));
        setLightboxReturnFlow('MAIN');
        setFlow('LIGHTBOX');
      } else {
        openCanvasInEditor(canvas);
      }
    } catch {
      openLightboxAfterPickRef.current = false;
      showToast(t('image_failed'));
    } finally {
      URL.revokeObjectURL(objUrl);
    }
  };

  const handleSelectTopic = (topic: TopicItem) => {
    if (topic.cat === 'ANIME') {
      const foundSeries =
        ANIME_SERIES.find((s) => topic.query.toLowerCase().includes(s.id.replace('_', ' '))) ||
        ANIME_SERIES[0];
      setSelectedCharacter({ name: topic.title, series: foundSeries.title });
      setCharReturnFlow('MAIN');
      setFlow('CHAR_GALLERY');
    } else {
      setBrowserQuery(topic.query);
      setBrowserReturnFlow('MAIN');
      setFlow('BROWSER');
    }
  };

  const handleWatchRewardAd = () => {
    setCoins((c) => c + 5);
    showToast(t('earned_5'));
  };

  const handleRedeemPass = (pass: AdFreePass) => {
    if (coins < pass.coinCost) {
      showToast(t('not_enough_coins'));
      return;
    }
    const base = Math.max(Date.now(), adFreeUntilMs);
    const nextUntil = base + pass.durationMs;
    setCoins((c) => c - pass.coinCost);
    setAdFreeUntilMs(nextUntil);
    showToast(t('pass_activated').replace('{d}', t(pass.labelKey)));
  };

  const handleSelectPack = (pack: StorePack) => {
    if (pack.isRemoveAds) {
      setPermanentAdsRemoved(true);
      showToast(`${t('ads_removed_forever')} (${t('purchase_demo_notice')})`);
    } else {
      setCoins((c) => c + pack.coins);
      showToast(`${t('coins_added').replace('{c}', String(pack.coins))} (${t('purchase_demo_notice')})`);
    }
  };

  const handleShareApp = async () => {
    const shareText = t('share_text');
    try {
      if (navigator.share) {
        await navigator.share({ title: t('app'), text: shareText, url: window.location.href });
        return;
      }
      await navigator.clipboard.writeText(`${shareText} ${window.location.href}`);
      showToast(t('link_copied'));
    } catch {
      showToast(t('link_copied'));
    }
  };

  const handleSaveOverlayAndFinish = async () => {
    if (editorCanvas) {
      await saveCanvasToGallery(editorCanvas, 'Sketch', galleryItems.length);
      await refreshGallery();
    }
    setFlow('CONGRATS');
  };

  return (
    <div className="h-full w-full bg-[var(--studio-bg)] text-[var(--studio-text-main)] overflow-hidden">
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoFileSelected}
        className="hidden"
      />

      {flow === 'SPLASH' && <SplashView t={t} onFinish={() => setFlow('MAIN')} />}

      {flow === 'MAIN' && (
        <div className="h-full flex flex-col">
          <TopBar
            currentTab={currentTab}
            coins={coins}
            adsRemoved={adsRemoved}
            permanentAdsRemoved={permanentAdsRemoved}
            t={t}
            onOpenStore={() => setCurrentTab('STORE')}
          />

          <main className="flex-1 overflow-y-auto">
            {currentTab === 'HOME' && (
              <HomeTab
                t={t}
                onOpenSourcePopup={() => setShowSourceModal(true)}
                onOpenSeries={(series) => {
                  setSelectedSeries(series);
                  setFlow('ANIME_CHARS');
                }}
                onSelectTopic={handleSelectTopic}
                onSelectCharacter={(character, series) => {
                  setSelectedCharacter({ name: character, series });
                  setCharReturnFlow('MAIN');
                  setFlow('CHAR_GALLERY');
                }}
                onOpenBingSearch={(q) => {
                  setBrowserQuery(q);
                  setBrowserReturnFlow('MAIN');
                  setFlow('BROWSER');
                }}
              />
            )}

            {currentTab === 'GALLERY' && (
              <GalleryTab
                items={galleryItems}
                t={t}
                onRefresh={refreshGallery}
                onDrawItem={openUrlInEditor}
                onImportUrl={async (url) => {
                  try {
                    const canvas = await srcToCanvas(url, 1080);
                    await saveCanvasToGallery(canvas, 'Imported', galleryItems.length);
                    await refreshGallery();
                    showToast(t('saved_toast'));
                  } catch {
                    showToast(t('image_failed'));
                  }
                }}
                onRenameItem={async (id, name) => {
                  await renameGalleryItem(id, name);
                  await refreshGallery();
                }}
                onDeleteItems={async (ids) => {
                  await deleteGalleryItems(ids);
                  await refreshGallery();
                }}
                onToast={showToast}
              />
            )}

            {currentTab === 'STORE' && (
              <StoreTab
                coins={coins}
                adsRemoved={adsRemoved}
                permanentAdsRemoved={permanentAdsRemoved}
                adFreeUntilMs={adFreeUntilMs}
                t={t}
                onWatchRewardAd={handleWatchRewardAd}
                onRedeemPass={handleRedeemPass}
                onSelectPack={handleSelectPack}
              />
            )}

            {currentTab === 'SETTINGS' && (
              <SettingsTab
                lang={lang}
                darkMode={darkMode}
                t={t}
                onToggleDarkMode={setDarkMode}
                onOpenLanguagePage={() => setFlow('LANG')}
                onOpenPrivacyPage={() => setFlow('PRIVACY')}
                onOpenTermsPage={() => setFlow('TERMS')}
                onShareApp={handleShareApp}
              />
            )}
          </main>

          <BottomDock
            currentTab={currentTab}
            adsRemoved={adsRemoved}
            t={t}
            onSelectTab={setCurrentTab}
            onOpenStore={() => setCurrentTab('STORE')}
          />
        </div>
      )}

      {flow === 'LANG' && (
        <LanguagePage
          currentLang={lang}
          t={t}
          onSelectLang={(code) => {
            setLang(code);
            setFlow('MAIN');
          }}
          onBack={() => setFlow('MAIN')}
        />
      )}

      {flow === 'PRIVACY' && (
        <PrivacyPolicyPage lang={lang} t={t} onBack={() => setFlow('MAIN')} />
      )}

      {flow === 'TERMS' && (
        <TermsPage lang={lang} t={t} onBack={() => setFlow('MAIN')} />
      )}

      {flow === 'ANIME_CHARS' && (
        <AnimeCharsPage
          series={selectedSeries}
          t={t}
          onBack={() => setFlow('MAIN')}
          onSelectCharacter={(ch, seriesTitle) => {
            setSelectedCharacter({ name: ch, series: seriesTitle });
            setCharReturnFlow('ANIME_CHARS');
            setFlow('CHAR_GALLERY');
          }}
          onOpenBingForChar={(ch, seriesTitle) => {
            setBrowserQuery(`${ch || seriesTitle} ${seriesTitle} black and white sketch drawing`.trim());
            setBrowserReturnFlow('ANIME_CHARS');
            setFlow('BROWSER');
          }}
        />
      )}

      {flow === 'CHAR_GALLERY' && (
        <CharacterGalleryPage
          character={selectedCharacter.name}
          series={selectedCharacter.series}
          t={t}
          onBack={() => setFlow(charReturnFlow)}
          onPickSketchUrl={openUrlInEditor}
          onOpenBingBrowser={(q) => {
            setBrowserQuery(q);
            setBrowserReturnFlow('CHAR_GALLERY');
            setFlow('BROWSER');
          }}
        />
      )}

      {flow === 'BROWSER' && (
        <BingBrowserPage
          initialQuery={browserQuery}
          t={t}
          onBack={() => setFlow(browserReturnFlow)}
          onImportImageUrl={openUrlInEditor}
        />
      )}

      {flow === 'EDITOR' && editorCanvas && (
        <EditorPage
          initialCanvas={editorCanvas}
          opacityPercent={opacityPercent}
          t={t}
          onChangeOpacity={setOpacityPercent}
          onBack={() => setFlow('MAIN')}
          onSaveToGallery={async (canvas) => {
            await saveCanvasToGallery(canvas, 'Edited', galleryItems.length);
            await refreshGallery();
          }}
          onOpenCameraAr={(canvas) => {
            setEditorCanvas(canvas);
            setOverlayDataUrl(canvas.toDataURL('image/png'));
            setFlow('CAMERA');
          }}
          onOpenLightbox={(canvas) => {
            setEditorCanvas(canvas);
            setOverlayDataUrl(canvas.toDataURL('image/png'));
            setLightboxReturnFlow('EDITOR');
            setFlow('LIGHTBOX');
          }}
          onToast={showToast}
        />
      )}

      {flow === 'CAMERA' && overlayDataUrl && (
        <CameraArView
          imageSrc={overlayDataUrl}
          initialOpacity={opacityPercent}
          t={t}
          onChangeOpacity={setOpacityPercent}
          onBackToEditor={() => setFlow('EDITOR')}
          onCompleteSession={handleSaveOverlayAndFinish}
        />
      )}

      {flow === 'LIGHTBOX' && overlayDataUrl && (
        <LightboxView
          imageSrc={overlayDataUrl}
          initialOpacity={opacityPercent}
          initialBrightness={brightnessPercent}
          t={t}
          onChangeOpacity={setOpacityPercent}
          onChangeBrightness={setBrightnessPercent}
          onBack={() => setFlow(lightboxReturnFlow)}
          onCompleteSession={handleSaveOverlayAndFinish}
        />
      )}

      {flow === 'CONGRATS' && (
        <CongratsPage
          t={t}
          onGoHome={() => {
            setCurrentTab('HOME');
            setFlow('MAIN');
          }}
        />
      )}

      <SourceModal
        open={showSourceModal}
        t={t}
        onClose={() => setShowSourceModal(false)}
        onTakePhoto={() => setShowCaptureCamera(true)}
        onUploadImage={() => {
          openLightboxAfterPickRef.current = false;
          photoInputRef.current?.click();
        }}
        onOpenGallery={() => setCurrentTab('GALLERY')}
        onTraceLightbox={() => {
          openLightboxAfterPickRef.current = true;
          photoInputRef.current?.click();
        }}
      />

      <CaptureCameraModal
        open={showCaptureCamera}
        t={t}
        onClose={() => setShowCaptureCamera(false)}
        onCaptureCanvas={(c) => openCanvasInEditor(c)}
        onPickFallbackFile={() => {
          openLightboxAfterPickRef.current = false;
          photoInputRef.current?.click();
        }}
      />

      <ToastBanner message={toastMsg} />
    </div>
  );
}

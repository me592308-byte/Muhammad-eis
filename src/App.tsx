import { onAuthStateChanged, User } from 'firebase/auth';
import { Eye, Loader2, Save, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AdminAuthModal } from './components/AdminAuthModal';
import { AdminDashboard } from './components/AdminDashboard';
import { BentoWidgetsGrid } from './components/BentoWidgetsGrid';
import { ContactSection } from './components/ContactSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  FILMSTRIP_STORAGE_KEY,
  FILMSTRIP_VISIBILITY_KEY,
} from './components/FilmstripAdminSection';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { LightboxImage, LightboxModal } from './components/LightboxModal';
import { MonographCenterPane, MonographRightPane } from './components/MonographPanes';
import { QrShareModal } from './components/QrShareModal';
import { ToastContainer, ToastMessage, ToastType } from './components/Toast';
import { WidgetDetailModal } from './components/WidgetDetailModal';
import { createDemoBundle } from './data/demoData';
import { auth, testFirestoreConnection } from './lib/firebase';
import { downloadVCard, getContrastTextColor } from './lib/security';
import {
  checkAdminAccess,
  fetchPublicPortfolio,
  saveFullBundleToFirestore,
} from './services/portfolioService';
import { PortfolioBundle, PortfolioItem, WidgetKey } from './types/portfolio';

const DRAFT_CACHE_KEY = 'portfolio_admin_draft_v1';

function readFilmstripLocal(): { photos: PortfolioItem[] | null; visible: boolean | null } {
  try {
    const rawPhotos = localStorage.getItem(FILMSTRIP_STORAGE_KEY);
    const rawVis = localStorage.getItem(FILMSTRIP_VISIBILITY_KEY);
    const parsedPhotos = rawPhotos ? (JSON.parse(rawPhotos) as PortfolioItem[]) : null;
    const parsedVis = rawVis !== null ? (JSON.parse(rawVis) as boolean) : null;
    return {
      photos: Array.isArray(parsedPhotos) ? parsedPhotos : null,
      visible: typeof parsedVis === 'boolean' ? parsedVis : null,
    };
  } catch {
    return { photos: null, visible: null };
  }
}

function mergeFilmstripLocal(source: PortfolioBundle): PortfolioBundle {
  const local = readFilmstripLocal();
  let items = source.items;
  if (local.photos !== null) {
    const nonFilm = source.items.filter((i) => i.category !== 'filmstrip');
    items = [...local.photos, ...nonFilm];
  } else if (!items.some((i) => i.category === 'filmstrip')) {
    const demoFilm = createDemoBundle().items.filter((i) => i.category === 'filmstrip');
    items = [...demoFilm, ...items];
  }

  return {
    ...source,
    items,
    settings: {
      ...source.settings,
      widgetVisibility: {
        ...source.settings.widgetVisibility,
        filmstrip:
          local.visible !== null
            ? local.visible
            : source.settings.widgetVisibility.filmstrip !== false,
      },
    },
  };
}

export default function App() {
  const [bundle, setBundle] = useState<PortfolioBundle>(() => createDemoBundle());
  const [hasCustomData, setHasCustomData] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Auth & Admin state
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAdminVerified, setIsAdminVerified] = useState(false);
  const [isAdminGatePassed, setIsAdminGatePassed] = useState(false);
  const [adminViewMode, setAdminViewMode] = useState<'public' | 'dashboard' | 'preview'>('public');
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Admin draft state
  const [draftBundle, setDraftBundle] = useState<PortfolioBundle>(() => createDemoBundle());
  const [savingPreview, setSavingPreview] = useState(false);

  // Public modal & interaction state
  const [activeWidget, setActiveWidget] = useState<WidgetKey | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [lightboxImages, setLightboxImages] = useState<LightboxImage[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((type: ToastType, text: string) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const activeBundle =
    adminViewMode === 'preview' || adminViewMode === 'dashboard' ? draftBundle : bundle;

  // Apply active theme CSS custom properties
  useEffect(() => {
    const accent = activeBundle.settings.accentColor || '#B45309';
    const contrast = getContrastTextColor(accent);
    document.documentElement.style.setProperty('--accent-color', accent);
    document.documentElement.style.setProperty('--accent-contrast', contrast);
  }, [activeBundle.settings.accentColor]);

  // Update page title with owner name
  useEffect(() => {
    if (activeBundle.profile.fullName) {
      document.title = `${activeBundle.profile.fullName} — Personal Bio & Portfolio`;
    }
  }, [activeBundle.profile.fullName]);

  // Startup connection test & Auth subscription
  useEffect(() => {
    testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        const isAdm = await checkAdminAccess(user);
        setIsAdminVerified(isAdm);
      } else {
        setIsAdminVerified(false);
        setIsAdminGatePassed(false);
        setAdminViewMode('public');
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load portfolio from Firestore and merge localStorage filmstrip overrides
  const loadPortfolio = useCallback(async (adminMode = false) => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetchPublicPortfolio(adminMode);
      const merged = mergeFilmstripLocal(res.bundle);
      setBundle(merged);
      setHasCustomData(res.hasCustomData);
      setDraftBundle(merged);
    } catch {
      const fallback = mergeFilmstripLocal(createDemoBundle());
      setBundle(fallback);
      setDraftBundle(fallback);
      setLoadError('ডেটাবেস থেকে তথ্য লোড করতে সমস্যা হয়েছে। সাময়িকভাবে ডেমো ডেটা দেখানো হচ্ছে।');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    loadPortfolio(isAdminVerified);
  }, [authReady, isAdminVerified, loadPortfolio]);

  // Persist unsaved admin draft to localStorage ONLY as temporary draft buffer
  const handleUpdateDraft = (next: PortfolioBundle) => {
    setDraftBundle(next);
    try {
      localStorage.setItem(DRAFT_CACHE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  };

  const handleAutoSaveFilmstrip = (photos: PortfolioItem[], visible: boolean) => {
    try {
      localStorage.setItem(FILMSTRIP_STORAGE_KEY, JSON.stringify(photos));
      localStorage.setItem(FILMSTRIP_VISIBILITY_KEY, JSON.stringify(visible));
    } catch {
      // ignore storage quota errors
    }

    const applyTo = (prev: PortfolioBundle): PortfolioBundle => ({
      ...prev,
      items: [...photos, ...prev.items.filter((i) => i.category !== 'filmstrip')],
      settings: {
        ...prev.settings,
        widgetVisibility: {
          ...prev.settings.widgetVisibility,
          filmstrip: visible,
        },
      },
    });

    setBundle(applyTo);
    setDraftBundle(applyTo);
  };

  const handleSaveSuccess = (saved: PortfolioBundle) => {
    setBundle(saved);
    setDraftBundle(saved);
    setHasCustomData(!saved.profile.isDemo);
    try {
      localStorage.removeItem(DRAFT_CACHE_KEY);
      if (saved.profile.isDemo) {
        localStorage.removeItem(FILMSTRIP_STORAGE_KEY);
        localStorage.removeItem(FILMSTRIP_VISIBILITY_KEY);
      } else {
        const film = saved.items.filter((i) => i.category === 'filmstrip');
        localStorage.setItem(FILMSTRIP_STORAGE_KEY, JSON.stringify(film));
        localStorage.setItem(
          FILMSTRIP_VISIBILITY_KEY,
          JSON.stringify(saved.settings.widgetVisibility.filmstrip !== false)
        );
      }
    } catch {
      // ignore
    }
  };

  const handleCancelDraft = () => {
    setDraftBundle(bundle);
    try {
      localStorage.removeItem(DRAFT_CACHE_KEY);
    } catch {
      // ignore
    }
  };

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      notify('success', 'প্রোফাইল লিংক কপি করা হয়েছে।');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      notify('error', 'লিংক কপি করা যায়নি।');
    }
  };

  const handleShareProfile = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: activeBundle.profile.fullName,
          text: activeBundle.profile.shortBio,
          url: shareUrl,
        });
        return;
      } catch {
        // fallback to QR/Share modal
      }
    }
    setQrOpen(true);
  };

  const handleSaveVCard = () => {
    downloadVCard({
      fullName: activeBundle.profile.fullName,
      roleTitle: activeBundle.profile.roleTitle,
      phone: activeBundle.settings.phone,
      email: activeBundle.settings.email,
      website: activeBundle.settings.website || shareUrl,
      location: activeBundle.profile.location,
    });
    notify('success', 'কন্টাক্ট কার্ড (.vcf) ডাউনলোড শুরু হয়েছে।');
  };

  const handleOpenAdmin = () => {
    if (isAdminVerified && isAdminGatePassed) {
      setAdminViewMode('dashboard');
    } else {
      setAuthModalOpen(true);
    }
  };

  const handleOpenGalleryLightbox = (index: number) => {
    const gallery = activeBundle.items
      .filter((i) => i.category === 'gallery' && i.isPublic && i.imageUrl)
      .map((g) => ({
        id: g.id,
        title: g.title,
        subtitle: g.subtitle,
        description: g.description,
        imageUrl: g.imageUrl!,
        metaPrimary: g.metaPrimary,
      }));
    if (gallery.length > 0) {
      setLightboxImages(gallery);
      setLightboxIndex(index);
    }
  };

  const handleOpenFilmstripLightbox = (index: number) => {
    const film = activeBundle.items
      .filter((i) => i.category === 'filmstrip' && i.isPublic && i.imageUrl)
      .slice(0, 12)
      .map((f) => ({
        id: f.id,
        title: f.title,
        subtitle: f.subtitle,
        description: f.description,
        imageUrl: f.imageUrl!,
        metaPrimary: f.metaPrimary,
      }));
    if (film.length > 0) {
      setLightboxImages(film);
      setLightboxIndex(index);
    }
  };

  if (adminViewMode === 'dashboard' && isAdminVerified && isAdminGatePassed && currentUser) {
    return (
      <ErrorBoundary>
        <AdminDashboard
          user={currentUser}
          savedBundle={bundle}
          hasCustomData={hasCustomData}
          draftBundle={draftBundle}
          onChangeDraft={handleUpdateDraft}
          onAutoSaveFilmstrip={handleAutoSaveFilmstrip}
          onSaveSuccess={handleSaveSuccess}
          onCancelDraft={handleCancelDraft}
          onEnterLivePreview={() => setAdminViewMode('preview')}
          onCloseDashboard={() => setAdminViewMode('public')}
          onNotify={notify}
        />
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <div id="top" className="min-h-screen flex flex-col bg-[#F8F6F0] text-[#1C1917]">
        {/* Live Preview Banner for Admin */}
        {adminViewMode === 'preview' && isAdminVerified && isAdminGatePassed && (
          <div className="bg-zinc-900 text-white px-4 py-2.5 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-emerald-400" />
              <span>লাইভ প্রিভিউ মোড — অসংরক্ষিত পরিবর্তনগুলো প্রদর্শিত হচ্ছে</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAdminViewMode('dashboard')}
                className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium"
              >
                ড্যাশবোর্ডে ফিরুন
              </button>
              <button
                type="button"
                disabled={savingPreview}
                onClick={async () => {
                  setSavingPreview(true);
                  try {
                    const clean: PortfolioBundle = {
                      ...draftBundle,
                      profile: { ...draftBundle.profile, isDemo: false },
                      settings: { ...draftBundle.settings, isDemo: false },
                      personalInfo: { ...draftBundle.personalInfo, isDemo: false },
                      cv: { ...draftBundle.cv, isDemo: false },
                      items: draftBundle.items.map((it, i) => ({
                        ...it,
                        order: i + 1,
                        isDemo: false,
                      })),
                    };
                    await saveFullBundleToFirestore(clean);
                    handleSaveSuccess(clean);
                    setAdminViewMode('dashboard');
                    notify('success', 'পরিবর্তন সেভ হয়েছে।');
                  } catch {
                    notify('error', 'সেভ করা যায়নি।');
                  } finally {
                    setSavingPreview(false);
                  }
                }}
                className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-medium inline-flex items-center gap-1"
              >
                <Save className="w-3.5 h-3.5" />
                {savingPreview ? 'সেভ হচ্ছে...' : 'এখনই সেভ করুন'}
              </button>
            </div>
          </div>
        )}

        <Header
          brandName={activeBundle.profile.brandName}
          isAdminSignedIn={isAdminVerified && isAdminGatePassed}
          copied={copied}
          onOpenQr={() => setQrOpen(true)}
          onSaveVCard={handleSaveVCard}
          onCopyLink={handleCopyLink}
          onShareProfile={handleShareProfile}
          onOpenAdmin={handleOpenAdmin}
        />

        <main className="flex-1 max-w-[1600px] w-full mx-auto border-x border-[rgba(28,25,23,0.12)] bg-[#F8F6F0]">
          {loading ? (
            <div className="py-24 flex flex-col items-center justify-center gap-3 text-[#78716C]">
              <Loader2 className="w-6 h-6 animate-spin" />
              <p className="font-mono-tabular text-xs uppercase tracking-wider">
                Loading Monograph Archive...
              </p>
            </div>
          ) : (
            <>
              {loadError && (
                <div className="p-3.5 bg-amber-50 border-b border-amber-200 text-xs text-amber-900 font-mono-tabular">
                  {loadError}
                </div>
              )}

              {/* Variation 2: 3-Column Editorial Monograph Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr_340px] xl:grid-cols-[440px_1fr_380px]">
                <HeroSection
                  profile={activeBundle.profile}
                  personalInfo={activeBundle.personalInfo}
                  showPersonalInfo={activeBundle.settings.widgetVisibility.personalInfo !== false}
                  copied={copied}
                  onSaveVCard={handleSaveVCard}
                  onCopyLink={handleCopyLink}
                  onShareProfile={handleShareProfile}
                  onOpenQr={() => setQrOpen(true)}
                  onOpenPersonalInfo={() => setActiveWidget('personalInfo')}
                />

                <MonographCenterPane
                  bundle={activeBundle}
                  onOpenWidget={(key) => setActiveWidget(key)}
                  onOpenFilmstripLightbox={handleOpenFilmstripLightbox}
                  onNotify={notify}
                />

                <MonographRightPane
                  bundle={activeBundle}
                  onOpenWidget={(key) => setActiveWidget(key)}
                  onNotify={notify}
                />
              </div>

              <BentoWidgetsGrid
                bundle={activeBundle}
                onOpenWidget={(key) => setActiveWidget(key)}
                onOpenLightbox={handleOpenGalleryLightbox}
              />

              <ContactSection settings={activeBundle.settings} onNotify={notify} />
            </>
          )}
        </main>

        <footer className="border-t border-[rgba(28,25,23,0.12)] bg-[#FAF9F5]">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-10 py-3.5 border-x border-[rgba(28,25,23,0.12)] flex flex-wrap items-center justify-between gap-4 font-mono-tabular text-[11px] text-[#78716C]">
            <p className="text-[#ff6400] font-bold italic">
              © {new Date().getFullYear()} {activeBundle.profile.fullName} · PERSONAL BIO &amp; PORTFOLIO ARCHIVE
            </p>
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => setQrOpen(true)}
                className="font-['Times_New_Roman',Times,serif] font-bold text-[#ff6c00] hover:text-[#1C1917] transition-colors uppercase"
              >
                শেয়ার ও QR
              </button>
              <button
                type="button"
                onClick={handleOpenAdmin}
                className="font-['Hind_Siliguri'] font-bold text-[#ff6c00] inline-flex items-center gap-1.5 hover:text-[#1C1917] transition-colors uppercase"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                {isAdminVerified && isAdminGatePassed ? 'ড্যাশবোর্ড' : 'অ্যাডমিন প্যানেল'}
              </button>
            </div>
          </div>
        </footer>

        {/* Widget Detail Modal / Bottom Sheet */}
        <WidgetDetailModal
          activeWidget={activeWidget}
          bundle={activeBundle}
          onClose={() => setActiveWidget(null)}
          onOpenLightbox={(imgs, idx) => {
            setLightboxImages(imgs);
            setLightboxIndex(idx);
          }}
        />

        {/* Fullscreen Lightbox */}
        <LightboxModal
          images={lightboxImages}
          currentIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onChangeIndex={(idx) => setLightboxIndex(idx)}
        />

        {/* Share & QR Modal */}
        <QrShareModal
          isOpen={qrOpen}
          onClose={() => setQrOpen(false)}
          fullName={activeBundle.profile.fullName}
          roleTitle={activeBundle.profile.roleTitle}
          shareUrl={shareUrl}
          copied={copied}
          onCopyLink={handleCopyLink}
          onNativeShare={handleShareProfile}
        />

        {/* Secure Admin Auth & Secondary PIN Modal */}
        <AdminAuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          currentUser={currentUser}
          onAuthenticated={() => {
            setIsAdminGatePassed(true);
            setAuthModalOpen(false);
            setAdminViewMode('dashboard');
            notify('success', 'অ্যাডমিন ড্যাশবোর্ডে স্বাগতম।');
          }}
        />

        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />
      </div>
    </ErrorBoundary>
  );
}

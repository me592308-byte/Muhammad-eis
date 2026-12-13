import { ChangeEvent, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Film,
  ImagePlus,
  Link2,
  Loader2,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { createDemoBundle } from '../data/demoData';
import {
  compressImageToDataUrl,
  getSafeHref,
  isSafeImageSrc,
  sanitizeText,
  validateImageFile,
} from '../lib/security';
import {
  deleteMediaFromStorage,
  uploadImageToStorage,
} from '../services/portfolioService';
import { FIELD_LIMITS, PortfolioItem } from '../types/portfolio';

export const FILMSTRIP_STORAGE_KEY = 'filmstrip_photos_v1';
export const FILMSTRIP_VISIBILITY_KEY = 'filmstrip_visible_v1';
const MAX_FILMSTRIP_PHOTOS = 12;

interface FilmstripAdminSectionProps {
  photos: PortfolioItem[];
  isVisible: boolean;
  onToggleVisibility: () => void;
  onUpdatePhotos: (nextPhotos: PortfolioItem[]) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function FilmstripAdminSection({
  photos,
  isVisible,
  onToggleVisibility,
  onUpdatePhotos,
  onNotify,
}: FilmstripAdminSectionProps) {
  const [uploading, setUploading] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [titleInput, setTitleInput] = useState('');

  const handleMultiFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const remainingSlots = MAX_FILMSTRIP_PHOTOS - photos.length;
    if (remainingSlots <= 0) {
      onNotify('error', `সর্বোচ্চ ${MAX_FILMSTRIP_PHOTOS}টি ছবি যোগ করা যাবে। নতুন ছবি যোগ করতে আগে একটি ডিলিট করুন।`);
      return;
    }

    const selected = files.slice(0, remainingSlots);
    setUploading(true);
    const added: PortfolioItem[] = [];

    try {
      for (let i = 0; i < selected.length; i++) {
        const file = selected[i];
        const valid = validateImageFile(file);
        if (!valid.valid) {
          onNotify('error', `${file.name}: ${valid.error}`);
          continue;
        }

        let imageUrl = '';
        let storagePath = '';
        try {
          const uploaded = await uploadImageToStorage(file);
          imageUrl = uploaded.url;
          storagePath = uploaded.storagePath;
        } catch {
          // Graceful fallback: Canvas-compressed data URL auto-saved in localStorage
          imageUrl = await compressImageToDataUrl(file, 900, 0.78);
        }

        const cleanName = sanitizeText(
          file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '),
          FIELD_LIMITS.itemTitle
        );

        added.push({
          id: `film_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
          category: 'filmstrip',
          title: cleanName || `ফিল্ম ফ্রেম ${photos.length + added.length + 1}`,
          subtitle: `35mm ফ্রেম`,
          description: '',
          imageUrl,
          storagePath,
          order: photos.length + added.length + 1,
          isPublic: true,
          isDemo: false,
        });
      }

      if (added.length > 0) {
        const merged = [...photos, ...added].map((p, idx) => ({ ...p, order: idx + 1 }));
        onUpdatePhotos(merged);
        onNotify('success', `${added.length}টি ছবি কম্প্রেস করে ফিল্মস্ট্রিপে যুক্ত ও অটো-সেভ করা হয়েছে।`);
      }
    } catch {
      onNotify('error', 'ছবি আপলোড করতে সমস্যা হয়েছে।');
    } finally {
      setUploading(false);
    }
  };

  const handleAddByUrl = () => {
    if (photos.length >= MAX_FILMSTRIP_PHOTOS) {
      onNotify('error', `সর্বোচ্চ ${MAX_FILMSTRIP_PHOTOS}টি ছবি রাখা যাবে।`);
      return;
    }
    const cleanUrl = urlInput.trim();
    if (!isSafeImageSrc(cleanUrl)) {
      onNotify('error', 'সঠিক HTTPS ছবির লিংক দিন।');
      return;
    }
    const newItem: PortfolioItem = {
      id: `film_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      category: 'filmstrip',
      title: sanitizeText(titleInput, FIELD_LIMITS.itemTitle) || `ফিল্ম ফ্রেম ${photos.length + 1}`,
      subtitle: '35mm ফ্রেম',
      description: '',
      imageUrl: cleanUrl,
      order: photos.length + 1,
      isPublic: true,
      isDemo: false,
    };
    onUpdatePhotos([...photos, newItem]);
    setUrlInput('');
    setTitleInput('');
    onNotify('success', 'ছবি যুক্ত ও অটো-সেভ হয়েছে।');
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= photos.length) return;
    const copy = [...photos];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onUpdatePhotos(copy.map((p, idx) => ({ ...p, order: idx + 1 })));
  };

  const handleDelete = (id: string) => {
    const removed = photos.find((p) => p.id === id);
    const filtered = photos
      .filter((p) => p.id !== id)
      .map((p, idx) => ({ ...p, order: idx + 1 }));
    onUpdatePhotos(filtered);
    if (removed?.storagePath) {
      void deleteMediaFromStorage(removed.storagePath);
    }
    onNotify('info', 'ফ্রেম মুছে ফেলা হয়েছে ও অটো-সেভ হয়েছে।');
  };

  const handleTitleChange = (id: string, title: string) => {
    onUpdatePhotos(
      photos.map((p) =>
        p.id === id ? { ...p, title: title.slice(0, FIELD_LIMITS.itemTitle) } : p
      )
    );
  };

  const handleResetDemoPhotos = () => {
    const demoFilm = createDemoBundle().items.filter((i) => i.category === 'filmstrip');
    onUpdatePhotos(demoFilm);
    onNotify('success', '১২টি স্যাম্পল ফিল্মস্ট্রিপ ছবি পুনরায় লোড ও অটো-সেভ হয়েছে।');
  };

  return (
    <div className="space-y-6">
      <div className="bento-card p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-zinc-900 text-white flex items-center justify-center shrink-0">
              <Film className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-zinc-900">
                Top Filmstrip (10-12 Photos)
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                সব পরিবর্তন স্বয়ংক্রিয়ভাবে localStorage-এ অটো-সেভ হয় · বর্তমান ছবি:{' '}
                <span className="font-mono-tabular font-semibold text-zinc-800">
                  {photos.length} / {MAX_FILMSTRIP_PHOTOS}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleVisibility}
              className={`min-h-[38px] inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                isVisible
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-zinc-100 border-zinc-200 text-zinc-600'
              }`}
            >
              {isVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              {isVisible ? 'ফিল্মস্ট্রিপ চালু (Show)' : 'ফিল্মস্ট্রিপ লুকানো (Hide)'}
            </button>

            <button
              type="button"
              onClick={handleResetDemoPhotos}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-zinc-200 bg-white text-zinc-700 text-xs font-medium hover:bg-zinc-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              ১২টি ডেমো ছবি রিসেট
            </button>
          </div>
        </div>

        {/* Upload & URL Add Bar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 rounded-2xl bg-zinc-50 border border-zinc-200">
          <div className="lg:col-span-5 flex flex-col justify-between gap-2">
            <p className="text-xs font-medium text-zinc-700">
              ডিভাইস থেকে সরাসরি ছবি আপলোড (Auto Compress)
            </p>
            <label
              className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl accent-bg text-xs sm:text-sm font-medium cursor-pointer hover:opacity-90 transition-opacity ${
                uploading || photos.length >= MAX_FILMSTRIP_PHOTOS
                  ? 'opacity-60 pointer-events-none'
                  : ''
              }`}
            >
              {uploading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ImagePlus className="w-4 h-4" />
              )}
              {uploading
                ? 'কম্প্রেস ও আপলোড হচ্ছে...'
                : 'ডিভাইস থেকে ছবি নির্বাচন করুন (একাধিক)'}
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={handleMultiFileUpload}
                className="hidden"
              />
            </label>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-between gap-2">
            <p className="text-xs font-medium text-zinc-700">অথবা ছবির URL দিয়ে যোগ করুন</p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder="শিরোনাম (ঐচ্ছিক)"
                maxLength={FIELD_LIMITS.itemTitle}
                className="sm:w-44 px-3 py-2 rounded-xl border border-zinc-200 bg-white text-xs sm:text-sm focus:outline-none focus:border-zinc-900"
              />
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://example.com/photo.jpg"
                className="flex-1 px-3 py-2 rounded-xl border border-zinc-200 bg-white text-xs sm:text-sm focus:outline-none focus:border-zinc-900"
              />
              <button
                type="button"
                onClick={handleAddByUrl}
                disabled={photos.length >= MAX_FILMSTRIP_PHOTOS || !urlInput.trim()}
                className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-900 text-white text-xs font-medium hover:bg-zinc-800 disabled:opacity-50 shrink-0"
              >
                <Link2 className="w-3.5 h-3.5" />
                যোগ করুন
              </button>
            </div>
          </div>
        </div>

        {/* Frames Grid */}
        {photos.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-zinc-200 rounded-2xl text-sm text-zinc-500">
            ফিল্মস্ট্রিপে কোনো ছবি নেই। নতুন ছবি আপলোড করুন অথবা ১২টি ডেমো ছবি রিসেট করুন।
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {photos.map((photo, index) => {
              const safeUrl = getSafeHref(photo.imageUrl);
              return (
                <div
                  key={photo.id}
                  className="rounded-xl border border-zinc-200 bg-white overflow-hidden flex flex-col"
                >
                  <div className="bg-[#09090B] px-3 py-1.5 flex items-center justify-between text-[11px] font-mono-tabular text-amber-400">
                    <span>FRAME {String(index + 1).padStart(2, '0')}A</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => handleMove(index, -1)}
                        className="p-1 rounded hover:bg-white/10 text-white disabled:opacity-30"
                        title="বামে / উপরে নিন"
                        aria-label="আগে নিন"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={index === photos.length - 1}
                        onClick={() => handleMove(index, 1)}
                        className="p-1 rounded hover:bg-white/10 text-white disabled:opacity-30"
                        title="ডানে / নিচে নিন"
                        aria-label="পরে নিন"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(photo.id)}
                        className="p-1 rounded hover:bg-red-500/20 text-red-400 ml-1"
                        title="ডিলিট করুন"
                        aria-label="ডিলিট করুন"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="aspect-[4/3] bg-zinc-900 overflow-hidden">
                    {safeUrl ? (
                      <img
                        src={safeUrl}
                        alt={photo.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-zinc-500">
                        ছবি নেই
                      </div>
                    )}
                  </div>

                  <div className="p-3">
                    <input
                      type="text"
                      value={photo.title}
                      maxLength={FIELD_LIMITS.itemTitle}
                      onChange={(e) => handleTitleChange(photo.id, e.target.value)}
                      placeholder="ছবির শিরোনাম"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 text-xs font-medium text-zinc-900 focus:outline-none focus:border-zinc-900"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

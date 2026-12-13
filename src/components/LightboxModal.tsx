import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { getSafeHref } from '../lib/security';

export interface LightboxImage {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  imageUrl: string;
  metaPrimary?: string;
}

interface LightboxModalProps {
  images: LightboxImage[];
  currentIndex: number | null;
  onClose: () => void;
  onChangeIndex: (index: number) => void;
}

export function LightboxModal({
  images,
  currentIndex,
  onClose,
  onChangeIndex,
}: LightboxModalProps) {
  useEffect(() => {
    if (currentIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && images.length > 1) {
        onChangeIndex((currentIndex + 1) % images.length);
      }
      if (e.key === 'ArrowLeft' && images.length > 1) {
        onChangeIndex((currentIndex - 1 + images.length) % images.length);
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [currentIndex, images.length, onChangeIndex, onClose]);

  if (currentIndex === null || !images[currentIndex]) return null;
  const item = images[currentIndex];
  const safeImg = getSafeHref(item.imageUrl);

  return (
    <div
      className="fixed inset-0 z-50 bg-zinc-950/95 flex flex-col justify-between p-4 sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
    >
      <div className="flex items-center justify-between text-white/90" onClick={(e) => e.stopPropagation()}>
        <div className="text-xs sm:text-sm font-mono-tabular text-zinc-300">
          {currentIndex + 1} / {images.length}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
          aria-label="লাইটবক্স বন্ধ করুন"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div
        className="relative flex-1 flex items-center justify-center my-4 min-h-0"
        onClick={(e) => e.stopPropagation()}
      >
        {images.length > 1 && (
          <button
            type="button"
            onClick={() => onChangeIndex((currentIndex - 1 + images.length) % images.length)}
            className="absolute left-1 sm:left-4 z-10 min-w-[44px] min-h-[44px] rounded-full bg-zinc-900/75 hover:bg-zinc-900 text-white flex items-center justify-center transition-colors"
            aria-label="আগের ছবি"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        {safeImg && (
          <img
            src={safeImg}
            alt={item.title}
            referrerPolicy="no-referrer"
            className="max-h-[72vh] max-w-full object-contain rounded-xl shadow-2xl"
          />
        )}

        {images.length > 1 && (
          <button
            type="button"
            onClick={() => onChangeIndex((currentIndex + 1) % images.length)}
            className="absolute right-1 sm:right-4 z-10 min-w-[44px] min-h-[44px] rounded-full bg-zinc-900/75 hover:bg-zinc-900 text-white flex items-center justify-center transition-colors"
            aria-label="পরের ছবি"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      <div
        className="max-w-2xl mx-auto text-center text-white space-y-1 pb-2"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-base sm:text-lg font-medium">{item.title}</h3>
        {(item.subtitle || item.metaPrimary) && (
          <p className="text-xs sm:text-sm text-zinc-400">
            {[item.subtitle, item.metaPrimary].filter(Boolean).join(' · ')}
          </p>
        )}
        {item.description && (
          <p className="text-xs sm:text-sm text-zinc-300 max-w-xl mx-auto pt-1">
            {item.description}
          </p>
        )}
      </div>
    </div>
  );
}

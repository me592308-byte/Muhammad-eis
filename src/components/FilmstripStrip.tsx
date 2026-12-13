import { useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { getSafeHref } from '../lib/security';
import { PortfolioItem } from '../types/portfolio';

interface FilmstripStripProps {
  items: PortfolioItem[];
  onOpenLightbox: (startIndex: number) => void;
}

export function FilmstripStrip({ items, onOpenLightbox }: FilmstripStripProps) {
  const [touchPaused, setTouchPaused] = useState(false);

  const visiblePhotos = items
    .filter((i) => i.category === 'filmstrip' && i.isPublic && getSafeHref(i.imageUrl))
    .slice(0, 12);

  if (visiblePhotos.length === 0) return null;

  const loopedPhotos = [...visiblePhotos, ...visiblePhotos];
  const durationSeconds = Math.max(24, visiblePhotos.length * 4);

  return (
    <section aria-label="অ্যানিমেটেড ৩৫ মিমি ফিল্মস্ট্রিপ রিল" className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular text-[#78716C]">
        <span>35MM CONTACT REEL · {visiblePhotos.length} FRAMES</span>
        <button
          type="button"
          onClick={() => setTouchPaused((prev) => !prev)}
          className="inline-flex items-center gap-1 hover:text-[#1C1917] transition-colors"
          aria-pressed={touchPaused}
        >
          {touchPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
          <span>{touchPaused ? 'RESUME' : 'PAUSE'}</span>
        </button>
      </div>

      {/* Classic Black 35mm Filmstrip Frame */}
      <div
        className="filmstrip-wrapper relative overflow-hidden rounded-[4px] bg-[#1C1917] border border-[#1C1917] px-2 py-2.5 select-none"
        onTouchStart={() => setTouchPaused(true)}
        onTouchEnd={() => setTouchPaused(false)}
      >
        {/* Top Perforation Border */}
        <div className="h-[6px] w-full mb-2 film-sprockets" />

        {/* Left-to-Right Seamless Scrolling Track */}
        <div className="overflow-hidden">
          <div
            className={`filmstrip-track ${touchPaused ? 'filmstrip-paused' : ''}`}
            style={{ '--filmstrip-duration': `${durationSeconds}s` } as React.CSSProperties}
          >
            {loopedPhotos.map((photo, idx) => {
              const originalIndex = idx % visiblePhotos.length;
              const safeUrl = getSafeHref(photo.imageUrl);
              const frameLabel = `${String(originalIndex + 1).padStart(2, '0')}A`;

              return (
                <button
                  key={`${photo.id}_${idx}`}
                  type="button"
                  onClick={() => onOpenLightbox(originalIndex)}
                  className="group relative shrink-0 w-36 sm:w-44 h-24 sm:h-28 mr-2.5 bg-[#292524] border border-white/20 hover:border-amber-400/80 transition-colors overflow-hidden text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                  aria-label={`${photo.title} — বড় করে দেখুন`}
                >
                  {safeUrl && (
                    <img
                      src={safeUrl}
                      alt={photo.title}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                  )}
                  <span className="absolute bottom-1 left-1.5 bg-black/70 px-1 py-0.5 text-[10px] font-mono-tabular text-amber-400 leading-none">
                    {frameLabel}
                  </span>
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <p className="text-[10px] font-medium text-white truncate pl-7">
                      {photo.title}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Perforation Border */}
        <div className="h-[6px] w-full mt-2 film-sprockets" />
      </div>
    </section>
  );
}

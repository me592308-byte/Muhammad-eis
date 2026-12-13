import {
  ArrowUpRight,
  Award,
  Briefcase,
  Compass,
  FileText,
  Film,
  FolderKanban,
  GraduationCap,
  Heart,
  Image as ImageIcon,
  MapPin,
  Palette,
  Sparkles,
  Tv,
  UserCheck,
  Users,
  Utensils,
} from 'lucide-react';
import { ReactNode, useState } from 'react';
import { getSafeHref } from '../lib/security';
import {
  LifestyleCategory,
  PortfolioBundle,
  PortfolioItem,
  WIDGET_DEFINITIONS,
  WidgetKey,
} from '../types/portfolio';

interface BentoWidgetsGridProps {
  bundle: PortfolioBundle;
  onOpenWidget: (key: WidgetKey) => void;
  onOpenLightbox: (startIndex: number) => void;
}

function SafeFolioImg({
  src,
  alt,
  fallback,
}: {
  src?: string;
  alt: string;
  fallback: ReactNode;
}) {
  const [failed, setFailed] = useState(false);
  const safe = getSafeHref(src);
  if (!safe || failed) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#E5E0D8] text-[#78716C]">
        {fallback}
      </div>
    );
  }
  return (
    <img
      src={safe}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover"
    />
  );
}

const LIFESTYLE_ICON_MAP: Record<LifestyleCategory, ReactNode> = {
  dream: <Compass className="w-3.5 h-3.5" />,
  movie: <Film className="w-3.5 h-3.5" />,
  anime: <Sparkles className="w-3.5 h-3.5" />,
  color: <Palette className="w-3.5 h-3.5" />,
  drama: <Tv className="w-3.5 h-3.5" />,
  food: <Utensils className="w-3.5 h-3.5" />,
  travel: <MapPin className="w-3.5 h-3.5" />,
  celebrity: <UserCheck className="w-3.5 h-3.5" />,
  loving_person: <Heart className="w-3.5 h-3.5" />,
  know_me: <Users className="w-3.5 h-3.5" />,
};

export function BentoWidgetsGrid({
  bundle,
  onOpenWidget,
  onOpenLightbox,
}: BentoWidgetsGridProps) {
  const { settings, personalInfo, cv, items } = bundle;
  const vis = settings.widgetVisibility;

  const byCategory = (cat: PortfolioItem['category']) =>
    items.filter((i) => i.category === cat && i.isPublic);

  const educationItems = byCategory('education');
  const achievementItems = byCategory('achievement');
  const projectItems = byCategory('project');
  const galleryItems = byCategory('gallery');

  const lifestyleDefs = WIDGET_DEFINITIONS.filter(
    (d) => d.group === 'lifestyle' && vis[d.key] !== false
  );

  return (
    <div className="border-t border-[rgba(28,25,23,0.12)] bg-[#FAF8F5]">
      {/* Complete Main Archive Plates */}
      <section id="main-widgets" className="p-6 sm:p-8 lg:p-10 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[rgba(28,25,23,0.12)] pb-4">
          <div>
            <span className="font-mono-tabular text-[11px] tracking-[0.15em] uppercase accent-text block">
              Archive Index / Core Dossiers
            </span>
            <h2 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#1C1917] mt-0.5">
              প্রোফাইল, শিক্ষা, প্রজেক্ট ও গ্যালারি
            </h2>
          </div>
          <p className="font-mono-tabular text-xs text-[#78716C]">
            বিস্তারিত দেখতে যেকোনো প্লেটে ক্লিক করুন
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
          {/* Personal Information */}
          {vis.personalInfo !== false && (
            <button
              type="button"
              onClick={() => onOpenWidget('personalInfo')}
              className="bento-card bento-card-interactive md:col-span-3 p-5 text-left flex flex-col justify-between min-h-[190px] bg-[#ffa003] text-[#f1f1f1] font-bold"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Users className="w-4 h-4 text-[#baff00] shrink-0 [&>path:first-of-type]:text-[#005cff] [&>path:first-of-type]:border-[#a2cf27]" />
                  <div>
                    <h3 className="font-['Hind_Siliguri'] text-xl font-bold text-white">
                      ব্যক্তিগত তথ্য
                    </h3>
                    <p className="font-mono-tabular text-[11px] text-[#0000ff]">
                      PERSONAL INFORMATION
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#78716C] shrink-0" />
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-2 my-3 text-xs">
                <div>
                  <span className="text-[#78716C] block">পূর্ণ নাম</span>
                  <span className="font-medium text-[#1C1917] truncate block">
                    {personalInfo.fullName}
                  </span>
                </div>
                <div>
                  <span className="text-[#78716C] block">ডাকনাম</span>
                  <span className="font-medium text-[#1C1917] truncate block">
                    {personalInfo.nickname || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-[#78716C] block">জন্মদিন</span>
                  <span className="font-medium text-[#1C1917] truncate block">
                    {personalInfo.birthDate || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-[#78716C] block">বর্তমান ঠিকানা</span>
                  <span className="font-medium text-[#1C1917] truncate block">
                    {personalInfo.presentAddress || '—'}
                  </span>
                </div>
              </div>

              <span className="font-mono-tabular text-[11px] text-[#78716C]">
                বাবা-মা, ভাই-বোন ও স্থায়ী ঠিকানা →
              </span>
            </button>
          )}

          {/* Education */}
          {vis.education !== false && (
            <button
              type="button"
              onClick={() => onOpenWidget('education')}
              className="bento-card bento-card-interactive md:col-span-3 p-5 text-left flex flex-col justify-between min-h-[190px] bg-[#ff8200]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <GraduationCap className="w-4 h-4 text-white shrink-0" />
                  <div>
                    <h3 className="font-['Hind_Siliguri'] text-xl font-bold text-white">
                      শিক্ষাগত যোগ্যতা
                    </h3>
                    <p className="font-mono-tabular text-[11px] font-bold text-[#0015ff]">
                      ACADEMIC LEDGER
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#78716C] shrink-0" />
              </div>

              <div className="space-y-2 my-3">
                {educationItems.slice(0, 2).map((edu) => (
                  <div
                    key={edu.id}
                    className="flex items-baseline justify-between gap-3 border-b border-[rgba(28,25,23,0.1)] pb-1.5 last:border-b-0 last:pb-0"
                  >
                    <p className="text-xs sm:text-sm font-medium text-[#1C1917] truncate">
                      {edu.title}
                    </p>
                    <span className="font-mono-tabular text-xs font-semibold text-[#1C1917] shrink-0">
                      {edu.metaSecondary || edu.metaPrimary}
                    </span>
                  </div>
                ))}
              </div>

              <span className="font-mono-tabular text-[11px] text-[#78716C]">
                {educationItems.length}টি ডিগ্রি · সম্পূর্ণ বিবরণ →
              </span>
            </button>
          )}

          {/* Projects & Works */}
          {vis.projects !== false && (
            <button
              type="button"
              onClick={() => onOpenWidget('projects')}
              className="bento-card bento-card-interactive md:col-span-4 p-5 text-left flex flex-col justify-between min-h-[240px] bg-[#301f1f]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <FolderKanban className="w-4 h-4 accent-text shrink-0" />
                  <div>
                    <h3 className="font-['Hind_Siliguri'] text-xl font-bold text-white">
                      প্রজেক্ট ও কাজসমূহ
                    </h3>
                    <p className="font-mono-tabular text-[11px] font-bold text-[#ffff00]">
                      PROJECTS · ALL / PHOTOS / VIDEOS / OTHERS
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#78716C] shrink-0" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-3">
                {projectItems.slice(0, 2).map((proj) => (
                  <div
                    key={proj.id}
                    className="border border-[rgba(28,25,23,0.12)] bg-[#FAF8F5] p-2.5"
                  >
                    <div className="aspect-[16/9] bg-[#E5E0D8] overflow-hidden mb-2">
                      <SafeFolioImg
                        src={proj.imageUrl}
                        alt={proj.title}
                        fallback={<Briefcase className="w-5 h-5" />}
                      />
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-[#1C1917] truncate">
                      {proj.title}
                    </p>
                    <p className="font-mono-tabular text-[11px] text-[#78716C] truncate mt-0.5">
                      {[proj.metaSecondary, proj.metaPrimary].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                ))}
              </div>

              <span className="font-mono-tabular text-[11px] text-[#78716C]">
                মোট {projectItems.length}টি প্রজেক্ট · ফিল্টার ও ভিডিও দেখুন →
              </span>
            </button>
          )}

          {/* CV */}
          {vis.cv !== false && (
            <button
              type="button"
              onClick={() => onOpenWidget('cv')}
              className="bento-card bento-card-interactive md:col-span-2 p-5 text-left flex flex-col justify-between min-h-[240px] bg-[#3b874b] text-[#ffb314]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <FileText className="w-4 h-4 accent-text shrink-0 [&>path:nth-of-type(5)]:text-[#19ff08] [&>path:nth-of-type(5)]:bg-[#4fee47]" />
                  <div>
                    <h3 className="font-['Hind_Siliguri'] text-xl font-bold text-white">
                      জীবনবৃত্তান্ত (CV)
                    </h3>
                    <p className="font-mono-tabular text-[11px] font-bold text-[#ffea00]">
                      CURRICULUM VITAE · PDF
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#78716C] shrink-0" />
              </div>

              <div className="my-3 space-y-1.5">
                <p className="text-sm font-semibold text-[#baff00] line-clamp-2">{cv.title}</p>
                <p className="text-xs text-[#23ff00] line-clamp-3 leading-relaxed">{cv.summary}</p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[rgba(28,25,23,0.1)] font-mono-tabular text-[11px] text-[#78716C]">
                <span>PDF প্রিভিউ ও ডাউনলোড</span>
                <span>{cv.updatedLabel || 'READY'}</span>
              </div>
            </button>
          )}

          {/* Achievements */}
          {vis.achievements !== false && (
            <button
              type="button"
              onClick={() => onOpenWidget('achievements')}
              className="bento-card bento-card-interactive md:col-span-3 p-5 text-left flex flex-col justify-between min-h-[190px] bg-[#fdc7c7]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Award className="w-4 h-4 accent-text shrink-0" />
                  <div>
                    <h3 className="font-['Hind_Siliguri'] text-xl font-bold text-[#1C1917]">
                      অর্জন ও সনদ
                    </h3>
                    <p className="font-mono-tabular text-[11px] text-[#78716C]">
                      ACHIEVEMENTS &amp; CERTIFICATES
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#78716C] shrink-0" />
              </div>

              <div className="flex items-center gap-3 my-3">
                {achievementItems[0]?.imageUrl && (
                  <div className="w-20 h-14 overflow-hidden border border-[rgba(28,25,23,0.14)] shrink-0">
                    <SafeFolioImg
                      src={achievementItems[0].imageUrl}
                      alt={achievementItems[0].title}
                      fallback={<Award className="w-4 h-4" />}
                    />
                  </div>
                )}
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm font-medium text-[#1C1917] line-clamp-2">
                    {achievementItems[0]?.title || 'অর্জন ও সনদপত্র'}
                  </p>
                  <p className="font-mono-tabular text-[11px] text-[#78716C] truncate">
                    {achievementItems[0]?.subtitle}
                  </p>
                </div>
              </div>

              <span className="font-mono-tabular text-[11px] text-[#78716C]">
                মোট {achievementItems.length}টি সনদ ও সম্মাননা →
              </span>
            </button>
          )}

          {/* Moments Gallery */}
          {vis.gallery !== false && (
            <div className="bento-card bento-card-interactive md:col-span-3 p-5 flex flex-col justify-between min-h-[190px] bg-[#dfebab]">
              <div className="flex items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onOpenWidget('gallery')}
                  className="flex items-center gap-2.5 text-left"
                >
                  <ImageIcon className="w-4 h-4 accent-text shrink-0" />
                  <div>
                    <h3 className="font-['Hind_Siliguri'] text-xl font-bold text-[#1C1917]">
                      স্মৃতির গ্যালারি
                    </h3>
                    <p className="font-mono-tabular text-[11px] text-[#78716C]">
                      MOMENTS GALLERY · LIGHTBOX
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenWidget('gallery')}
                  className="p-1 text-[#78716C] hover:text-[#1C1917]"
                  aria-label="সব ছবি দেখুন"
                >
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 my-3">
                {galleryItems.slice(0, 3).map((gal, idx) => (
                  <button
                    key={gal.id}
                    type="button"
                    onClick={() => onOpenLightbox(idx)}
                    className="aspect-[4/3] overflow-hidden bg-[#E5E0D8] border border-[rgba(28,25,23,0.12)] hover:opacity-90"
                    aria-label={gal.title}
                  >
                    <SafeFolioImg
                      src={gal.imageUrl}
                      alt={gal.title}
                      fallback={<ImageIcon className="w-4 h-4" />}
                    />
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onOpenWidget('gallery')}
                className="font-mono-tabular text-[11px] text-[#78716C] hover:text-[#1C1917] text-left"
              >
                {galleryItems.length}টি মুহূর্ত · পূর্ণ পর্দায় দেখুন →
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Lifestyle & Tastes Matrix */}
      {lifestyleDefs.length > 0 && (
        <section
          id="lifestyle"
          className="p-6 sm:p-8 lg:p-10 border-t border-[rgba(28,25,23,0.12)] bg-[#000ac3] space-y-6"
        >
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[rgba(28,25,23,0.12)] pb-4">
            <div>
              <span className="font-mono-tabular text-[11px] tracking-[0.15em] uppercase text-white block">
                Plate 04 / Tastes &amp; Inspiration
              </span>
              <h2 className="font-['Hind_Siliguri'] text-2xl sm:text-3xl font-bold text-[#f7ff00] mt-0.5">
                পছন্দ, স্বপ্ন ও জীবনধারা
              </h2>
            </div>
            <p className="font-mono-tabular text-xs text-[#78716C]">
              {lifestyleDefs.length}টি ব্যক্তিগত বিভাগ
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            {lifestyleDefs.map((def) => {
              const catItems = byCategory(def.key as LifestyleCategory);
              const first = catItems[0];
              const cardBgMap: Record<LifestyleCategory, string> = {
                dream: 'bg-[#b3c2e8]',
                movie: 'bg-[#ff8989]',
                anime: 'bg-[#f2ffa9]',
                color: 'bg-[#ffc161]',
                drama: 'bg-[#eaff31]',
                food: 'bg-[#53ff9c]',
                travel: 'bg-[#ff7a7a]',
                celebrity: 'bg-[#f2fea6]',
                loving_person: 'bg-[#ffc185]',
                know_me: 'bg-[#fdff29]',
              };
              const titleClassMap: Partial<Record<LifestyleCategory, string>> = {
                dream: "font-bold font-['Hind_Siliguri'] text-[#ff5500]",
                movie: "font-['Hind_Siliguri'] text-[#1C1917]",
                anime: "font-['Hind_Siliguri'] text-[#1C1917]",
                food: "font-['Hind_Siliguri'] text-[#1C1917]",
                travel: "font-['Hind_Siliguri'] text-[#1C1917]",
                celebrity: "font-['Hind_Siliguri'] text-[#1C1917]",
                loving_person: "font-['Hind_Siliguri'] text-[#1C1917]",
                know_me: "font-['Hind_Siliguri'] text-[#1C1917]",
              };
              return (
                <button
                  key={def.key}
                  type="button"
                  onClick={() => onOpenWidget(def.key)}
                  className={`bento-card bento-card-interactive p-4 text-left flex flex-col justify-between min-h-[142px] ${
                    cardBgMap[def.key as LifestyleCategory] || ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="accent-text">
                      {LIFESTYLE_ICON_MAP[def.key as LifestyleCategory]}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#78716C] shrink-0" />
                  </div>

                  <div className="space-y-1 my-2.5">
                    <h3
                      className={`text-sm leading-snug ${
                        titleClassMap[def.key as LifestyleCategory] ||
                        'font-semibold text-[#1C1917]'
                      }`}
                    >
                      {def.titleBn}
                    </h3>
                    {def.key === 'color' && catItems.length > 0 ? (
                      <div className="flex items-center gap-1.5 pt-0.5">
                        {catItems.slice(0, 4).map((c) => (
                          <span
                            key={c.id}
                            className="w-4 h-4 rounded-[2px] border border-[rgba(28,25,23,0.2)]"
                            style={{ backgroundColor: c.colorHex || '#1C1917' }}
                            title={c.title}
                          />
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[#78716C] line-clamp-2">
                        {first ? first.title : def.subtitleBn}
                      </p>
                    )}
                  </div>

                  <p className="font-mono-tabular text-[10px] text-[#78716C]">
                    {catItems.length} ENTRIES
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

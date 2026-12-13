import { useState } from 'react';
import {
  Download,
  ExternalLink,
  FileText,
  Play,
  ZoomIn,
} from 'lucide-react';
import { getDemoCvPdfUrl, getSafeHref } from '../lib/security';
import {
  PortfolioBundle,
  PortfolioItem,
  WIDGET_DEFINITIONS,
  WidgetKey,
} from '../types/portfolio';
import { ResponsiveModal } from './ResponsiveModal';

interface WidgetDetailModalProps {
  activeWidget: WidgetKey | null;
  bundle: PortfolioBundle;
  onClose: () => void;
  onOpenLightbox: (images: { id: string; title: string; subtitle?: string; description?: string; imageUrl: string; metaPrimary?: string }[], index: number) => void;
}

export function WidgetDetailModal({
  activeWidget,
  bundle,
  onClose,
  onOpenLightbox,
}: WidgetDetailModalProps) {
  const [projectFilter, setProjectFilter] = useState<'all' | 'photo' | 'video' | 'other'>('all');

  if (!activeWidget) return null;
  const def = WIDGET_DEFINITIONS.find((d) => d.key === activeWidget);
  const title = def ? def.titleBn : 'বিস্তারিত';
  const subtitle = def ? `${def.titleEn} · ${def.subtitleBn}` : undefined;

  const itemsFor = (cat: PortfolioItem['category']) =>
    bundle.items.filter((i) => i.category === cat && i.isPublic);

  return (
    <ResponsiveModal
      isOpen={Boolean(activeWidget)}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      maxWidthClass={activeWidget === 'cv' || activeWidget === 'projects' ? 'max-w-4xl' : 'max-w-3xl'}
    >
      {/* 1. Personal Information */}
      {activeWidget === 'personalInfo' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { label: 'পূর্ণ নাম', value: bundle.personalInfo.fullName },
            { label: 'ডাকনাম', value: bundle.personalInfo.nickname },
            { label: 'পিতার নাম', value: bundle.personalInfo.fatherName },
            { label: 'মাতার নাম', value: bundle.personalInfo.motherName },
            { label: 'জন্মতারিখ', value: bundle.personalInfo.birthDate },
            { label: 'ভাই-বোন', value: bundle.personalInfo.siblings },
            { label: 'ভাষা দক্ষতা', value: bundle.personalInfo.languages },
            { label: 'বর্তমান ঠিকানা', value: bundle.personalInfo.presentAddress },
            { label: 'স্থায়ী ঠিকানা', value: bundle.personalInfo.permanentAddress },
          ].map((row) => (
            <div key={row.label} className="p-4 rounded-xl bg-zinc-50 border border-zinc-100 space-y-1">
              <span className="text-xs text-zinc-500 block">{row.label}</span>
              <span className="text-sm font-medium text-zinc-900 block">
                {row.value || 'তথ্য যুক্ত করা হয়নি'}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* 2. Education */}
      {activeWidget === 'education' && (
        <div className="space-y-4">
          {itemsFor('education').length === 0 ? (
            <EmptyWidgetState text="এখনও কোনো শিক্ষাগত তথ্য যুক্ত করা হয়নি।" />
          ) : (
            itemsFor('education').map((edu) => (
              <div
                key={edu.id}
                className="p-5 rounded-xl border border-zinc-200 bg-white space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-zinc-900">{edu.title}</h3>
                    <p className="text-sm text-zinc-600">{edu.subtitle}</p>
                  </div>
                  {edu.metaSecondary && (
                    <span className="text-sm font-mono-tabular font-semibold accent-text">
                      {edu.metaSecondary}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 font-mono-tabular">
                  {edu.metaPrimary && <span>বছর: {edu.metaPrimary}</span>}
                  {edu.metaTertiary && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>বোর্ড/ধরণ: {edu.metaTertiary}</span>
                    </>
                  )}
                  {edu.metaQuaternary && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>গ্রুপ: {edu.metaQuaternary}</span>
                    </>
                  )}
                </div>
                {edu.description && (
                  <p className="text-sm text-zinc-600 leading-relaxed pt-1">{edu.description}</p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* 3. Achievements */}
      {activeWidget === 'achievements' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {itemsFor('achievement').length === 0 ? (
            <div className="sm:col-span-2">
              <EmptyWidgetState text="এখনও কোনো অর্জন বা সনদ যুক্ত করা হয়নি।" />
            </div>
          ) : (
            itemsFor('achievement').map((ach, idx, arr) => {
              const safeImg = getSafeHref(ach.imageUrl);
              return (
                <div
                  key={ach.id}
                  className="rounded-xl border border-zinc-200 bg-white overflow-hidden flex flex-col"
                >
                  {safeImg && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenLightbox(
                          arr
                            .filter((a) => getSafeHref(a.imageUrl))
                            .map((a) => ({
                              id: a.id,
                              title: a.title,
                              subtitle: a.subtitle,
                              description: a.description,
                              imageUrl: a.imageUrl!,
                              metaPrimary: a.metaPrimary,
                            })),
                          idx
                        )
                      }
                      className="relative aspect-[4/3] bg-zinc-100 overflow-hidden group"
                    >
                      <img
                        src={safeImg}
                        alt={ach.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-2.5 right-2.5 px-2.5 py-1.5 rounded-lg bg-zinc-900/75 text-white text-xs inline-flex items-center gap-1 opacity-90 group-hover:opacity-100">
                        <ZoomIn className="w-3.5 h-3.5" />
                        জুম করুন
                      </span>
                    </button>
                  )}
                  <div className="p-4 space-y-1.5 flex-1">
                    <h3 className="text-base font-semibold text-zinc-900">{ach.title}</h3>
                    {ach.subtitle && <p className="text-xs text-zinc-500">{ach.subtitle}</p>}
                    {ach.description && (
                      <p className="text-sm text-zinc-600 leading-relaxed pt-1">{ach.description}</p>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 4. Projects & Works with Filter Tabs */}
      {activeWidget === 'projects' && (
        <ProjectsDetailView
          projects={itemsFor('project')}
          filter={projectFilter}
          onChangeFilter={setProjectFilter}
          onOpenLightbox={onOpenLightbox}
        />
      )}

      {/* 5. CV Preview, Open & Download */}
      {activeWidget === 'cv' && <CvDetailView cv={bundle.cv} />}

      {/* 6. Moments Gallery */}
      {activeWidget === 'gallery' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {itemsFor('gallery').length === 0 ? (
            <div className="col-span-full">
              <EmptyWidgetState text="গ্যালারিতে কোনো ছবি যুক্ত করা হয়নি।" />
            </div>
          ) : (
            itemsFor('gallery').map((gal, idx, arr) => {
              const safeImg = getSafeHref(gal.imageUrl);
              return (
                <button
                  key={gal.id}
                  type="button"
                  onClick={() => {
                    const valid = arr.filter((g) => getSafeHref(g.imageUrl));
                    const mappedIdx = valid.findIndex((g) => g.id === gal.id);
                    onOpenLightbox(
                      valid.map((g) => ({
                        id: g.id,
                        title: g.title,
                        subtitle: g.subtitle,
                        description: g.description,
                        imageUrl: g.imageUrl!,
                        metaPrimary: g.metaPrimary,
                      })),
                      mappedIdx >= 0 ? mappedIdx : 0
                    );
                  }}
                  className="rounded-xl border border-zinc-200 overflow-hidden bg-white text-left hover:border-zinc-300 transition-colors"
                >
                  <div className="aspect-[4/3] bg-zinc-100 overflow-hidden">
                    {safeImg ? (
                      <img
                        src={safeImg}
                        alt={gal.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-zinc-400 text-xs">
                        ছবি নেই
                      </div>
                    )}
                  </div>
                  <div className="p-3.5 space-y-0.5">
                    <p className="text-sm font-medium text-zinc-900 truncate">{gal.title}</p>
                    <p className="text-xs text-zinc-500 truncate">
                      {[gal.subtitle, gal.metaPrimary].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      )}

      {/* 7. Lifestyle & Favorites (10 categories) */}
      {def && def.group === 'lifestyle' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {itemsFor(def.key as PortfolioItem['category']).length === 0 ? (
            <div className="sm:col-span-2">
              <EmptyWidgetState text={`${def.titleBn} বিভাগে এখনও কোনো তথ্য যুক্ত করা হয়নি।`} />
            </div>
          ) : (
            itemsFor(def.key as PortfolioItem['category']).map((item) => {
              const safeImg = getSafeHref(item.imageUrl);
              const safeLink = getSafeHref(item.externalUrl);
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-zinc-200 bg-white overflow-hidden flex flex-col"
                >
                  {def.key === 'color' && item.colorHex && (
                    <div
                      className="h-24 w-full border-b border-zinc-100 flex items-end justify-end p-3"
                      style={{ backgroundColor: item.colorHex }}
                    >
                      <span className="px-2 py-0.5 rounded bg-white/90 text-zinc-900 text-xs font-mono-tabular">
                        {item.colorHex}
                      </span>
                    </div>
                  )}
                  {safeImg && (
                    <div className="aspect-[16/10] bg-zinc-100 overflow-hidden">
                      <img
                        src={safeImg}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="p-4 space-y-1.5 flex-1 flex flex-col justify-between">
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-base font-semibold text-zinc-900">{item.title}</h3>
                        {item.metaPrimary && def.key !== 'color' && (
                          <span className="text-xs text-zinc-500 shrink-0">{item.metaPrimary}</span>
                        )}
                      </div>
                      {item.subtitle && <p className="text-xs text-zinc-500">{item.subtitle}</p>}
                      {item.description && (
                        <p className="text-sm text-zinc-600 leading-relaxed pt-1">
                          {item.description}
                        </p>
                      )}
                    </div>
                    {safeLink && (
                      <a
                        href={safeLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium accent-text pt-2 hover:underline"
                      >
                        বিস্তারিত লিংক <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </ResponsiveModal>
  );
}

function ProjectsDetailView({
  projects,
  filter,
  onChangeFilter,
  onOpenLightbox,
}: {
  projects: PortfolioItem[];
  filter: 'all' | 'photo' | 'video' | 'other';
  onChangeFilter: (f: 'all' | 'photo' | 'video' | 'other') => void;
  onOpenLightbox: WidgetDetailModalProps['onOpenLightbox'];
}) {
  const filtered = projects.filter((p) => {
    if (filter === 'all') return true;
    return (p.mediaType || 'other') === filter;
  });

  const tabs: { id: 'all' | 'photo' | 'video' | 'other'; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'photo', label: 'Photos' },
    { id: 'video', label: 'Videos' },
    { id: 'other', label: 'Others' },
  ];

  return (
    <div className="space-y-5">
      <div className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-xl">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChangeFilter(tab.id)}
            className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              filter === tab.id
                ? 'bg-white text-zinc-900 shadow-sm'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyWidgetState text="এই ফিল্টারে কোনো প্রজেক্ট পাওয়া যায়নি।" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filtered.map((proj) => {
            const safeImg = getSafeHref(proj.imageUrl);
            const safeVid = getSafeHref(proj.videoUrl);
            const safeLink = getSafeHref(proj.externalUrl);
            const isDirectVideo =
              safeVid && (safeVid.endsWith('.mp4') || safeVid.endsWith('.webm') || safeVid.includes('firebasestorage'));

            return (
              <div
                key={proj.id}
                className="rounded-xl border border-zinc-200 bg-white overflow-hidden flex flex-col"
              >
                {safeVid ? (
                  <div className="aspect-video bg-zinc-950">
                    {isDirectVideo ? (
                      <video
                        src={safeVid}
                        controls
                        className="w-full h-full object-contain"
                        preload="metadata"
                      />
                    ) : (
                      <iframe
                        src={safeVid}
                        title={proj.title}
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    )}
                  </div>
                ) : safeImg ? (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenLightbox(
                        [
                          {
                            id: proj.id,
                            title: proj.title,
                            subtitle: proj.subtitle,
                            description: proj.description,
                            imageUrl: safeImg,
                            metaPrimary: proj.metaPrimary,
                          },
                        ],
                        0
                      )
                    }
                    className="aspect-video bg-zinc-100 overflow-hidden relative group"
                  >
                    <img
                      src={safeImg}
                      alt={proj.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-2 right-2 px-2 py-1 rounded-lg bg-zinc-900/75 text-white text-[11px] inline-flex items-center gap-1 opacity-90 group-hover:opacity-100">
                      <ZoomIn className="w-3 h-3" /> দেখুন
                    </span>
                  </button>
                ) : (
                  <div className="aspect-video bg-zinc-50 border-b border-zinc-100 flex items-center justify-center text-zinc-400">
                    {proj.mediaType === 'video' ? (
                      <Play className="w-8 h-8" />
                    ) : (
                      <FileText className="w-8 h-8" />
                    )}
                  </div>
                )}

                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-zinc-500 font-mono-tabular">
                      <span>{proj.metaPrimary || 'Project'}</span>
                      {proj.metaSecondary && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{proj.metaSecondary}</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-base font-semibold text-zinc-900">{proj.title}</h3>
                    {proj.subtitle && <p className="text-xs text-zinc-500">{proj.subtitle}</p>}
                    {proj.description && (
                      <p className="text-sm text-zinc-600 leading-relaxed pt-1">
                        {proj.description}
                      </p>
                    )}
                  </div>

                  {safeLink && (
                    <a
                      href={safeLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium accent-text hover:underline pt-1"
                    >
                      প্রজেক্ট ভিজিট করুন <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function CvDetailView({ cv }: { cv: PortfolioBundle['cv'] }) {
  const effectiveUrl = getSafeHref(cv.fileUrl) || getDemoCvPdfUrl();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-zinc-50 border border-zinc-200">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-zinc-900 truncate">{cv.title}</p>
          <p className="text-xs text-zinc-500 mt-0.5">
            {cv.fileName || 'Curriculum_Vitae.pdf'} · সর্বশেষ হালনাগাদ: {cv.updatedLabel || 'সাম্প্রতিক'}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={effectiveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-zinc-200 bg-white text-zinc-800 text-xs sm:text-sm font-medium hover:bg-zinc-50 transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            ওপেন করুন
          </a>
          <a
            href={effectiveUrl}
            download={cv.fileName || 'CV.pdf'}
            className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl accent-bg text-xs sm:text-sm font-medium hover:opacity-90 transition-opacity"
          >
            <Download className="w-4 h-4" />
            ডাউনলোড PDF
          </a>
        </div>
      </div>

      {cv.summary && <p className="text-sm text-zinc-600 leading-relaxed">{cv.summary}</p>}

      <div className="rounded-xl border border-zinc-200 overflow-hidden bg-zinc-100 h-[440px] sm:h-[540px]">
        <iframe
          src={effectiveUrl}
          title={cv.title}
          className="w-full h-full bg-white"
        />
      </div>
    </div>
  );
}

function EmptyWidgetState({ text }: { text: string }) {
  return (
    <div className="py-10 px-6 rounded-xl border border-dashed border-zinc-200 text-center text-sm text-zinc-500">
      {text}
    </div>
  );
}

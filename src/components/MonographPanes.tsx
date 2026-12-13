import { FormEvent, useState } from 'react';
import {
  ArrowUpRight,
  Award,
  Briefcase,
  Calendar,
  CheckCircle2,
  Facebook,
  FileText,
  Instagram,
  Loader2,
  MessageCircle,
  Phone,
} from 'lucide-react';
import {
  getRateLimitStatus,
  getSafeHref,
  getSafeTelHref,
  getSafeWhatsAppHref,
  recordFailedAttempt,
  sanitizeText,
} from '../lib/security';
import { submitAppointmentBooking } from '../services/portfolioService';
import {
  FIELD_LIMITS,
  LifestyleCategory,
  PortfolioBundle,
  PortfolioItem,
  WIDGET_DEFINITIONS,
  WidgetKey,
} from '../types/portfolio';
import { DigitalClock } from './DigitalClock';
import { FilmstripStrip } from './FilmstripStrip';

interface MonographPaneProps {
  bundle: PortfolioBundle;
  onOpenWidget: (key: WidgetKey) => void;
  onOpenFilmstripLightbox: (startIndex: number) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

function MonographProjectThumb({ src, alt }: { src?: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  const safe = getSafeHref(src);

  if (!safe || failed) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#E5E0D8] text-[#78716C]">
        <Briefcase className="w-5 h-5" />
      </div>
    );
  }

  return (
    <img
      src={safe}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
    />
  );
}

export function MonographCenterPane({
  bundle,
  onOpenWidget,
  onOpenFilmstripLightbox,
  onNotify,
}: MonographPaneProps) {
  const { settings, items } = bundle;
  const vis = settings.widgetVisibility;

  const projectItems = items.filter((i) => i.category === 'project' && i.isPublic);
  const featuredProjects = projectItems.slice(0, 2);

  const telHref = getSafeTelHref(settings.phone);
  const waHref = getSafeWhatsAppHref(settings.whatsapp || settings.phone);
  const fbHref = getSafeHref(settings.facebook);
  const igHref = getSafeHref(settings.instagram);

  return (
    <section
      aria-label="সময়, ফিল্মস্ট্রিপ ও নির্বাচিত কাজ"
      className="bg-[#f3e6b2] p-6 sm:p-8 flex flex-col justify-between gap-6 border-b lg:border-b-0 lg:border-r border-[rgba(28,25,23,0.12)] min-w-0"
    >
      <div className="space-y-6">
        <DigitalClock />

        {vis.filmstrip !== false && (
          <FilmstripStrip items={items} onOpenLightbox={onOpenFilmstripLightbox} />
        )}

        {vis.projects !== false && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono-tabular text-[11px] tracking-[0.15em] uppercase accent-text">
                Plate 02 / Selected Works ({projectItems.length})
              </span>
              <button
                type="button"
                onClick={() => onOpenWidget('projects')}
                className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#1C1917] hover:text-[var(--accent-color)] inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
              >
                <span>সব কাজ দেখুন</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {featuredProjects.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {featuredProjects.map((proj: PortfolioItem, idx: number) => (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => onOpenWidget('projects')}
                    className={`group border border-[rgba(28,25,23,0.12)] ${
                      idx === 0 ? 'bg-[#ff9100]' : idx === 1 ? 'bg-[#ff800f]' : 'bg-white'
                    } hover:border-[rgba(28,25,23,0.35)] transition-colors p-2.5 text-left rounded-[2px]`}
                  >
                    <div className="aspect-[16/10] bg-[#E5E0D8] overflow-hidden mb-2.5 border border-[rgba(28,25,23,0.08)]">
                      <MonographProjectThumb src={proj.imageUrl} alt={proj.title} />
                    </div>
                    <h3 className="text-sm font-semibold text-[#1C1917] truncate">
                      {proj.title}
                    </h3>
                    <p className="font-mono-tabular text-[11px] text-[#78716C] truncate mt-0.5">
                      {[proj.metaSecondary, proj.metaPrimary].filter(Boolean).join(' · ') ||
                        proj.subtitle}
                    </p>
                  </button>
                ))}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onOpenWidget('projects')}
                className="w-full border border-[rgba(28,25,23,0.12)] bg-white p-4 text-left text-xs text-[#78716C] hover:border-[rgba(28,25,23,0.35)]"
              >
                প্রজেক্ট তালিকা দেখতে ক্লিক করুন →
              </button>
            )}
          </div>
        )}
      </div>

      {/* Quick Contact Bar */}
      <div className="pt-4 border-t border-[rgba(28,25,23,0.12)] grid grid-cols-2 sm:grid-cols-4 gap-2">
        <a
          href={telHref || '#contact'}
          aria-disabled={!telHref}
          onClick={(e) => {
            if (!telHref) {
              e.preventDefault();
              onNotify('info', 'ফোন নম্বর এখনও কনফিগার করা হয়নি।');
            }
          }}
          className="border border-[rgba(28,25,23,0.12)] bg-[#7293fa] hover:border-[#1C1917] px-3 py-2.5 rounded-[2px] flex items-center justify-center gap-1.5 font-mono-tabular text-[11px] text-[#1C1917] transition-colors whitespace-nowrap"
        >
          <Phone className="w-3.5 h-3.5 accent-text shrink-0" />
          <span className="text-white font-bold">Call Now</span>
        </a>

        <a
          href={waHref || '#contact'}
          target={waHref ? '_blank' : undefined}
          rel={waHref ? 'noopener noreferrer' : undefined}
          onClick={(e) => {
            if (!waHref) {
              e.preventDefault();
              onNotify('info', 'WhatsApp নম্বর এখনও যুক্ত করা হয়নি।');
            }
          }}
          className="border border-[rgba(28,25,23,0.12)] bg-[#00c10a] hover:border-[#1C1917] px-3 py-2.5 rounded-[2px] flex items-center justify-center gap-1.5 font-mono-tabular text-[11px] text-[#1C1917] transition-colors whitespace-nowrap"
        >
          <MessageCircle className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
          <span className="text-white font-bold">WhatsApp</span>
        </a>

        <a
          href={fbHref || '#contact'}
          target={fbHref ? '_blank' : undefined}
          rel={fbHref ? 'noopener noreferrer' : undefined}
          onClick={(e) => {
            if (!fbHref) {
              e.preventDefault();
              onNotify('info', 'Facebook প্রোফাইল লিংক যুক্ত নেই।');
            }
          }}
          className="border border-[rgba(28,25,23,0.12)] bg-[#0c79f5] hover:border-[#1C1917] px-3 py-2.5 rounded-[2px] flex items-center justify-center gap-1.5 font-mono-tabular text-[11px] text-[#1C1917] transition-colors whitespace-nowrap"
        >
          <Facebook className="w-3.5 h-3.5 text-white shrink-0 [&>path:first-of-type]:text-white [&>path:first-of-type]:bg-[#e8e8e8]" />
          <span className="text-white font-bold">Facebook</span>
        </a>

        <a
          href={igHref || '#contact'}
          target={igHref ? '_blank' : undefined}
          rel={igHref ? 'noopener noreferrer' : undefined}
          onClick={(e) => {
            if (!igHref) {
              e.preventDefault();
              onNotify('info', 'Instagram প্রোফাইল লিংক যুক্ত নেই।');
            }
          }}
          className="border border-[rgba(28,25,23,0.12)] bg-[#f50072] hover:border-[#1C1917] px-3 py-2.5 rounded-[2px] flex items-center justify-center gap-1.5 font-mono-tabular text-[11px] text-white transition-colors whitespace-nowrap"
        >
          <Instagram className="w-3.5 h-3.5 text-white shrink-0" />
          <span>Instagram</span>
        </a>
      </div>
    </section>
  );
}

export function MonographRightPane({
  bundle,
  onOpenWidget,
  onNotify,
}: Omit<MonographPaneProps, 'onOpenFilmstripLightbox'>) {
  const { settings, items, cv } = bundle;
  const vis = settings.widgetVisibility;

  const educationItems = items.filter((i) => i.category === 'education' && i.isPublic);
  const achievementItems = items.filter((i) => i.category === 'achievement' && i.isPublic);

  const quickLifestyle = WIDGET_DEFINITIONS.filter(
    (d) => d.group === 'lifestyle' && vis[d.key] !== false
  ).slice(0, 4);

  // Compact Consultation Dispatch state
  const [apptName, setApptName] = useState('');
  const [apptContact, setApptContact] = useState('');
  const [apptDate, setApptDate] = useState('');
  const [apptTime, setApptTime] = useState(settings.appointmentSlots[0] || 'সন্ধ্যা ০৭:৩০');
  const [apptSubject, setApptSubject] = useState('');
  const [apptTrap, setApptTrap] = useState('');
  const [apptLoading, setApptLoading] = useState(false);
  const [apptSuccess, setApptSuccess] = useState(false);
  const [apptError, setApptError] = useState('');

  const todayIso = new Date().toISOString().split('T')[0];

  const handleDispatchSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setApptError('');
    setApptSuccess(false);
    if (apptTrap) return;

    const rl = getRateLimitStatus('visitor_appt');
    if (rl.isLocked) {
      setApptError(`অনুগ্রহ করে ${rl.remainingSec} সেকেন্ড পর চেষ্টা করুন।`);
      return;
    }

    const name = sanitizeText(apptName, FIELD_LIMITS.visitorName);
    const contact = sanitizeText(apptContact, FIELD_LIMITS.visitorContact);
    const subject = sanitizeText(apptSubject, FIELD_LIMITS.appointmentSubject);
    const time = sanitizeText(apptTime, 30);

    if (name.length < 2) {
      setApptError('সঠিক নাম লিখুন।');
      return;
    }
    if (contact.length < 3) {
      setApptError('ফোন নম্বর অথবা ইমেইল দিন।');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(apptDate)) {
      setApptError('সঠিক তারিখ নির্বাচন করুন।');
      return;
    }
    if (subject.length < 3) {
      setApptError('আলোচনার বিষয় লিখুন।');
      return;
    }

    setApptLoading(true);
    try {
      await submitAppointmentBooking({ name, contact, date: apptDate, time, subject });
      recordFailedAttempt('visitor_appt', 3, 45000);
      setApptSuccess(true);
      setApptName('');
      setApptContact('');
      setApptDate('');
      setApptSubject('');
      onNotify('success', 'আপনার অ্যাপয়েন্টমেন্ট অনুরোধ পাঠানো হয়েছে।');
    } catch {
      setApptError('অনুরোধ সংরক্ষণ করা যায়নি।');
      onNotify('error', 'অ্যাপয়েন্টমেন্ট পাঠানো যায়নি।');
    } finally {
      setApptLoading(false);
    }
  };

  return (
    <aside
      aria-label="শিক্ষা, কনসালটেশন এবং জীবনধারা"
      className="bg-[#FAF8F5] p-6 sm:p-7 flex flex-col justify-between gap-6 min-w-0"
    >
      {/* Plate 03 / Academic & CV Ledger */}
      <div className="space-y-3">
        <span className="font-mono-tabular text-[11px] tracking-[0.15em] uppercase accent-text block">
          Plate 03 / Academic &amp; CV Ledger
        </span>

        <div className="border-t border-[rgba(28,25,23,0.12)] divide-y divide-[rgba(28,25,23,0.12)]">
          {vis.education !== false &&
            educationItems.slice(0, 2).map((edu) => (
              <button
                key={edu.id}
                type="button"
                onClick={() => onOpenWidget('education')}
                className="w-full py-2.5 flex items-baseline justify-between gap-3 text-left hover:bg-white/70 px-1 transition-colors"
              >
                <span className="text-xs sm:text-sm text-[#1C1917] font-medium truncate">
                  {edu.title}
                </span>
                <span className="font-mono-tabular text-xs font-semibold text-[#1C1917] shrink-0">
                  {edu.metaSecondary || edu.metaPrimary}
                </span>
              </button>
            ))}

          {vis.achievements !== false && achievementItems[0] && (
            <button
              type="button"
              onClick={() => onOpenWidget('achievements')}
              className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-white/70 px-1 transition-colors"
            >
              <span className="text-xs sm:text-sm text-[#1C1917] font-medium inline-flex items-center gap-1.5 truncate">
                <Award className="w-3.5 h-3.5 accent-text shrink-0" />
                <span className="truncate">{achievementItems[0].title}</span>
              </span>
              <span className="font-mono-tabular text-[11px] text-[#78716C] shrink-0">
                {achievementItems.length} AWARDS
              </span>
            </button>
          )}

          {vis.cv !== false && (
            <button
              type="button"
              onClick={() => onOpenWidget('cv')}
              className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-white/70 px-1 transition-colors"
            >
              <span className="text-xs sm:text-sm text-[#1C1917] font-medium inline-flex items-center gap-1.5 truncate">
                <FileText className="w-3.5 h-3.5 accent-text shrink-0" />
                <span className="truncate">{cv.title || 'Curriculum Vitae'}</span>
              </span>
              <span className="font-mono-tabular text-[11px] font-semibold text-[#ff0101] shrink-0">
                PDF READY →
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Consultation Dispatch */}
      <form
        onSubmit={handleDispatchSubmit}
        className="border border-[rgba(28,25,23,0.12)] bg-[#3d8a52] p-4 space-y-2.5 rounded-[2px]"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-mono-tabular text-[11px] tracking-[0.12em] uppercase text-[#1C1917] font-bold inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 accent-text" />
            <span className="text-[#a5ff00] font-bold font-mono">Consultation Dispatch</span>
          </h2>
          <a
            href="#contact"
            className="font-mono-tabular text-[10px] text-[#78716C] hover:text-[#1C1917]"
          >
            বার্তা পাঠান ↓
          </a>
        </div>

        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={apptTrap}
          onChange={(e) => setApptTrap(e.target.value)}
          className="hidden"
          aria-hidden="true"
        />

        <input
          id="monograph-appt-name"
          type="text"
          required
          maxLength={FIELD_LIMITS.visitorName}
          value={apptName}
          onChange={(e) => setApptName(e.target.value)}
          placeholder="আপনার নাম *"
          aria-label="আপনার নাম"
          className="w-full px-3 py-2 border border-[rgba(28,25,23,0.16)] bg-[#FAF8F5] text-xs rounded-[2px] focus:outline-none focus:border-[#1C1917]"
        />

        <input
          id="monograph-appt-contact"
          type="text"
          required
          maxLength={FIELD_LIMITS.visitorContact}
          value={apptContact}
          onChange={(e) => setApptContact(e.target.value)}
          placeholder="ফোন অথবা ইমেইল *"
          aria-label="ফোন অথবা ইমেইল"
          className="w-full px-3 py-2 border border-[rgba(28,25,23,0.16)] bg-[#FAF8F5] text-xs rounded-[2px] focus:outline-none focus:border-[#1C1917]"
        />

        <div className="grid grid-cols-2 gap-2">
          <input
            id="monograph-appt-date"
            type="date"
            required
            min={todayIso}
            value={apptDate}
            onChange={(e) => setApptDate(e.target.value)}
            aria-label="অ্যাপয়েন্টমেন্ট তারিখ"
            className="w-full px-2.5 py-2 border border-[rgba(28,25,23,0.16)] bg-[#FAF8F5] text-xs font-mono-tabular rounded-[2px] focus:outline-none focus:border-[#1C1917]"
          />
          <select
            id="monograph-appt-time"
            value={apptTime}
            onChange={(e) => setApptTime(e.target.value)}
            aria-label="অ্যাপয়েন্টমেন্ট সময়"
            className="w-full px-2.5 py-2 border border-[rgba(28,25,23,0.16)] bg-[#FAF8F5] text-xs rounded-[2px] focus:outline-none focus:border-[#1C1917]"
          >
            {(settings.appointmentSlots.length > 0
              ? settings.appointmentSlots
              : ['সকাল ১১:০০', 'বিকাল ০৪:০০', 'সন্ধ্যা ০৭:৩০', 'রাত ০৯:০০']
            ).map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
        </div>

        <input
          id="monograph-appt-subject"
          type="text"
          required
          maxLength={FIELD_LIMITS.appointmentSubject}
          value={apptSubject}
          onChange={(e) => setApptSubject(e.target.value)}
          placeholder="আলোচনার বিষয় *"
          aria-label="আলোচনার বিষয়"
          className="w-full px-3 py-2 border border-[rgba(28,25,23,0.16)] bg-[#FAF8F5] text-xs rounded-[2px] focus:outline-none focus:border-[#1C1917]"
        />

        {apptError && (
          <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 px-2.5 py-1.5">
            {apptError}
          </p>
        )}
        {apptSuccess && (
          <p className="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            অনুরোধ পাঠানো হয়েছে।
          </p>
        )}

        <button
          type="submit"
          disabled={apptLoading}
          className="btn-editorial-solid w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-[11px] uppercase tracking-wider disabled:opacity-60"
        >
          {apptLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          <span>{apptLoading ? 'পাঠানো হচ্ছে...' : 'Book Consultation'}</span>
        </button>
      </form>

      {/* Quick Tastes & Inspiration 2x2 */}
      {quickLifestyle.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-tabular text-[11px] tracking-[0.14em] uppercase text-[#78716C]">
              Tastes &amp; Inspiration
            </span>
            <a
              href="#lifestyle"
              className="font-mono-tabular text-[10px] text-[#78716C] hover:text-[#1C1917]"
            >
              সব দেখুন ↓
            </a>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {quickLifestyle.map((def) => {
              const catItems = items.filter(
                (i) => i.category === (def.key as LifestyleCategory) && i.isPublic
              );
              const first = catItems[0];
              return (
                <button
                  key={def.key}
                  type="button"
                  onClick={() => onOpenWidget(def.key)}
                  className="border border-[rgba(28,25,23,0.12)] bg-white hover:border-[#1C1917] p-2.5 text-left rounded-[2px] transition-colors"
                >
                  <span className="font-mono-tabular text-[10px] text-[#78716C] block truncate">
                    {def.titleEn}
                  </span>
                  <span className="text-xs font-semibold text-[#1C1917] block truncate mt-0.5">
                    {first ? first.title : def.titleBn}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
}

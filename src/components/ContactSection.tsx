import { FormEvent, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Facebook,
  Instagram,
  Loader2,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import {
  getRateLimitStatus,
  getSafeHref,
  getSafeTelHref,
  getSafeWhatsAppHref,
  recordFailedAttempt,
  sanitizeText,
} from '../lib/security';
import {
  submitAppointmentBooking,
  submitContactMessage,
} from '../services/portfolioService';
import { FIELD_LIMITS, PortfolioSettings } from '../types/portfolio';

interface ContactSectionProps {
  settings: PortfolioSettings;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
  compact?: boolean;
}

export function ContactSection({ settings, onNotify, compact = false }: ContactSectionProps) {
  const telHref = getSafeTelHref(settings.phone);
  const waHref = getSafeWhatsAppHref(settings.whatsapp || settings.phone);
  const fbHref = getSafeHref(settings.facebook);
  const igHref = getSafeHref(settings.instagram);

  // Appointment Form State
  const [apptName, setApptName] = useState('');
  const [apptContact, setApptContact] = useState('');
  const [apptDate, setApptDate] = useState('');
  const [apptTime, setApptTime] = useState(settings.appointmentSlots[0] || 'সন্ধ্যা ০৭:৩০');
  const [apptSubject, setApptSubject] = useState('');
  const [apptTrap, setApptTrap] = useState('');
  const [apptLoading, setApptLoading] = useState(false);
  const [apptSuccess, setApptSuccess] = useState(false);
  const [apptError, setApptError] = useState('');

  // Message Form State
  const [msgName, setMsgName] = useState('');
  const [msgContact, setMsgContact] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [msgTrap, setMsgTrap] = useState('');
  const [msgLoading, setMsgLoading] = useState(false);
  const [msgSuccess, setMsgSuccess] = useState(false);
  const [msgError, setMsgError] = useState('');

  const todayIso = new Date().toISOString().split('T')[0];

  const handleAppointmentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setApptError('');
    setApptSuccess(false);
    if (apptTrap) return;

    const rl = getRateLimitStatus('visitor_appt');
    if (rl.isLocked) {
      setApptError(`অতিরিক্ত অনুরোধ করা হয়েছে। অনুগ্রহ করে ${rl.remainingSec} সেকেন্ড পর চেষ্টা করুন।`);
      return;
    }

    const name = sanitizeText(apptName, FIELD_LIMITS.visitorName);
    const contact = sanitizeText(apptContact, FIELD_LIMITS.visitorContact);
    const subject = sanitizeText(apptSubject, FIELD_LIMITS.appointmentSubject);
    const time = sanitizeText(apptTime, 30);

    if (name.length < 2) {
      setApptError('অনুগ্রহ করে আপনার সঠিক নাম লিখুন।');
      return;
    }
    if (contact.length < 3) {
      setApptError('সঠিক ফোন নম্বর অথবা ইমেইল দিন।');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(apptDate)) {
      setApptError('অনুগ্রহ করে একটি সঠিক তারিখ নির্বাচন করুন।');
      return;
    }
    if (subject.length < 3) {
      setApptError('অ্যাপয়েন্টমেন্টের বিষয় লিখুন।');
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
      onNotify('success', 'আপনার অ্যাপয়েন্টমেন্ট অনুরোধ সফলভাবে পাঠানো হয়েছে।');
    } catch {
      setApptError('অ্যাপয়েন্টমেন্ট সংরক্ষণ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
      onNotify('error', 'অ্যাপয়েন্টমেন্ট পাঠানো যায়নি।');
    } finally {
      setApptLoading(false);
    }
  };

  const handleMessageSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMsgError('');
    setMsgSuccess(false);
    if (msgTrap) return;

    const rl = getRateLimitStatus('visitor_msg');
    if (rl.isLocked) {
      setMsgError(`অনুগ্রহ করে ${rl.remainingSec} সেকেন্ড পর আবার বার্তা পাঠান।`);
      return;
    }

    const name = sanitizeText(msgName, FIELD_LIMITS.visitorName);
    const contact = sanitizeText(msgContact, FIELD_LIMITS.visitorContact);
    const message = sanitizeText(msgBody, FIELD_LIMITS.visitorMessage);

    if (name.length < 2) {
      setMsgError('অনুগ্রহ করে আপনার নাম লিখুন।');
      return;
    }
    if (contact.length < 3) {
      setMsgError('ফোন নম্বর অথবা ইমেইল ঠিকানা দিন।');
      return;
    }
    if (message.length < 5) {
      setMsgError('বার্তা কমপক্ষে ৫ অক্ষরের হতে হবে।');
      return;
    }

    setMsgLoading(true);
    try {
      await submitContactMessage({ name, contact, message });
      recordFailedAttempt('visitor_msg', 3, 45000);
      setMsgSuccess(true);
      setMsgName('');
      setMsgContact('');
      setMsgBody('');
      onNotify('success', 'আপনার বার্তা সফলভাবে পাঠানো হয়েছে।');
    } catch {
      setMsgError('বার্তা পাঠাতে সমস্যা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।');
      onNotify('error', 'বার্তা পাঠানো যায়নি।');
    } finally {
      setMsgLoading(false);
    }
  };

  return (
    <section
      id="contact"
      className={
        compact
          ? 'space-y-4'
          : 'p-6 sm:p-8 lg:p-10 border-t border-[rgba(28,25,23,0.12)] bg-[#FAF8F5] space-y-6'
      }
    >
      {!compact && (
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[rgba(28,25,23,0.12)] pb-4">
          <div>
            <span className="font-mono-tabular text-[11px] tracking-[0.15em] uppercase accent-text block">
              Plate 05 / Consultation &amp; Correspondence
            </span>
            <h2 className="font-['Hind_Siliguri'] text-2xl sm:text-3xl font-bold text-[#1C1917] mt-0.5">
              যোগাযোগ ও অ্যাপয়েন্টমেন্ট
            </h2>
          </div>
          <p className="font-mono-tabular text-xs text-[#78716C]">
            DIRECT DISPATCH TO ADMIN INBOX
          </p>
        </div>
      )}

      {/* Quick Contact Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <a
          href={telHref || '#contact'}
          aria-disabled={!telHref}
          onClick={(e) => {
            if (!telHref) {
              e.preventDefault();
              onNotify('info', 'ফোন নম্বর এখনও কনফিগার করা হয়নি।');
            }
          }}
          className="bento-card bento-card-interactive p-3.5 flex items-center gap-3 bg-[#ebff42]"
        >
          <Phone className="w-4 h-4 accent-text shrink-0" />
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-semibold text-[#1C1917]">Call Now</p>
            <p className="font-mono-tabular text-[11px] text-[#78716C] truncate">
              {settings.phone || 'নম্বর যুক্ত নেই'}
            </p>
          </div>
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
          className="bento-card bento-card-interactive p-3.5 flex items-center gap-3 bg-[#00ff03]"
        >
          <MessageCircle className="w-4 h-4 text-emerald-700 shrink-0" />
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-semibold text-[#1C1917]">WhatsApp</p>
            <p className="font-mono-tabular text-[11px] text-[#78716C] truncate">সরাসরি চ্যাট</p>
          </div>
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
          className="bento-card bento-card-interactive p-3.5 flex items-center gap-3 bg-[#b3e4ff]"
        >
          <Facebook className="w-4 h-4 text-blue-700 shrink-0" />
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-semibold text-[#1C1917]">Facebook</p>
            <p className="font-mono-tabular text-[11px] text-[#78716C] truncate">প্রোফাইল</p>
          </div>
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
          className="bento-card bento-card-interactive p-3.5 flex items-center gap-3 bg-[#ffb5dc]"
        >
          <Instagram className="w-4 h-4 text-rose-700 shrink-0" />
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-semibold text-[#1C1917]">Instagram</p>
            <p className="font-mono-tabular text-[11px] text-[#78716C] truncate">গ্যালারি</p>
          </div>
        </a>
      </div>

      {/* Dual Editorial Forms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Book an Appointment Form */}
        <form onSubmit={handleAppointmentSubmit} className="bento-card p-5 sm:p-6 space-y-4 bg-[#00f7ff]">
          <div className="flex items-start gap-3">
            <Calendar className="w-4 h-4 accent-text shrink-0 mt-1" />
            <div>
              <h3 className="font-serif-editorial text-xl font-bold text-[#1C1917]">
                Book an Appointment
              </h3>
              <p className="text-xs text-[#78716C] mt-0.5">
                {settings.appointmentNote || 'মিটিং বা আলোচনার জন্য সুবিধাজনক সময় বুক করুন'}
              </p>
            </div>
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-mono-tabular text-[11px] uppercase text-[#78716C]" htmlFor="appt-name">
                আপনার নাম *
              </label>
              <input
                id="appt-name"
                type="text"
                required
                maxLength={FIELD_LIMITS.visitorName}
                value={apptName}
                onChange={(e) => setApptName(e.target.value)}
                placeholder="যেমন: রাফিউল করিম"
                className="w-full px-3 py-2 rounded-[2px] border border-[rgba(28,25,23,0.16)] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#1C1917]"
              />
            </div>

            <div className="space-y-1">
              <label className="font-mono-tabular text-[11px] uppercase text-[#78716C]" htmlFor="appt-contact">
                ফোন অথবা ইমেইল *
              </label>
              <input
                id="appt-contact"
                type="text"
                required
                maxLength={FIELD_LIMITS.visitorContact}
                value={apptContact}
                onChange={(e) => setApptContact(e.target.value)}
                placeholder="017... অথবা email@domain.com"
                className="w-full px-3 py-2 rounded-[2px] border border-[rgba(28,25,23,0.16)] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#1C1917]"
              />
            </div>

            <div className="space-y-1">
              <label className="font-mono-tabular text-[11px] uppercase text-[#78716C]" htmlFor="appt-date">
                তারিখ *
              </label>
              <input
                id="appt-date"
                type="date"
                required
                min={todayIso}
                value={apptDate}
                onChange={(e) => setApptDate(e.target.value)}
                className="w-full px-3 py-2 rounded-[2px] border border-[rgba(28,25,23,0.16)] bg-[#FAF8F5] text-sm font-mono-tabular focus:outline-none focus:border-[#1C1917]"
              />
            </div>

            <div className="space-y-1">
              <label className="font-mono-tabular text-[11px] uppercase text-[#78716C]" htmlFor="appt-time">
                সময় *
              </label>
              <select
                id="appt-time"
                value={apptTime}
                onChange={(e) => setApptTime(e.target.value)}
                className="w-full px-3 py-2 rounded-[2px] border border-[rgba(28,25,23,0.16)] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#1C1917]"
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
          </div>

          <div className="space-y-1">
            <label className="font-mono-tabular text-[11px] uppercase text-[#78716C]" htmlFor="appt-subject">
              আলোচনার বিষয় *
            </label>
            <input
              id="appt-subject"
              type="text"
              required
              maxLength={FIELD_LIMITS.appointmentSubject}
              value={apptSubject}
              onChange={(e) => setApptSubject(e.target.value)}
              placeholder="প্রজেক্ট আলোচনা, ডিজাইন কনসালটেশন ইত্যাদি"
              className="w-full px-3 py-2 rounded-[2px] border border-[rgba(28,25,23,0.16)] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#1C1917]"
            />
          </div>

          {apptError && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2">
              {apptError}
            </p>
          )}
          {apptSuccess && (
            <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-2 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              অ্যাপয়েন্টমেন্ট অনুরোধ গৃহীত হয়েছে। শীঘ্রই যোগাযোগ করা হবে।
            </p>
          )}

          <button
            type="submit"
            disabled={apptLoading}
            className="btn-editorial-solid w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs uppercase tracking-wider disabled:opacity-60"
          >
            {apptLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Calendar className="w-4 h-4" />
            )}
            {apptLoading ? 'সংরক্ষণ হচ্ছে...' : 'অ্যাপয়েন্টমেন্ট নিশ্চিত করুন'}
          </button>
        </form>

        {/* Send Message Form */}
        <form onSubmit={handleMessageSubmit} className="bento-card p-5 sm:p-6 space-y-4 flex flex-col justify-between bg-[#5affdb]">
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <Send className="w-4 h-4 accent-text shrink-0 mt-1" />
              <div>
                <h3 className="font-serif-editorial text-xl font-bold text-[#1C1917]">
                  Send Message
                </h3>
                <p className="text-xs text-[#78716C] mt-0.5">
                  সরাসরি ইনবক্সে বার্তা পাঠান — অ্যাডমিন ড্যাশবোর্ডে সংরক্ষিত হবে
                </p>
              </div>
            </div>

            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={msgTrap}
              onChange={(e) => setMsgTrap(e.target.value)}
              className="hidden"
              aria-hidden="true"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-mono-tabular text-[11px] uppercase text-[#78716C]" htmlFor="msg-name">
                  আপনার নাম *
                </label>
                <input
                  id="msg-name"
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.visitorName}
                  value={msgName}
                  onChange={(e) => setMsgName(e.target.value)}
                  placeholder="আপনার নাম"
                  className="w-full px-3 py-2 rounded-[2px] border border-[rgba(28,25,23,0.16)] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#1C1917]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-mono-tabular text-[11px] uppercase text-[#78716C]" htmlFor="msg-contact">
                  যোগাযোগের তথ্য *
                </label>
                <input
                  id="msg-contact"
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.visitorContact}
                  value={msgContact}
                  onChange={(e) => setMsgContact(e.target.value)}
                  placeholder="ফোন নম্বর বা ইমেইল"
                  className="w-full px-3 py-2 rounded-[2px] border border-[rgba(28,25,23,0.16)] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#1C1917]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-mono-tabular text-[11px] uppercase text-[#78716C]" htmlFor="msg-body">
                আপনার বার্তা *
              </label>
              <textarea
                id="msg-body"
                required
                rows={4}
                maxLength={FIELD_LIMITS.visitorMessage}
                value={msgBody}
                onChange={(e) => setMsgBody(e.target.value)}
                placeholder="আপনার প্রশ্ন, প্রস্তাব বা শুভেচ্ছা বার্তা এখানে লিখুন..."
                className="w-full px-3 py-2 rounded-[2px] border border-[rgba(28,25,23,0.16)] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#1C1917] resize-none"
              />
            </div>

            {msgError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2">
                {msgError}
              </p>
            )}
            {msgSuccess && (
              <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-2 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                আপনার বার্তা সফলভাবে পৌঁছেছে। ধন্যবাদ!
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={msgLoading}
            className="btn-editorial-solid w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs uppercase tracking-wider disabled:opacity-60"
          >
            {msgLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            {msgLoading ? 'পাঠানো হচ্ছে...' : 'বার্তা পাঠান'}
          </button>
        </form>
      </div>
    </section>
  );
}

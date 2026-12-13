import { useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  QrCode,
  Share2,
  User,
} from 'lucide-react';
import { getSafeHref } from '../lib/security';
import { PersonalInfo, PortfolioProfile } from '../types/portfolio';

interface HeroSectionProps {
  profile: PortfolioProfile;
  personalInfo: PersonalInfo;
  showPersonalInfo: boolean;
  copied: boolean;
  onSaveVCard: () => void;
  onCopyLink: () => void;
  onShareProfile: () => void;
  onOpenQr: () => void;
  onOpenPersonalInfo: () => void;
}

export function HeroSection({
  profile,
  personalInfo,
  showPersonalInfo,
  copied,
  onSaveVCard,
  onCopyLink,
  onShareProfile,
  onOpenQr,
  onOpenPersonalInfo,
}: HeroSectionProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const safePhoto = getSafeHref(profile.photoUrl);

  return (
    <section
      id="overview"
      className="p-6 sm:p-8 flex flex-col justify-between gap-6 border-b lg:border-b-0 lg:border-r border-[rgba(28,25,23,0.12)] bg-[#d9ffd0]"
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <span className="font-mono-tabular text-[11px] tracking-[0.15em] uppercase accent-text block">
            Plate 01 / Biography &amp; Profile
          </span>
          <h1 className="font-['Hind_Siliguri'] text-4xl sm:text-[3.1rem] font-bold leading-[0.98] tracking-tight text-[#1C1917]">
            {profile.fullName}
          </h1>
          <p className="text-sm sm:text-base font-medium accent-text pt-1">
            {profile.roleTitle}
          </p>
          <p className="text-xs text-[#78716C]">{profile.liveStatus}</p>
        </div>

        <div className="w-full h-56 sm:h-64 rounded-[2px] overflow-hidden border border-[rgba(28,25,23,0.14)] bg-[#E5E0D8]">
          {safePhoto && !imgFailed ? (
            <img
              src={safePhoto}
              alt={profile.fullName}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover bg-[#b10000] border border-[#ff6a00]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-[#78716C] p-6 text-center">
              <User className="w-10 h-10 mb-2" />
              <span className="text-xs font-medium">{profile.fullName}</span>
            </div>
          )}
        </div>

        <p className="text-sm leading-relaxed text-[#44403C]">{profile.shortBio}</p>

        {profile.location && (
          <p className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#78716C]">
            Location: {profile.location}
          </p>
        )}

        {showPersonalInfo && (
          <button
            type="button"
            onClick={onOpenPersonalInfo}
            className="w-full p-3.5 rounded-[2px] border border-[rgba(28,25,23,0.12)] bg-white hover:border-[rgba(28,25,23,0.35)] transition-colors text-left flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <span className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#78716C] block">
                ব্যক্তিগত তথ্য · Personal Dossier
              </span>
              <span className="text-xs font-medium text-[#1C1917] truncate block mt-0.5">
                {personalInfo.nickname ? `${personalInfo.nickname} · ` : ''}
                {personalInfo.birthDate || personalInfo.presentAddress}
              </span>
            </div>
            <ArrowUpRight className="w-4 h-4 text-[#78716C] shrink-0" />
          </button>
        )}
      </div>

      {/* 2x2 Editorial Action Grid */}
      <div className="space-y-2 pt-2">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onSaveVCard}
            className="btn-editorial-solid font-bold min-h-[42px] px-3 py-2 text-[11px] uppercase tracking-wider inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Save Contact
          </button>

          <button
            type="button"
            onClick={onCopyLink}
            className="btn-editorial bg-[#00791a] text-white font-bold min-h-[42px] px-3 py-2 text-[11px] uppercase tracking-wider inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy Link'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onShareProfile}
            className="btn-editorial bg-[#0a1cff] text-[#f4ff00] font-bold min-h-[42px] px-3 py-2 text-[11px] uppercase tracking-wider inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5" />
            Share Profile
          </button>

          <button
            type="button"
            onClick={onOpenQr}
            className="btn-editorial bg-[#8b0000] text-[#8af500] font-bold min-h-[42px] px-3 py-2 text-[11px] uppercase tracking-wider inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <QrCode className="w-3.5 h-3.5" />
            QR Code
          </button>
        </div>
      </div>
    </section>
  );
}

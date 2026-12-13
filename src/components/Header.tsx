import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Lock,
  Menu,
  QrCode,
  Share2,
  ShieldCheck,
  X,
} from 'lucide-react';

interface HeaderProps {
  brandName: string;
  isAdminSignedIn: boolean;
  copied: boolean;
  onOpenQr: () => void;
  onSaveVCard: () => void;
  onCopyLink: () => void;
  onShareProfile: () => void;
  onOpenAdmin: () => void;
}

export function Header({
  brandName,
  isAdminSignedIn,
  copied,
  onOpenQr,
  onSaveVCard,
  onCopyLink,
  onShareProfile,
  onOpenAdmin,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-30 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[rgba(28,25,23,0.12)]">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-10 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Editorial Serif Wordmark */}
        <a
          href="#top"
          className="font-['Hind_Siliguri'] text-2xl sm:text-[1.75rem] font-normal italic text-justify tracking-tight text-[#ff4b00] whitespace-nowrap shrink-0 truncate max-w-[200px] sm:max-w-xs"
        >
          {brandName}
        </a>

        {/* Zone 2: Clean Mono Nav Catalogue */}
        <nav
          className="hidden md:flex items-center gap-7 font-mono-tabular text-xs tracking-wider text-[#1C1917]"
          aria-label="প্রাথমিক নেভিগেশন"
        >
          <a
            href="#overview"
            className="font-['Hind_Siliguri'] font-bold hover:text-[var(--accent-color)] transition-colors whitespace-nowrap shrink-0"
          >
            পরিচিতি
          </a>
          <a
            href="#main-widgets"
            className="font-['Hind_Siliguri'] font-bold hover:text-[var(--accent-color)] transition-colors whitespace-nowrap shrink-0"
          >
            প্রজেক্ট ও কাজ
          </a>
          <a
            href="#lifestyle"
            className="font-['Hind_Siliguri'] font-bold hover:text-[var(--accent-color)] transition-colors whitespace-nowrap shrink-0"
          >
            পছন্দ ও জীবনধারা
          </a>
          <a
            href="#contact"
            className="font-['Hind_Siliguri'] font-bold hover:text-[var(--accent-color)] transition-colors whitespace-nowrap shrink-0"
          >
            যোগাযোগ
          </a>
        </nav>

        {/* Zone 3: Sharp Editorial Menu Action */}
        <div className="relative shrink-0" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="btn-editorial min-h-[38px] inline-flex items-center gap-2 px-4 py-1.5 text-xs tracking-wider uppercase whitespace-nowrap shrink-0 bg-[#ffca00]"
            aria-expanded={menuOpen}
            aria-haspopup="menu"
          >
            {menuOpen ? <X className="w-3.5 h-3.5" /> : <Menu className="w-3.5 h-3.5" />}
            <span>মেনু</span>
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-64 bg-[#FAF8F5] border border-[rgba(28,25,23,0.18)] rounded-[2px] shadow-xl p-2 space-y-1 z-40"
            >
              <div className="md:hidden pb-1.5 mb-1.5 border-b border-[rgba(28,25,23,0.12)] space-y-0.5">
                <a
                  href="#overview"
                  onClick={() => setMenuOpen(false)}
                  className="block px-3 py-2 rounded-[2px] text-sm text-[#1C1917] hover:bg-white"
                >
                  পরিচিতি
                </a>
                <a
                  href="#main-widgets"
                  onClick={() => setMenuOpen(false)}
                  className="block px-3 py-2 rounded-[2px] text-sm text-[#1C1917] hover:bg-white"
                >
                  প্রজেক্ট ও কাজ
                </a>
                <a
                  href="#lifestyle"
                  onClick={() => setMenuOpen(false)}
                  className="block px-3 py-2 rounded-[2px] text-sm text-[#1C1917] hover:bg-white"
                >
                  পছন্দ ও জীবনধারা
                </a>
                <a
                  href="#contact"
                  onClick={() => setMenuOpen(false)}
                  className="block px-3 py-2 rounded-[2px] text-sm text-[#1C1917] hover:bg-white"
                >
                  যোগাযোগ
                </a>
              </div>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenQr();
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-[2px] text-sm text-[#1C1917] hover:bg-white text-left transition-colors"
              >
                <QrCode className="w-4 h-4 text-[#78716C]" />
                <span>QR কোড দেখুন</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onShareProfile();
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-[2px] text-sm text-[#1C1917] hover:bg-white text-left transition-colors"
              >
                <Share2 className="w-4 h-4 text-[#78716C]" />
                <span>প্রোফাইল শেয়ার করুন</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onCopyLink();
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-[2px] text-sm text-[#1C1917] hover:bg-white text-left transition-colors"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-emerald-700" />
                ) : (
                  <Copy className="w-4 h-4 text-[#78716C]" />
                )}
                <span>{copied ? 'লিংক কপি হয়েছে' : 'প্রোফাইল লিংক কপি'}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onSaveVCard();
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-[2px] text-sm text-[#1C1917] hover:bg-white text-left transition-colors"
              >
                <Download className="w-4 h-4 text-[#78716C]" />
                <span>Save Contact (.vcf)</span>
              </button>

              <div className="pt-1.5 mt-1.5 border-t border-[rgba(28,25,23,0.12)]">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenAdmin();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-[2px] text-sm font-medium text-white bg-[#1C1917] hover:opacity-90 text-left transition-opacity"
                >
                  {isAdminSignedIn ? (
                    <ShieldCheck className="w-4 h-4 text-amber-400" />
                  ) : (
                    <Lock className="w-4 h-4 text-zinc-300" />
                  )}
                  <span>{isAdminSignedIn ? 'অ্যাডমিন ড্যাশবোর্ড' : 'Admin Login'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

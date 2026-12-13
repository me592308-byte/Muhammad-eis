import { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, Download, Share2 } from 'lucide-react';
import { ResponsiveModal } from './ResponsiveModal';

interface QrShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  fullName: string;
  roleTitle: string;
  shareUrl: string;
  copied: boolean;
  onCopyLink: () => void;
  onNativeShare: () => void;
}

export function QrShareModal({
  isOpen,
  onClose,
  fullName,
  roleTitle,
  shareUrl,
  copied,
  onCopyLink,
  onNativeShare,
}: QrShareModalProps) {
  const svgContainerRef = useRef<HTMLDivElement>(null);

  const handleDownloadQr = () => {
    const svg = svgContainerRef.current?.querySelector('svg');
    if (!svg) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svg);
    const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, 512, 512);
        ctx.drawImage(img, 48, 48, 416, 416);
        const pngUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = `${fullName.replace(/\s+/g, '_') || 'profile'}_QR.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  return (
    <ResponsiveModal
      isOpen={isOpen}
      onClose={onClose}
      title="প্রোফাইল শেয়ার ও QR কোড"
      subtitle="স্ক্যান করে অথবা লিংক শেয়ার করে প্রোফাইল ভিজিট করুন"
      maxWidthClass="max-w-md"
    >
      <div className="flex flex-col items-center text-center space-y-5">
        <div
          ref={svgContainerRef}
          className="p-5 bg-white border border-zinc-200 rounded-2xl shadow-sm"
        >
          <QRCodeSVG value={shareUrl} size={200} level="M" bgColor="#FFFFFF" fgColor="#18181B" />
        </div>

        <div className="space-y-1">
          <p className="text-base font-semibold text-zinc-900">{fullName}</p>
          <p className="text-xs text-zinc-500">{roleTitle}</p>
        </div>

        <div className="w-full flex items-center gap-2 p-2.5 rounded-xl bg-zinc-50 border border-zinc-200 text-xs text-zinc-600">
          <span className="truncate flex-1 text-left font-mono-tabular">{shareUrl}</span>
          <button
            type="button"
            onClick={onCopyLink}
            className="px-3 py-1.5 rounded-lg bg-white border border-zinc-200 text-zinc-800 font-medium hover:bg-zinc-100 transition-colors shrink-0 inline-flex items-center gap-1.5"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'কপি হয়েছে' : 'কপি'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 w-full">
          <button
            type="button"
            onClick={handleDownloadQr}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-zinc-200 text-zinc-800 text-sm font-medium hover:bg-zinc-50 transition-colors"
          >
            <Download className="w-4 h-4" />
            QR ডাউনলোড
          </button>
          <button
            type="button"
            onClick={onNativeShare}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl accent-bg text-sm font-medium hover:opacity-90 transition-opacity"
          >
            <Share2 className="w-4 h-4" />
            শেয়ার করুন
          </button>
        </div>
      </div>
    </ResponsiveModal>
  );
}

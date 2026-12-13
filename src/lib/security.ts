import { FIELD_LIMITS, PortfolioBundle } from '../types/portfolio';

// Sanitize plain text input (trim, collapse dangerous control chars, enforce max length)
export function sanitizeText(value: string, maxLen = 500): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

// Validate external URLs strictly to block javascript:, data:, vbscript: XSS vectors
export function isSafeHttpUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/filmstrip/')) return true;
  if (trimmed.startsWith('blob:')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

// Allow strictly validated raster image data URLs (e.g. Canvas-compressed local uploads) for <img> src
export function isSafeImageSrc(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (isSafeHttpUrl(trimmed)) return true;
  return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed);
}

export function getSafeHref(url?: string): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (isSafeImageSrc(trimmed)) return trimmed;
  return undefined;
}

export function getSafeTelHref(phone?: string): string | undefined {
  if (!phone) return undefined;
  const cleaned = phone.replace(/[^+\d]/g, '');
  if (cleaned.length < 6) return undefined;
  return `tel:${cleaned}`;
}

export function getSafeWhatsAppHref(phone?: string): string | undefined {
  if (!phone) return undefined;
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 7) return undefined;
  return `https://wa.me/${digits}`;
}

export function getContrastTextColor(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#18181B' : '#FFFFFF';
}

// Strict File Upload Validation
export function validateImageFile(file: File): { valid: boolean; error?: string } {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    return { valid: false, error: 'শুধুমাত্র JPG, PNG অথবা WebP ছবি আপলোড করা যাবে।' };
  }
  if (file.size > 10 * 1024 * 1024) {
    return { valid: false, error: 'ছবির সাইজ সর্বোচ্চ ১০ মেগাবাইটের মধ্যে হতে হবে।' };
  }
  return { valid: true };
}

export function validateVideoFile(file: File): { valid: boolean; error?: string } {
  const allowed = ['video/mp4', 'video/webm'];
  if (!allowed.includes(file.type)) {
    return { valid: false, error: 'শুধুমাত্র MP4 অথবা WebM ভিডিও আপলোড করা যাবে।' };
  }
  if (file.size > 25 * 1024 * 1024) {
    return { valid: false, error: 'ভিডিওর সাইজ সর্বোচ্চ ২৫ মেগাবাইটের মধ্যে হতে হবে।' };
  }
  return { valid: true };
}

export function validatePdfFile(file: File): { valid: boolean; error?: string } {
  if (file.type !== 'application/pdf') {
    return { valid: false, error: 'শুধুমাত্র PDF ফাইল (CV) আপলোড করা যাবে।' };
  }
  if (file.size > 10 * 1024 * 1024) {
    return { valid: false, error: 'PDF ফাইলের সাইজ সর্বোচ্চ ১০ মেগাবাইটের মধ্যে হতে হবে।' };
  }
  return { valid: true };
}

// HTML5 Canvas API Image Compression
export async function compressImageWithCanvas(
  file: File,
  maxDimension = 1400,
  quality = 0.82
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        if (width >= height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      const outputMime = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('ছবি কম্প্রেস করতে সমস্যা হয়েছে।'));
            return;
          }
          resolve(blob);
        },
        outputMime,
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('ছবি লোড করা যায়নি।'));
    };
    img.src = objectUrl;
  });
}

export async function compressImageToDataUrl(
  file: File,
  maxDimension = 900,
  quality = 0.78
): Promise<string> {
  const blob = await compressImageWithCanvas(file, maxDimension, quality);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('ছবি রূপান্তর ব্যর্থ হয়েছে।'));
      }
    };
    reader.onerror = () => reject(new Error('ফাইল পড়তে সমস্যা হয়েছে।'));
    reader.readAsDataURL(blob);
  });
}

// Web Crypto API PBKDF2 PIN Hashing (never stores plaintext PIN or hardcoded secrets)
export function generateSaltHex(bytes = 16): string {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashPinWithSalt(pin: string, saltHex: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(pin),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: encoder.encode(saltHex),
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return Array.from(new Uint8Array(derived), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function verifyPinWithSalt(
  pin: string,
  saltHex: string,
  expectedHash: string
): Promise<boolean> {
  const actual = await hashPinWithSalt(pin, saltHex);
  if (actual.length !== expectedHash.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) {
    diff |= actual.charCodeAt(i) ^ expectedHash.charCodeAt(i);
  }
  return diff === 0;
}

// Persistent Rate Limiter for Failed Login / PIN & Spam Protection
interface RateLimitState {
  attempts: number;
  lockedUntil: number;
}

export function getRateLimitStatus(key: string): { isLocked: boolean; remainingSec: number; attempts: number } {
  try {
    const raw = localStorage.getItem(`rl_${key}`);
    if (!raw) return { isLocked: false, remainingSec: 0, attempts: 0 };
    const state = JSON.parse(raw) as RateLimitState;
    const now = Date.now();
    if (state.lockedUntil && state.lockedUntil > now) {
      return {
        isLocked: true,
        remainingSec: Math.ceil((state.lockedUntil - now) / 1000),
        attempts: state.attempts,
      };
    }
    return { isLocked: false, remainingSec: 0, attempts: state.attempts || 0 };
  } catch {
    return { isLocked: false, remainingSec: 0, attempts: 0 };
  }
}

export function recordFailedAttempt(key: string, maxAttempts = 5, lockoutMs = 60000): RateLimitState {
  const current = getRateLimitStatus(key);
  const attempts = current.attempts + 1;
  const lockedUntil = attempts >= maxAttempts ? Date.now() + lockoutMs : 0;
  const next: RateLimitState = { attempts: attempts >= maxAttempts ? 0 : attempts, lockedUntil };
  try {
    localStorage.setItem(`rl_${key}`, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function resetRateLimit(key: string): void {
  try {
    localStorage.removeItem(`rl_${key}`);
  } catch {
    // ignore
  }
}

// Generate downloadable RFC-compliant vCard (.vcf)
export function downloadVCard(params: {
  fullName: string;
  roleTitle: string;
  phone?: string;
  email?: string;
  website?: string;
  location?: string;
}): void {
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${params.fullName.replace(/\r?\n/g, ' ')}`,
    `TITLE:${params.roleTitle.replace(/\r?\n/g, ' ')}`,
    params.phone ? `TEL;TYPE=CELL:${params.phone.replace(/\r?\n/g, '')}` : '',
    params.email ? `EMAIL;TYPE=INTERNET:${params.email.replace(/\r?\n/g, '')}` : '',
    params.website ? `URL:${params.website.replace(/\r?\n/g, '')}` : '',
    params.location ? `ADR;TYPE=HOME:;;${params.location.replace(/\r?\n/g, ' ')};;;;` : '',
    'END:VCARD',
  ].filter(Boolean);

  const blob = new Blob([lines.join('\r\n')], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${params.fullName.toLowerCase().replace(/\s+/g, '_') || 'contact'}.vcf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Generate a real minimal valid PDF Blob URL for the Demo CV so PDF Preview, Open, and Download work natively
let cachedDemoPdfUrl: string | null = null;
export function getDemoCvPdfUrl(): string {
  if (cachedDemoPdfUrl) return cachedDemoPdfUrl;
  const pdfLines = [
    'Tanvir Ahmed - Product Designer & Full-Stack Engineer',
    'Location: Dhaka, Bangladesh | Email: contact@tanvir.example.com',
    '----------------------------------------------------------------',
    'PROFILE SUMMARY',
    'Experienced digital product designer & software engineer focused on',
    'clean minimalist user interfaces, scalable Firebase architectures,',
    'and mobile-first web applications.',
    '----------------------------------------------------------------',
    'EDUCATION',
    '- B.Sc. in Computer Science & Engineering, Dhaka (CGPA 3.88/4.00)',
    '- Higher Secondary Certificate (HSC), Notre Dame College (GPA 5.00)',
    '----------------------------------------------------------------',
    'CORE SKILLS',
    'TypeScript, React, Tailwind CSS, Firebase, Node.js, UI Systems',
  ];

  const streamContent = [
    'BT',
    '/F1 13 Tf',
    '50 760 Td',
    '18 TL',
    ...pdfLines.map((line, i) => `${i === 0 ? '' : 'T* '}(${line.replace(/[()\\]/g, '')}) Tj`),
    'ET',
  ].join('\n');

  const objects = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj',
    `4 0 obj << /Length ${streamContent.length} >> stream\n${streamContent}\nendstream endobj`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj + '\n';
  }
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    pdf += `${String(off).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

  const blob = new Blob([pdf], { type: 'application/pdf' });
  cachedDemoPdfUrl = URL.createObjectURL(blob);
  return cachedDemoPdfUrl;
}

// Strict JSON Backup Schema Validator before Import
export function validateBackupJson(raw: unknown): {
  valid: boolean;
  error?: string;
  bundle?: PortfolioBundle;
} {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'অবৈধ JSON ফরম্যাট।' };
  }
  const data = raw as Record<string, unknown>;
  if (!data.profile || typeof data.profile !== 'object') {
    return { valid: false, error: 'ব্যাকআপ ফাইলে profile তথ্য অনুপস্থিত।' };
  }
  if (!data.settings || typeof data.settings !== 'object') {
    return { valid: false, error: 'ব্যাকআপ ফাইলে settings তথ্য অনুপস্থিত।' };
  }
  if (!data.personalInfo || typeof data.personalInfo !== 'object') {
    return { valid: false, error: 'ব্যাকআপ ফাইলে personalInfo তথ্য অনুপস্থিত।' };
  }
  if (!data.cv || typeof data.cv !== 'object') {
    return { valid: false, error: 'ব্যাকআপ ফাইলে cv তথ্য অনুপস্থিত।' };
  }
  if (!Array.isArray(data.items) || data.items.length > 300) {
    return { valid: false, error: 'ব্যাকআপ ফাইলের items তালিকা সঠিক নয় বা সীমা অতিক্রম করেছে।' };
  }

  const profile = data.profile as Record<string, unknown>;
  if (
    typeof profile.fullName !== 'string' ||
    !profile.fullName.trim() ||
    profile.fullName.length > FIELD_LIMITS.fullName
  ) {
    return { valid: false, error: 'Profile-এর fullName সঠিক নয়।' };
  }

  const validCategories = new Set([
    'filmstrip', 'education', 'achievement', 'project', 'gallery',
    'dream', 'movie', 'anime', 'color', 'drama',
    'food', 'travel', 'celebrity', 'loving_person', 'know_me',
  ]);

  for (const item of data.items) {
    if (!item || typeof item !== 'object') {
      return { valid: false, error: 'একটি আইটেমের গঠন অবৈধ।' };
    }
    const it = item as Record<string, unknown>;
    if (typeof it.category !== 'string' || !validCategories.has(it.category)) {
      return { valid: false, error: `অজানা আইটেম ক্যাটাগরি: ${String(it.category)}` };
    }
    if (typeof it.title !== 'string' || !it.title.trim() || it.title.length > FIELD_LIMITS.itemTitle) {
      return { valid: false, error: 'একটি আইটেমের শিরোনাম অবৈধ।' };
    }
  }

  return { valid: true, bundle: raw as PortfolioBundle };
}

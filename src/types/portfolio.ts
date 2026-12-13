export type ThemePresetId =
  | 'monochrome'
  | 'cobalt'
  | 'emerald'
  | 'terracotta'
  | 'indigo'
  | 'custom';

export interface ThemePreset {
  id: ThemePresetId;
  label: string;
  accentColor: string;
  contrastColor: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  { id: 'monochrome', label: 'ক্লাসিক মনোক্রোম', accentColor: '#18181B', contrastColor: '#FFFFFF' },
  { id: 'cobalt', label: 'কোবাল্ট স্টুডিও', accentColor: '#1D4ED8', contrastColor: '#FFFFFF' },
  { id: 'emerald', label: 'এমেরাল্ড এডিটোরিয়াল', accentColor: '#047857', contrastColor: '#FFFFFF' },
  { id: 'terracotta', label: 'ওয়্যার্ম টেরাকোটা', accentColor: '#B45309', contrastColor: '#FFFFFF' },
  { id: 'indigo', label: 'রয়্যাল ইন্ডিগো', accentColor: '#4338CA', contrastColor: '#FFFFFF' },
];

export type MainWidgetKey =
  | 'filmstrip'
  | 'personalInfo'
  | 'education'
  | 'achievements'
  | 'projects'
  | 'cv'
  | 'gallery';

export type LifestyleCategory =
  | 'dream'
  | 'movie'
  | 'anime'
  | 'color'
  | 'drama'
  | 'food'
  | 'travel'
  | 'celebrity'
  | 'loving_person'
  | 'know_me';

export type ItemCategory =
  | 'filmstrip'
  | 'education'
  | 'achievement'
  | 'project'
  | 'gallery'
  | LifestyleCategory;

export type WidgetKey = MainWidgetKey | LifestyleCategory;

export interface WidgetDefinition {
  key: WidgetKey;
  titleBn: string;
  titleEn: string;
  subtitleBn: string;
  group: 'main' | 'lifestyle';
}

export const WIDGET_DEFINITIONS: WidgetDefinition[] = [
  { key: 'filmstrip', titleBn: 'টপ ফিল্মস্ট্রিপ (৩৫মিমি)', titleEn: 'Top Filmstrip', subtitleBn: 'চলমান ছবির রিল (১০–১২টি ছবি)', group: 'main' },
  { key: 'personalInfo', titleBn: 'ব্যক্তিগত তথ্য', titleEn: 'Personal Info', subtitleBn: 'পরিচয়, পরিবার ও ঠিকানা', group: 'main' },
  { key: 'education', titleBn: 'শিক্ষাগত যোগ্যতা', titleEn: 'Education', subtitleBn: 'পরীক্ষা, বোর্ড ও ফলাফল', group: 'main' },
  { key: 'achievements', titleBn: 'অর্জন ও সনদ', titleEn: 'Achievements', subtitleBn: 'পুরস্কার ও সার্টিফিকেট', group: 'main' },
  { key: 'projects', titleBn: 'প্রজেক্ট ও কাজসমূহ', titleEn: 'Projects & Works', subtitleBn: 'ছবি, ভিডিও ও লাইভ লিংক', group: 'main' },
  { key: 'cv', titleBn: 'জীবনবৃত্তান্ত (CV)', titleEn: 'Curriculum Vitae', subtitleBn: 'PDF প্রিভিউ ও ডাউনলোড', group: 'main' },
  { key: 'gallery', titleBn: 'স্মৃতির গ্যালারি', titleEn: 'Moments Gallery', subtitleBn: 'নির্বাচিত ছবি ও মুহূর্ত', group: 'main' },
  { key: 'dream', titleBn: 'স্বপ্ন ও লক্ষ্য', titleEn: 'Dreams & Goals', subtitleBn: 'ভবিষ্যৎ পরিকল্পনা', group: 'lifestyle' },
  { key: 'movie', titleBn: 'প্রিয় সিনেমা', titleEn: 'Favorite Movies', subtitleBn: 'মন ছুঁয়ে যাওয়া চলচ্চিত্র', group: 'lifestyle' },
  { key: 'anime', titleBn: 'প্রিয় অ্যানিমে', titleEn: 'Favorite Animes', subtitleBn: 'অনুপ্রেরণামূলক অ্যানিমে সিরিজ', group: 'lifestyle' },
  { key: 'color', titleBn: 'প্রিয় রঙ', titleEn: 'Favorite Colors', subtitleBn: 'রঙের প্যালেট ও পছন্দ', group: 'lifestyle' },
  { key: 'drama', titleBn: 'প্রিয় ড্রামা', titleEn: 'Favorite Dramas', subtitleBn: 'নাটক ও ওয়েব সিরিজ', group: 'lifestyle' },
  { key: 'food', titleBn: 'প্রিয় খাবার', titleEn: 'Favorite Foods', subtitleBn: 'স্বাদ ও পছন্দের তালিকা', group: 'lifestyle' },
  { key: 'travel', titleBn: 'ভ্রমণ অভিজ্ঞতা', titleEn: 'Travel History', subtitleBn: 'ঘুরে দেখা জায়গাগুলো', group: 'lifestyle' },
  { key: 'celebrity', titleBn: 'প্রিয় ব্যক্তিত্ব', titleEn: 'Favorite Persons', subtitleBn: 'আদর্শ ও প্রিয় মানুষজন', group: 'lifestyle' },
  { key: 'loving_person', titleBn: 'বিশেষ মানুষ', titleEn: 'Loving Person', subtitleBn: 'হৃদয়ের কাছের মানুষ', group: 'lifestyle' },
  { key: 'know_me', titleBn: 'যারা আমাকে জানেন', titleEn: 'Those Who Know Me', subtitleBn: 'বন্ধু ও সহকর্মীদের কথা', group: 'lifestyle' },
];

export const DEFAULT_WIDGET_VISIBILITY: Record<WidgetKey, boolean> = {
  filmstrip: true,
  personalInfo: true,
  education: true,
  achievements: true,
  projects: true,
  cv: true,
  gallery: true,
  dream: true,
  movie: true,
  anime: true,
  color: true,
  drama: true,
  food: true,
  travel: true,
  celebrity: true,
  loving_person: true,
  know_me: true,
};

export interface PortfolioProfile {
  brandName: string;
  fullName: string;
  roleTitle: string;
  liveStatus: string;
  shortBio: string;
  location: string;
  photoUrl: string;
  photoStoragePath?: string;
  isDemo: boolean;
  updatedAt?: unknown;
}

export interface PortfolioSettings {
  themePreset: ThemePresetId;
  accentColor: string;
  phone: string;
  whatsapp: string;
  email: string;
  facebook: string;
  instagram: string;
  website: string;
  appointmentNote: string;
  appointmentSlots: string[];
  widgetVisibility: Record<WidgetKey, boolean>;
  isDemo: boolean;
  updatedAt?: unknown;
}

export interface PersonalInfo {
  fullName: string;
  nickname: string;
  fatherName: string;
  motherName: string;
  birthDate: string;
  siblings: string;
  presentAddress: string;
  permanentAddress: string;
  languages: string;
  isDemo: boolean;
  updatedAt?: unknown;
}

export interface CvDocument {
  title: string;
  summary: string;
  fileUrl: string;
  storagePath?: string;
  fileName: string;
  updatedLabel: string;
  isDemo: boolean;
  updatedAt?: unknown;
}

export interface PortfolioItem {
  id: string;
  category: ItemCategory;
  title: string;
  subtitle?: string;
  description?: string;
  imageUrl?: string;
  storagePath?: string;
  videoUrl?: string;
  externalUrl?: string;
  mediaType?: 'photo' | 'video' | 'other';
  metaPrimary?: string;
  metaSecondary?: string;
  metaTertiary?: string;
  metaQuaternary?: string;
  colorHex?: string;
  order: number;
  isPublic: boolean;
  isDemo: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContactMessage {
  id: string;
  name: string;
  contact: string;
  message: string;
  status: 'unread' | 'read' | 'replied' | 'archived';
  createdAt?: unknown;
}

export interface AppointmentBooking {
  id: string;
  name: string;
  contact: string;
  date: string;
  time: string;
  subject: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  createdAt?: unknown;
}

export interface AdminPinConfig {
  isPinEnabled: boolean;
  pinHash: string;
  pinSalt: string;
  mustChangePin: boolean;
  updatedAt?: unknown;
}

export interface PortfolioBundle {
  profile: PortfolioProfile;
  settings: PortfolioSettings;
  personalInfo: PersonalInfo;
  cv: CvDocument;
  items: PortfolioItem[];
}

export const FIELD_LIMITS = {
  brandName: 80,
  fullName: 100,
  roleTitle: 120,
  liveStatus: 140,
  shortBio: 600,
  location: 120,
  itemTitle: 180,
  itemSubtitle: 200,
  itemDescription: 1500,
  meta: 120,
  url: 2000,
  visitorName: 100,
  visitorContact: 150,
  visitorMessage: 2000,
  appointmentSubject: 250,
} as const;

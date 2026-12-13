import { ChangeEvent, useEffect, useState } from 'react';
import { signOut, User } from 'firebase/auth';
import {
  AlertTriangle,
  Calendar,
  Check,
  Download,
  Eye,
  EyeOff,
  FileText,
  Film,
  FolderPlus,
  Image as ImageIcon,
  Inbox,
  KeyRound,
  Layers,
  Loader2,
  LogOut,
  Palette,
  Pencil,
  Phone,
  RefreshCw,
  RotateCcw,
  Save,
  Shield,
  Trash2,
  Upload,
  User as UserIcon,
  X,
} from 'lucide-react';
import { createDemoBundle } from '../data/demoData';
import { auth } from '../lib/firebase';
import {
  generateSaltHex,
  hashPinWithSalt,
  validateBackupJson,
} from '../lib/security';
import {
  deleteAppointment,
  deleteMessage,
  fetchAdminAppointments,
  fetchAdminMessages,
  fetchAdminPinConfig,
  resetToDemoBundle,
  saveAdminPinConfig,
  saveFullBundleToFirestore,
  updateAppointmentStatus,
  updateMessageStatus,
  uploadCvPdfToStorage,
  uploadImageToStorage,
  uploadVideoToStorage,
} from '../services/portfolioService';
import {
  AppointmentBooking,
  ContactMessage,
  FIELD_LIMITS,
  ItemCategory,
  PortfolioBundle,
  PortfolioItem,
  THEME_PRESETS,
  WIDGET_DEFINITIONS,
  WidgetKey,
} from '../types/portfolio';

import { FilmstripAdminSection } from './FilmstripAdminSection';

type AdminTab = 'profile' | 'filmstrip' | 'widgets' | 'theme_contact' | 'inbox' | 'backup_security';

interface AdminDashboardProps {
  user: User;
  savedBundle: PortfolioBundle;
  hasCustomData: boolean;
  draftBundle: PortfolioBundle;
  onChangeDraft: (next: PortfolioBundle) => void;
  onAutoSaveFilmstrip: (photos: PortfolioItem[], visible: boolean) => void;
  onSaveSuccess: (saved: PortfolioBundle) => void;
  onCancelDraft: () => void;
  onEnterLivePreview: () => void;
  onCloseDashboard: () => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

const ITEM_CATEGORIES: { id: ItemCategory; label: string }[] = WIDGET_DEFINITIONS.filter(
  (d) => d.key !== 'personalInfo' && d.key !== 'cv' && d.key !== 'filmstrip'
).map((d) => ({
  id: d.key === 'achievements' ? 'achievement' : d.key === 'projects' ? 'project' : (d.key as ItemCategory),
  label: d.titleBn,
}));

export function AdminDashboard({
  user,
  savedBundle,
  hasCustomData,
  draftBundle,
  onChangeDraft,
  onAutoSaveFilmstrip,
  onSaveSuccess,
  onCancelDraft,
  onEnterLivePreview,
  onCloseDashboard,
  onNotify,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('profile');
  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    description: string;
    onConfirm: () => Promise<void> | void;
  } | null>(null);

  // Widget editor state
  const [selectedCategory, setSelectedCategory] = useState<ItemCategory>('project');
  const [editingItem, setEditingItem] = useState<PortfolioItem | null>(null);

  // Inbox state
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [appointments, setAppointments] = useState<AppointmentBooking[]>([]);
  const [inboxLoading, setInboxLoading] = useState(false);
  const [inboxSubTab, setInboxSubTab] = useState<'messages' | 'appointments'>('messages');

  // Security PIN state
  const [pinEnabled, setPinEnabled] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [pinSaving, setPinSaving] = useState(false);

  const isDirty = JSON.stringify(draftBundle) !== JSON.stringify(savedBundle);

  useEffect(() => {
    if (activeTab === 'inbox') {
      loadInbox();
    }
    if (activeTab === 'backup_security') {
      fetchAdminPinConfig()
        .then((cfg) => setPinEnabled(Boolean(cfg?.isPinEnabled)))
        .catch(() => {});
    }
  }, [activeTab]);

  const loadInbox = async () => {
    setInboxLoading(true);
    try {
      const [msgs, appts] = await Promise.all([
        fetchAdminMessages(),
        fetchAdminAppointments(),
      ]);
      setMessages(msgs);
      setAppointments(appts);
    } catch {
      onNotify('error', 'ইনবক্স ডেটা লোড করা যায়নি।');
    } finally {
      setInboxLoading(false);
    }
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      const cleanBundle: PortfolioBundle = {
        ...draftBundle,
        profile: { ...draftBundle.profile, isDemo: false },
        settings: { ...draftBundle.settings, isDemo: false },
        personalInfo: { ...draftBundle.personalInfo, isDemo: false },
        cv: { ...draftBundle.cv, isDemo: false },
        items: draftBundle.items.map((item, idx) => ({
          ...item,
          order: idx + 1,
          isDemo: false,
        })),
      };
      await saveFullBundleToFirestore(cleanBundle);
      onSaveSuccess(cleanBundle);
      onNotify('success', 'সব পরিবর্তন নিরাপদে Firebase Firestore-এ সংরক্ষিত হয়েছে।');
    } catch {
      onNotify('error', 'সংরক্ষণ ব্যর্থ হয়েছে। আপনার সংযোগ ও অনুমোদন যাচাই করুন।');
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadProgress(1);
    try {
      const res = await uploadImageToStorage(
        file,
        (pct) => setUploadProgress(pct),
        draftBundle.profile.photoStoragePath
      );
      onChangeDraft({
        ...draftBundle,
        profile: {
          ...draftBundle.profile,
          photoUrl: res.url,
          photoStoragePath: res.storagePath,
        },
      });
      onNotify('success', 'প্রোফাইল ছবি কম্প্রেস ও আপলোড হয়েছে। সেভ বাটনে ক্লিক করে প্রকাশ করুন।');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'ছবি আপলোড করা যায়নি।';
      onNotify('error', message);
    } finally {
      setUploadProgress(null);
    }
  };

  const handleCvUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadProgress(1);
    try {
      const res = await uploadCvPdfToStorage(
        file,
        (pct) => setUploadProgress(pct),
        draftBundle.cv.storagePath
      );
      onChangeDraft({
        ...draftBundle,
        cv: {
          ...draftBundle.cv,
          fileUrl: res.url,
          storagePath: res.storagePath,
          fileName: res.fileName,
          updatedLabel: new Date().toLocaleDateString('bn-BD', {
            month: 'long',
            year: 'numeric',
          }),
        },
      });
      onNotify('success', 'CV PDF আপলোড সম্পন্ন হয়েছে।');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'PDF আপলোড করা যায়নি।';
      onNotify('error', message);
    } finally {
      setUploadProgress(null);
    }
  };

  const handleItemImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editingItem) return;
    setUploadProgress(1);
    try {
      const res = await uploadImageToStorage(
        file,
        (pct) => setUploadProgress(pct),
        editingItem.storagePath
      );
      setEditingItem({
        ...editingItem,
        imageUrl: res.url,
        storagePath: res.storagePath,
      });
      onNotify('success', 'ছবি কম্প্রেস ও আপলোড হয়েছে।');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'ছবি আপলোড করা যায়নি।';
      onNotify('error', message);
    } finally {
      setUploadProgress(null);
    }
  };

  const handleItemVideoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editingItem) return;
    setUploadProgress(1);
    try {
      const res = await uploadVideoToStorage(
        file,
        (pct) => setUploadProgress(pct),
        editingItem.storagePath
      );
      setEditingItem({
        ...editingItem,
        videoUrl: res.url,
        storagePath: res.storagePath,
        mediaType: 'video',
      });
      onNotify('success', 'ভিডিও সফলভাবে আপলোড হয়েছে।');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'ভিডিও আপলোড করা যায়নি।';
      onNotify('error', message);
    } finally {
      setUploadProgress(null);
    }
  };

  const handleSaveItemDraft = () => {
    if (!editingItem) return;
    if (!editingItem.title.trim()) {
      onNotify('error', 'অনুগ্রহ করে শিরোনাম দিন।');
      return;
    }
    const exists = draftBundle.items.some((i) => i.id === editingItem.id);
    const nextItems = exists
      ? draftBundle.items.map((i) => (i.id === editingItem.id ? editingItem : i))
      : [...draftBundle.items, editingItem];
    onChangeDraft({ ...draftBundle, items: nextItems });
    setEditingItem(null);
    onNotify('info', 'ড্রাফটে যোগ হয়েছে। স্থায়ী করতে উপরে "সেভ করুন" বাটনে ক্লিক করুন।');
  };

  const handleDeleteItemDraft = (item: PortfolioItem) => {
    setConfirmDialog({
      title: 'আইটেম মুছে ফেলুন',
      description: `আপনি কি নিশ্চিতভাবে "${item.title}" মুছে ফেলতে চান?`,
      onConfirm: () => {
        onChangeDraft({
          ...draftBundle,
          items: draftBundle.items.filter((i) => i.id !== item.id),
        });
        setConfirmDialog(null);
        onNotify('info', 'আইটেম তালিকা থেকে সরানো হয়েছে। স্থায়ী করতে সেভ করুন।');
      },
    });
  };

  const toggleWidgetVisibility = (key: WidgetKey) => {
    onChangeDraft({
      ...draftBundle,
      settings: {
        ...draftBundle.settings,
        widgetVisibility: {
          ...draftBundle.settings.widgetVisibility,
          [key]: draftBundle.settings.widgetVisibility[key] === false,
        },
      },
    });
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      version: 1,
      ...draftBundle,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `portfolio_backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify('success', 'JSON ব্যাকআপ ফাইল ডাউনলোড হয়েছে।');
  };

  const handleImportBackup = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      onNotify('error', 'ব্যাকআপ ফাইল সর্বোচ্চ ৫ মেগাবাইটের মধ্যে হতে হবে।');
      return;
    }
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const check = validateBackupJson(parsed);
      if (!check.valid || !check.bundle) {
        onNotify('error', check.error || 'অবৈধ ব্যাকআপ ফাইল।');
        return;
      }
      const imported = check.bundle;
      setConfirmDialog({
        title: 'JSON ব্যাকআপ ইম্পোর্ট করুন',
        description: `এই ফাইলে ${imported.items.length}টি উইজেট আইটেম পাওয়া গেছে। ইম্পোর্ট করলে বর্তমান ড্রাফট আপডেট হবে।`,
        onConfirm: () => {
          onChangeDraft({
            profile: { ...imported.profile, isDemo: false },
            settings: { ...imported.settings, isDemo: false },
            personalInfo: { ...imported.personalInfo, isDemo: false },
            cv: { ...imported.cv, isDemo: false },
            items: imported.items.map((it, idx) => ({ ...it, order: idx + 1, isDemo: false })),
          });
          setConfirmDialog(null);
          onNotify('success', 'ব্যাকআপ লোড হয়েছে! Firestore-এ সংরক্ষণ করতে "সেভ করুন" ক্লিক করুন।');
        },
      });
    } catch {
      onNotify('error', 'JSON ফাইলটি পড়া যায়নি।');
    }
  };

  const handleUpdatePin = async () => {
    if (!/^\d{4,8}$/.test(newPin)) {
      onNotify('error', 'PIN অবশ্যই ৪ থেকে ৮ সংখ্যার হতে হবে।');
      return;
    }
    setPinSaving(true);
    try {
      const salt = generateSaltHex(16);
      const hash = await hashPinWithSalt(newPin, salt);
      await saveAdminPinConfig({
        isPinEnabled: true,
        pinHash: hash,
        pinSalt: salt,
        mustChangePin: false,
      });
      setPinEnabled(true);
      setNewPin('');
      onNotify('success', 'নতুন অ্যাডমিন PIN নিরাপদে সংরক্ষিত হয়েছে।');
    } catch {
      onNotify('error', 'PIN আপডেট করা যায়নি।');
    } finally {
      setPinSaving(false);
    }
  };

  const handleTogglePinGate = async () => {
    setPinSaving(true);
    try {
      const existing = await fetchAdminPinConfig();
      if (!pinEnabled && (!existing || !existing.pinHash)) {
        onNotify('info', 'প্রথমে নিচে একটি ৪–৮ সংখ্যার PIN সেট করুন।');
        setPinSaving(false);
        return;
      }
      await saveAdminPinConfig({
        isPinEnabled: !pinEnabled,
        pinHash: existing?.pinHash || '',
        pinSalt: existing?.pinSalt || '',
        mustChangePin: false,
      });
      setPinEnabled(!pinEnabled);
      onNotify('success', !pinEnabled ? 'PIN সুরক্ষা সক্রিয় করা হয়েছে।' : 'PIN সুরক্ষা বন্ধ করা হয়েছে।');
    } catch {
      onNotify('error', 'PIN সেটিংস পরিবর্তন করা যায়নি।');
    } finally {
      setPinSaving(false);
    }
  };

  const categoryItems = draftBundle.items.filter((i) => i.category === selectedCategory);

  return (
    <div className="min-h-screen bg-[#FAFAFA] pb-16">
      {/* Admin Top Toolbar */}
      <div className="sticky top-0 z-30 bg-white border-b border-zinc-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl accent-bg flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-semibold text-zinc-900 truncate">
                অ্যাডমিন ম্যানেজমেন্ট ড্যাশবোর্ড
              </h1>
              <p className="text-xs text-zinc-500 truncate">{user.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onEnterLivePreview}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-zinc-200 bg-white text-zinc-700 text-xs font-medium hover:bg-zinc-50"
            >
              <Eye className="w-3.5 h-3.5" />
              লাইভ প্রিভিউ
            </button>

            {isDirty && (
              <button
                type="button"
                onClick={() => {
                  onCancelDraft();
                  onNotify('info', 'অসংরক্ষিত পরিবর্তন বাতিল করা হয়েছে।');
                }}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-zinc-200 bg-white text-zinc-700 text-xs font-medium hover:bg-zinc-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                বাতিল
              </button>
            )}

            <button
              type="button"
              disabled={saving}
              onClick={handleSaveAll}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl accent-bg text-xs font-medium hover:opacity-90 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              {saving ? 'সেভ হচ্ছে...' : isDirty ? 'পরিবর্তন সেভ করুন' : 'সেভ করুন'}
            </button>

            <button
              type="button"
              onClick={onCloseDashboard}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              সাইটে ফিরুন
            </button>

            <button
              type="button"
              onClick={() => signOut(auth).then(onCloseDashboard)}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-red-600 hover:bg-red-50"
            >
              <LogOut className="w-3.5 h-3.5" />
              লগআউট
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-1 overflow-x-auto border-t border-zinc-100 py-1.5">
          {[
            { id: 'profile', label: 'প্রোফাইল ও CV', icon: <UserIcon className="w-3.5 h-3.5" /> },
            { id: 'filmstrip', label: 'Top Filmstrip (10-12 Photos)', icon: <Film className="w-3.5 h-3.5" /> },
            { id: 'widgets', label: 'উইজেট ও কন্টেন্ট', icon: <Layers className="w-3.5 h-3.5" /> },
            { id: 'theme_contact', label: 'থিম ও যোগাযোগ', icon: <Palette className="w-3.5 h-3.5" /> },
            { id: 'inbox', label: 'ইনবক্স ও অ্যাপয়েন্টমেন্ট', icon: <Inbox className="w-3.5 h-3.5" /> },
            { id: 'backup_security', label: 'ব্যাকআপ ও নিরাপত্তা', icon: <KeyRound className="w-3.5 h-3.5" /> },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as AdminTab)}
              className={`min-h-[38px] inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                activeTab === tab.id
                  ? 'bg-zinc-900 text-white'
                  : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Demo Data Notice */}
        {!hasCustomData && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-amber-900">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                বর্তমানে ডেমো ডেটা প্রদর্শিত হচ্ছে। আপনার তথ্য সম্পাদনা করে <strong>পরিবর্তন সেভ করুন</strong> ক্লিক করলে এটি Firestore-এ স্থায়ীভাবে সংরক্ষিত হবে।
              </span>
            </div>
          </div>
        )}

        {uploadProgress !== null && (
          <div className="p-3.5 rounded-xl bg-white border border-zinc-200 space-y-1.5">
            <div className="flex justify-between text-xs text-zinc-600 font-mono-tabular">
              <span>ফাইল আপলোড হচ্ছে...</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="w-full h-1.5 bg-zinc-100 rounded-full overflow-hidden">
              <div
                className="h-full accent-bg transition-all duration-150"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* TAB 1: Profile, Personal Info & CV */}
        {activeTab === 'profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Hero Profile Editor */}
            <div className="bento-card p-6 space-y-4">
              <h2 className="text-base font-semibold text-zinc-900">হিরো ও প্রোফাইল তথ্য</h2>

              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-2xl bg-zinc-100 border border-zinc-200 overflow-hidden shrink-0">
                  {draftBundle.profile.photoUrl ? (
                    <img
                      src={draftBundle.profile.photoUrl}
                      alt="Profile"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-400">
                      <UserIcon className="w-7 h-7" />
                    </div>
                  )}
                </div>
                <div className="space-y-2">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-zinc-200 bg-white text-xs font-medium text-zinc-800 hover:bg-zinc-50 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    নতুন ছবি আপলোড (Auto Compress)
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                  <p className="text-[11px] text-zinc-500">JPG/PNG/WebP · Canvas-এ স্বয়ংক্রিয়ভাবে কম্প্রেস হবে</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <InputField
                  label="ব্র্যান্ড নাম (Header)"
                  value={draftBundle.profile.brandName}
                  maxLength={FIELD_LIMITS.brandName}
                  onChange={(v) =>
                    onChangeDraft({
                      ...draftBundle,
                      profile: { ...draftBundle.profile, brandName: v },
                    })
                  }
                />
                <InputField
                  label="পূর্ণ নাম"
                  value={draftBundle.profile.fullName}
                  maxLength={FIELD_LIMITS.fullName}
                  onChange={(v) =>
                    onChangeDraft({
                      ...draftBundle,
                      profile: { ...draftBundle.profile, fullName: v },
                    })
                  }
                />
                <InputField
                  label="পদবি / পরিচিতি"
                  value={draftBundle.profile.roleTitle}
                  maxLength={FIELD_LIMITS.roleTitle}
                  onChange={(v) =>
                    onChangeDraft({
                      ...draftBundle,
                      profile: { ...draftBundle.profile, roleTitle: v },
                    })
                  }
                />
                <InputField
                  label="লোকেশন"
                  value={draftBundle.profile.location}
                  maxLength={FIELD_LIMITS.location}
                  onChange={(v) =>
                    onChangeDraft({
                      ...draftBundle,
                      profile: { ...draftBundle.profile, location: v },
                    })
                  }
                />
              </div>

              <InputField
                label="লাইভ স্ট্যাটাস"
                value={draftBundle.profile.liveStatus}
                maxLength={FIELD_LIMITS.liveStatus}
                onChange={(v) =>
                  onChangeDraft({
                    ...draftBundle,
                    profile: { ...draftBundle.profile, liveStatus: v },
                  })
                }
              />

              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-700">সংক্ষিপ্ত বায়ো</label>
                <textarea
                  rows={3}
                  maxLength={FIELD_LIMITS.shortBio}
                  value={draftBundle.profile.shortBio}
                  onChange={(e) =>
                    onChangeDraft({
                      ...draftBundle,
                      profile: { ...draftBundle.profile, shortBio: e.target.value },
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:border-zinc-900 resize-none"
                />
              </div>
            </div>

            {/* Personal Info + CV Editor */}
            <div className="space-y-6">
              <div className="bento-card p-6 space-y-4">
                <h2 className="text-base font-semibold text-zinc-900">ব্যক্তিগত তথ্য উইজেট</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <InputField
                    label="পূর্ণ নাম"
                    value={draftBundle.personalInfo.fullName}
                    onChange={(v) =>
                      onChangeDraft({
                        ...draftBundle,
                        personalInfo: { ...draftBundle.personalInfo, fullName: v },
                      })
                    }
                  />
                  <InputField
                    label="ডাকনাম"
                    value={draftBundle.personalInfo.nickname}
                    onChange={(v) =>
                      onChangeDraft({
                        ...draftBundle,
                        personalInfo: { ...draftBundle.personalInfo, nickname: v },
                      })
                    }
                  />
                  <InputField
                    label="পিতার নাম"
                    value={draftBundle.personalInfo.fatherName}
                    onChange={(v) =>
                      onChangeDraft({
                        ...draftBundle,
                        personalInfo: { ...draftBundle.personalInfo, fatherName: v },
                      })
                    }
                  />
                  <InputField
                    label="মাতার নাম"
                    value={draftBundle.personalInfo.motherName}
                    onChange={(v) =>
                      onChangeDraft({
                        ...draftBundle,
                        personalInfo: { ...draftBundle.personalInfo, motherName: v },
                      })
                    }
                  />
                  <InputField
                    label="জন্মদিন"
                    value={draftBundle.personalInfo.birthDate}
                    onChange={(v) =>
                      onChangeDraft({
                        ...draftBundle,
                        personalInfo: { ...draftBundle.personalInfo, birthDate: v },
                      })
                    }
                  />
                  <InputField
                    label="ভাই-বোন"
                    value={draftBundle.personalInfo.siblings}
                    onChange={(v) =>
                      onChangeDraft({
                        ...draftBundle,
                        personalInfo: { ...draftBundle.personalInfo, siblings: v },
                      })
                    }
                  />
                  <InputField
                    label="বর্তমান ঠিকানা"
                    value={draftBundle.personalInfo.presentAddress}
                    onChange={(v) =>
                      onChangeDraft({
                        ...draftBundle,
                        personalInfo: { ...draftBundle.personalInfo, presentAddress: v },
                      })
                    }
                  />
                  <InputField
                    label="স্থায়ী ঠিকানা"
                    value={draftBundle.personalInfo.permanentAddress}
                    onChange={(v) =>
                      onChangeDraft({
                        ...draftBundle,
                        personalInfo: { ...draftBundle.personalInfo, permanentAddress: v },
                      })
                    }
                  />
                </div>
              </div>

              <div className="bento-card p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-zinc-900">জীবনবৃত্তান্ত (CV / PDF)</h2>
                  <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-zinc-200 bg-white text-xs font-medium hover:bg-zinc-50 cursor-pointer">
                    <FileText className="w-3.5 h-3.5" />
                    PDF আপলোড
                    <input
                      type="file"
                      accept="application/pdf"
                      onChange={handleCvUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <InputField
                  label="CV শিরোনাম"
                  value={draftBundle.cv.title}
                  onChange={(v) =>
                    onChangeDraft({
                      ...draftBundle,
                      cv: { ...draftBundle.cv, title: v },
                    })
                  }
                />
                <InputField
                  label="সর্বশেষ আপডেট লেবেল"
                  value={draftBundle.cv.updatedLabel}
                  onChange={(v) =>
                    onChangeDraft({
                      ...draftBundle,
                      cv: { ...draftBundle.cv, updatedLabel: v },
                    })
                  }
                />
                <InputField
                  label="সরাসরি PDF URL (ঐচ্ছিক)"
                  value={draftBundle.cv.fileUrl.startsWith('blob:') ? '' : draftBundle.cv.fileUrl}
                  placeholder="https://..."
                  onChange={(v) =>
                    onChangeDraft({
                      ...draftBundle,
                      cv: { ...draftBundle.cv, fileUrl: v },
                    })
                  }
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB: Top Filmstrip (10-12 Photos) */}
        {activeTab === 'filmstrip' && (
          <FilmstripAdminSection
            photos={draftBundle.items.filter((i) => i.category === 'filmstrip')}
            isVisible={draftBundle.settings.widgetVisibility.filmstrip !== false}
            onToggleVisibility={() => {
              const nextVis = !(draftBundle.settings.widgetVisibility.filmstrip !== false);
              const filmPhotos = draftBundle.items.filter((i) => i.category === 'filmstrip');
              onAutoSaveFilmstrip(filmPhotos, nextVis);
            }}
            onUpdatePhotos={(nextPhotos) => {
              const nextVis = draftBundle.settings.widgetVisibility.filmstrip !== false;
              onAutoSaveFilmstrip(nextPhotos, nextVis);
            }}
            onNotify={onNotify}
          />
        )}

        {/* TAB 2: Widgets Visibility & Content CRUD */}
        {activeTab === 'widgets' && (
          <div className="space-y-6">
            {/* Show / Hide All 16 Widgets */}
            <div className="bento-card p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-zinc-900">উইজেট প্রদর্শন নিয়ন্ত্রণ</h2>
                <p className="text-xs text-zinc-500">
                  পাবলিক ওয়েবসাইটে কোন কোন উইজেট দেখাবে তা এখান থেকে Show/Hide করুন
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {WIDGET_DEFINITIONS.map((def) => {
                  const visible = draftBundle.settings.widgetVisibility[def.key] !== false;
                  return (
                    <button
                      key={def.key}
                      type="button"
                      onClick={() => toggleWidgetVisibility(def.key)}
                      className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                        visible
                          ? 'bg-white border-zinc-200 text-zinc-900'
                          : 'bg-zinc-100 border-zinc-200 text-zinc-400'
                      }`}
                    >
                      <span className="text-xs font-medium truncate">{def.titleBn}</span>
                      {visible ? (
                        <Eye className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Category Content Manager */}
            <div className="bento-card p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <label className="text-xs font-medium text-zinc-600" htmlFor="cat-select">
                    বিভাগ নির্বাচন:
                  </label>
                  <select
                    id="cat-select"
                    value={selectedCategory}
                    onChange={(e) => {
                      setSelectedCategory(e.target.value as ItemCategory);
                      setEditingItem(null);
                    }}
                    className="px-3.5 py-2 rounded-xl border border-zinc-200 bg-white text-sm font-medium focus:outline-none focus:border-zinc-900"
                  >
                    {ITEM_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setEditingItem({
                      id: `${selectedCategory}_${Date.now()}`,
                      category: selectedCategory,
                      title: '',
                      subtitle: '',
                      description: '',
                      imageUrl: '',
                      videoUrl: '',
                      externalUrl: '',
                      mediaType: 'photo',
                      metaPrimary: '',
                      metaSecondary: '',
                      metaTertiary: '',
                      metaQuaternary: '',
                      colorHex: selectedCategory === 'color' ? '#18181B' : '',
                      order: draftBundle.items.length + 1,
                      isPublic: true,
                      isDemo: false,
                    })
                  }
                  className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl accent-bg text-xs sm:text-sm font-medium hover:opacity-90"
                >
                  <FolderPlus className="w-4 h-4" />
                  নতুন আইটেম যোগ করুন
                </button>
              </div>

              {/* Item Add/Edit Drawer Form */}
              {editingItem && (
                <div className="p-5 rounded-2xl bg-zinc-50 border border-zinc-200 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-zinc-900">আইটেম সম্পাদনা</h3>
                    <button
                      type="button"
                      onClick={() => setEditingItem(null)}
                      className="p-1 text-zinc-400 hover:text-zinc-900"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <InputField
                      label="শিরোনাম *"
                      value={editingItem.title}
                      maxLength={FIELD_LIMITS.itemTitle}
                      onChange={(v) => setEditingItem({ ...editingItem, title: v })}
                    />
                    <InputField
                      label="উপ-শিরোনাম / প্রতিষ্ঠান / পরিচালক"
                      value={editingItem.subtitle || ''}
                      maxLength={FIELD_LIMITS.itemSubtitle}
                      onChange={(v) => setEditingItem({ ...editingItem, subtitle: v })}
                    />
                    <InputField
                      label={selectedCategory === 'education' ? 'বছর' : 'প্রাথমিক তথ্য (বছর/ক্যাটাগরি)'}
                      value={editingItem.metaPrimary || ''}
                      onChange={(v) => setEditingItem({ ...editingItem, metaPrimary: v })}
                    />
                    <InputField
                      label={selectedCategory === 'education' ? 'GPA / CGPA' : 'অতিরিক্ত তথ্য / ট্যাগ'}
                      value={editingItem.metaSecondary || ''}
                      onChange={(v) => setEditingItem({ ...editingItem, metaSecondary: v })}
                    />
                    {selectedCategory === 'education' && (
                      <>
                        <InputField
                          label="বোর্ড / বিশ্ববিদ্যালয়"
                          value={editingItem.metaTertiary || ''}
                          onChange={(v) => setEditingItem({ ...editingItem, metaTertiary: v })}
                        />
                        <InputField
                          label="গ্রুপ / বিভাগ"
                          value={editingItem.metaQuaternary || ''}
                          onChange={(v) => setEditingItem({ ...editingItem, metaQuaternary: v })}
                        />
                      </>
                    )}
                    {selectedCategory === 'color' && (
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-zinc-700">রঙ নির্বাচন (Hex)</label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={editingItem.colorHex || '#18181B'}
                            onChange={(e) =>
                              setEditingItem({
                                ...editingItem,
                                colorHex: e.target.value,
                                metaPrimary: e.target.value,
                              })
                            }
                            className="w-10 h-10 rounded-lg border border-zinc-200 cursor-pointer"
                          />
                          <input
                            type="text"
                            value={editingItem.colorHex || ''}
                            onChange={(e) => setEditingItem({ ...editingItem, colorHex: e.target.value })}
                            className="flex-1 px-3 py-2 rounded-xl border border-zinc-200 text-sm font-mono-tabular"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-zinc-700">বিস্তারিত বিবরণ</label>
                    <textarea
                      rows={3}
                      maxLength={FIELD_LIMITS.itemDescription}
                      value={editingItem.description || ''}
                      onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 bg-white text-sm focus:outline-none focus:border-zinc-900 resize-none"
                    />
                  </div>

                  {/* Media Upload & Links */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <InputField
                        label="ছবির URL বা আপলোড"
                        value={editingItem.imageUrl || ''}
                        placeholder="https://..."
                        onChange={(v) => setEditingItem({ ...editingItem, imageUrl: v })}
                      />
                      <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-zinc-200 bg-white text-xs font-medium hover:bg-zinc-100 cursor-pointer">
                        <ImageIcon className="w-3.5 h-3.5" />
                        ছবি আপলোড (Auto Compress)
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleItemImageUpload}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {selectedCategory === 'project' && (
                      <div className="space-y-2">
                        <div className="space-y-1">
                          <label className="text-xs font-medium text-zinc-700">মিডিয়া ধরন</label>
                          <select
                            value={editingItem.mediaType || 'photo'}
                            onChange={(e) =>
                              setEditingItem({
                                ...editingItem,
                                mediaType: e.target.value as 'photo' | 'video' | 'other',
                              })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-zinc-200 bg-white text-sm"
                          >
                            <option value="photo">Photo</option>
                            <option value="video">Video</option>
                            <option value="other">Other</option>
                          </select>
                        </div>
                        <InputField
                          label="ভিডিও URL (MP4 বা YouTube Embed)"
                          value={editingItem.videoUrl || ''}
                          onChange={(v) => setEditingItem({ ...editingItem, videoUrl: v })}
                        />
                        <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-zinc-200 bg-white text-xs font-medium hover:bg-zinc-100 cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          ভিডিও আপলোড (MP4/WebM)
                          <input
                            type="file"
                            accept="video/mp4,video/webm"
                            onChange={handleItemVideoUpload}
                            className="hidden"
                          />
                        </label>
                      </div>
                    )}

                    <InputField
                      label="বাহ্যিক লিংক (External URL)"
                      value={editingItem.externalUrl || ''}
                      placeholder="https://..."
                      onChange={(v) => setEditingItem({ ...editingItem, externalUrl: v })}
                    />
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingItem.isPublic}
                        onChange={(e) =>
                          setEditingItem({ ...editingItem, isPublic: e.target.checked })
                        }
                        className="rounded border-zinc-300"
                      />
                      পাবলিক ওয়েবসাইটে প্রদর্শন করুন
                    </label>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingItem(null)}
                        className="px-4 py-2 rounded-xl border border-zinc-200 bg-white text-xs font-medium text-zinc-700"
                      >
                        বাতিল
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveItemDraft}
                        className="px-4 py-2 rounded-xl accent-bg text-xs font-medium"
                      >
                        তালিকায় যোগ/আপডেট করুন
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Existing Items List */}
              <div className="space-y-2.5">
                {categoryItems.length === 0 ? (
                  <p className="py-8 text-center text-sm text-zinc-400 border border-dashed border-zinc-200 rounded-xl">
                    এই বিভাগে কোনো আইটেম নেই।
                  </p>
                ) : (
                  categoryItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl border border-zinc-200 bg-white flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 rounded-lg object-cover border border-zinc-200 shrink-0"
                          />
                        ) : item.colorHex ? (
                          <span
                            className="w-10 h-10 rounded-lg border border-zinc-200 shrink-0"
                            style={{ backgroundColor: item.colorHex }}
                          />
                        ) : null}
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-zinc-900 truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-zinc-500 truncate">
                            {item.subtitle || item.metaPrimary || (item.isPublic ? 'প্রকাশিত' : 'লুকানো')}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setEditingItem({ ...item })}
                          className="p-2 rounded-lg text-zinc-600 hover:bg-zinc-100"
                          aria-label="সম্পাদনা"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItemDraft(item)}
                          className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                          aria-label="মুছুন"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: Theme & Contact Settings */}
        {activeTab === 'theme_contact' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bento-card p-6 space-y-5">
              <div>
                <h2 className="text-base font-semibold text-zinc-900">থিম ও অ্যাক্সেন্ট রঙ</h2>
                <p className="text-xs text-zinc-500">
                  প্রিসেট থিম বেছে নিন অথবা কাস্টম কালার পিকার ব্যবহার করুন
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {THEME_PRESETS.map((preset) => {
                  const active =
                    draftBundle.settings.themePreset === preset.id &&
                    draftBundle.settings.accentColor.toLowerCase() ===
                      preset.accentColor.toLowerCase();
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onChangeDraft({
                          ...draftBundle,
                          settings: {
                            ...draftBundle.settings,
                            themePreset: preset.id,
                            accentColor: preset.accentColor,
                          },
                        })
                      }
                      className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2 ${
                        active ? 'border-zinc-900 bg-zinc-50' : 'border-zinc-200 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-5 h-5 rounded-md shrink-0"
                          style={{ backgroundColor: preset.accentColor }}
                        />
                        <span className="text-xs font-medium text-zinc-900">{preset.label}</span>
                      </div>
                      {active && <Check className="w-4 h-4 text-zinc-900" />}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3 pt-2">
                <input
                  type="color"
                  value={draftBundle.settings.accentColor}
                  onChange={(e) =>
                    onChangeDraft({
                      ...draftBundle,
                      settings: {
                        ...draftBundle.settings,
                        themePreset: 'custom',
                        accentColor: e.target.value,
                      },
                    })
                  }
                  className="w-11 h-11 rounded-xl border border-zinc-200 cursor-pointer"
                />
                <div className="flex-1">
                  <InputField
                    label="কাস্টম অ্যাক্সেন্ট Hex কোড"
                    value={draftBundle.settings.accentColor}
                    maxLength={7}
                    onChange={(v) =>
                      onChangeDraft({
                        ...draftBundle,
                        settings: {
                          ...draftBundle.settings,
                          themePreset: 'custom',
                          accentColor: v,
                        },
                      })
                    }
                  />
                </div>
              </div>
            </div>

            <div className="bento-card p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-zinc-700" />
                <h2 className="text-base font-semibold text-zinc-900">
                  যোগাযোগ, সোশ্যাল ও অ্যাপয়েন্টমেন্ট সেটিংস
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <InputField
                  label="ফোন নম্বর (Call Now)"
                  value={draftBundle.settings.phone}
                  onChange={(v) =>
                    onChangeDraft({
                      ...draftBundle,
                      settings: { ...draftBundle.settings, phone: v },
                    })
                  }
                />
                <InputField
                  label="WhatsApp নম্বর"
                  value={draftBundle.settings.whatsapp}
                  onChange={(v) =>
                    onChangeDraft({
                      ...draftBundle,
                      settings: { ...draftBundle.settings, whatsapp: v },
                    })
                  }
                />
                <InputField
                  label="ইমেইল ঠিকানা"
                  value={draftBundle.settings.email}
                  onChange={(v) =>
                    onChangeDraft({
                      ...draftBundle,
                      settings: { ...draftBundle.settings, email: v },
                    })
                  }
                />
                <InputField
                  label="ওয়েবসাইট URL"
                  value={draftBundle.settings.website}
                  onChange={(v) =>
                    onChangeDraft({
                      ...draftBundle,
                      settings: { ...draftBundle.settings, website: v },
                    })
                  }
                />
                <InputField
                  label="Facebook URL"
                  value={draftBundle.settings.facebook}
                  onChange={(v) =>
                    onChangeDraft({
                      ...draftBundle,
                      settings: { ...draftBundle.settings, facebook: v },
                    })
                  }
                />
                <InputField
                  label="Instagram URL"
                  value={draftBundle.settings.instagram}
                  onChange={(v) =>
                    onChangeDraft({
                      ...draftBundle,
                      settings: { ...draftBundle.settings, instagram: v },
                    })
                  }
                />
              </div>

              <InputField
                label="অ্যাপয়েন্টমেন্ট নির্দেশনা"
                value={draftBundle.settings.appointmentNote}
                onChange={(v) =>
                  onChangeDraft({
                    ...draftBundle,
                    settings: { ...draftBundle.settings, appointmentNote: v },
                  })
                }
              />

              <InputField
                label="অ্যাপয়েন্টমেন্ট সময় স্লট (কমা দিয়ে আলাদা করুন)"
                value={draftBundle.settings.appointmentSlots.join(', ')}
                onChange={(v) =>
                  onChangeDraft({
                    ...draftBundle,
                    settings: {
                      ...draftBundle.settings,
                      appointmentSlots: v
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean)
                        .slice(0, 12),
                    },
                  })
                }
              />
            </div>
          </div>
        )}

        {/* TAB 4: Messages & Appointments Inbox */}
        {activeTab === 'inbox' && (
          <div className="bento-card p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setInboxSubTab('messages')}
                  className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium ${
                    inboxSubTab === 'messages'
                      ? 'bg-white text-zinc-900 shadow-sm'
                      : 'text-zinc-600'
                  }`}
                >
                  বার্তাসমূহ ({messages.length})
                </button>
                <button
                  type="button"
                  onClick={() => setInboxSubTab('appointments')}
                  className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium ${
                    inboxSubTab === 'appointments'
                      ? 'bg-white text-zinc-900 shadow-sm'
                      : 'text-zinc-600'
                  }`}
                >
                  অ্যাপয়েন্টমেন্ট ({appointments.length})
                </button>
              </div>

              <button
                type="button"
                onClick={loadInbox}
                disabled={inboxLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${inboxLoading ? 'animate-spin' : ''}`} />
                রিফ্রেশ
              </button>
            </div>

            {inboxLoading ? (
              <div className="py-12 text-center text-sm text-zinc-500 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                লোড হচ্ছে...
              </div>
            ) : inboxSubTab === 'messages' ? (
              <div className="space-y-3">
                {messages.length === 0 ? (
                  <p className="py-10 text-center text-sm text-zinc-400">
                    এখনও কোনো ভিজিটর বার্তা পাওয়া যায়নি।
                  </p>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className="p-4 rounded-xl border border-zinc-200 bg-white space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-zinc-900">{msg.name}</p>
                          <p className="text-xs text-zinc-500 font-mono-tabular">{msg.contact}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            value={msg.status}
                            onChange={async (e) => {
                              const nextStatus = e.target.value as ContactMessage['status'];
                              try {
                                await updateMessageStatus(msg.id, nextStatus);
                                setMessages((prev) =>
                                  prev.map((m) => (m.id === msg.id ? { ...m, status: nextStatus } : m))
                                );
                                onNotify('success', 'বার্তার স্ট্যাটাস আপডেট হয়েছে।');
                              } catch {
                                onNotify('error', 'স্ট্যাটাস আপডেট ব্যর্থ হয়েছে।');
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg border border-zinc-200 text-xs bg-zinc-50"
                          >
                            <option value="unread">অপঠিত</option>
                            <option value="read">পঠিত</option>
                            <option value="replied">উত্তর দেওয়া হয়েছে</option>
                            <option value="archived">আর্কাইভ</option>
                          </select>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDialog({
                                title: 'বার্তা মুছুন',
                                description: `${msg.name}-এর বার্তাটি স্থায়ীভাবে মুছে ফেলতে চান?`,
                                onConfirm: async () => {
                                  await deleteMessage(msg.id);
                                  setMessages((prev) => prev.filter((m) => m.id !== msg.id));
                                  setConfirmDialog(null);
                                  onNotify('success', 'বার্তা মুছে ফেলা হয়েছে।');
                                },
                              })
                            }
                            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                            aria-label="মুছুন"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-zinc-700 leading-relaxed whitespace-pre-wrap">
                        {msg.message}
                      </p>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {appointments.length === 0 ? (
                  <p className="py-10 text-center text-sm text-zinc-400">
                    এখনও কোনো অ্যাপয়েন্টমেন্ট বুকিং নেই।
                  </p>
                ) : (
                  appointments.map((appt) => (
                    <div
                      key={appt.id}
                      className="p-4 rounded-xl border border-zinc-200 bg-white space-y-2"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <p className="text-sm font-semibold text-zinc-900">{appt.name}</p>
                          <p className="text-xs text-zinc-500 font-mono-tabular">
                            {appt.contact} · <Calendar className="w-3 h-3 inline" /> {appt.date} ({appt.time})
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            value={appt.status}
                            onChange={async (e) => {
                              const nextStatus = e.target.value as AppointmentBooking['status'];
                              try {
                                await updateAppointmentStatus(appt.id, nextStatus);
                                setAppointments((prev) =>
                                  prev.map((a) => (a.id === appt.id ? { ...a, status: nextStatus } : a))
                                );
                                onNotify('success', 'অ্যাপয়েন্টমেন্ট স্ট্যাটাস আপডেট হয়েছে।');
                              } catch {
                                onNotify('error', 'স্ট্যাটাস আপডেট ব্যর্থ হয়েছে।');
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg border border-zinc-200 text-xs bg-zinc-50"
                          >
                            <option value="pending">অপেক্ষমাণ</option>
                            <option value="confirmed">নিশ্চিত</option>
                            <option value="completed">সম্পন্ন</option>
                            <option value="cancelled">বাতিল</option>
                          </select>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDialog({
                                title: 'অ্যাপয়েন্টমেন্ট মুছুন',
                                description: `${appt.name}-এর অ্যাপয়েন্টমেন্টটি মুছে ফেলতে চান?`,
                                onConfirm: async () => {
                                  await deleteAppointment(appt.id);
                                  setAppointments((prev) => prev.filter((a) => a.id !== appt.id));
                                  setConfirmDialog(null);
                                  onNotify('success', 'অ্যাপয়েন্টমেন্ট মুছে ফেলা হয়েছে।');
                                },
                              })
                            }
                            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                            aria-label="মুছুন"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-zinc-700">বিষয়: {appt.subject}</p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: Backup, Demo Reset & PIN Security */}
        {activeTab === 'backup_security' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bento-card p-6 space-y-4">
              <h2 className="text-base font-semibold text-zinc-900">ব্যাকআপ ও ডেটা ম্যানেজমেন্ট</h2>
              <p className="text-xs text-zinc-500 leading-relaxed">
                আপনার পোর্টফোলিওর সম্পূর্ণ ডেটা JSON ফরম্যাটে ব্যাকআপ রাখুন অথবা যাচাইকৃত JSON ফাইল থেকে পুনরুদ্ধার করুন।
              </p>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl accent-bg text-xs sm:text-sm font-medium"
                >
                  <Download className="w-4 h-4" />
                  Export JSON Backup
                </button>

                <label className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-zinc-200 bg-white text-zinc-800 text-xs sm:text-sm font-medium hover:bg-zinc-50 cursor-pointer">
                  <Upload className="w-4 h-4" />
                  Import JSON Backup
                  <input
                    type="file"
                    accept="application/json,.json"
                    onChange={handleImportBackup}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="pt-4 border-t border-zinc-100 space-y-2">
                <p className="text-xs font-medium text-zinc-700">ডেমো ডেটা রিসেট</p>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmDialog({
                      title: 'ডেমো ডেটায় ফিরে যান',
                      description:
                        'এতে Firestore-এ সংরক্ষিত আপনার কাস্টম প্রোফাইল ও আইটেমগুলো মুছে যাবে এবং প্রথমবারের মতো ডেমো ডেটা দেখাবে।',
                      onConfirm: async () => {
                        await resetToDemoBundle();
                        const demo = createDemoBundle();
                        onSaveSuccess(demo);
                        setConfirmDialog(null);
                        onNotify('success', 'ডেমো ডেটা রিসেট করা হয়েছে।');
                      },
                    })
                  }
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-medium hover:bg-red-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  সব ডেটা মুছে ডেমো ডেটায় রিসেট করুন
                </button>
              </div>
            </div>

            <div className="bento-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-zinc-900">অ্যাডমিন PIN সুরক্ষা</h2>
                  <p className="text-xs text-zinc-500">
                    Firebase Google Login-এর পর অতিরিক্ত নিরাপত্তা গেট
                  </p>
                </div>
                <button
                  type="button"
                  disabled={pinSaving}
                  onClick={handleTogglePinGate}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-medium border ${
                    pinEnabled
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-zinc-100 border-zinc-200 text-zinc-700'
                  }`}
                >
                  {pinEnabled ? 'PIN সক্রিয়' : 'PIN বন্ধ'}
                </button>
              </div>

              <div className="space-y-2 pt-2">
                <InputField
                  label="নতুন PIN সেট বা পরিবর্তন করুন (৪–৮ সংখ্যা)"
                  value={newPin}
                  maxLength={8}
                  placeholder="নতুন PIN লিখুন"
                  onChange={(v) => setNewPin(v.replace(/\D/g, ''))}
                />
                <button
                  type="button"
                  disabled={pinSaving || newPin.length < 4}
                  onClick={handleUpdatePin}
                  className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-900 text-white text-xs font-medium hover:bg-zinc-800 disabled:opacity-50"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  PIN সংরক্ষণ করুন
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Confirmation Dialog */}
      {confirmDialog && (
        <div className="fixed inset-0 z-50 bg-zinc-950/50 flex items-center justify-center p-4">
          <div className="bento-card max-w-sm w-full p-6 space-y-4">
            <h3 className="text-base font-semibold text-zinc-900">{confirmDialog.title}</h3>
            <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
              {confirmDialog.description}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2 rounded-xl border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
              >
                না, থাক
              </button>
              <button
                type="button"
                onClick={() => confirmDialog.onConfirm()}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-medium hover:bg-red-700"
              >
                হ্যাঁ, নিশ্চিত করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function InputField({
  label,
  value,
  onChange,
  maxLength,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  maxLength?: number;
  placeholder?: string;
}) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-medium text-zinc-700 block">{label}</label>
      <input
        type="text"
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3.5 py-2 rounded-xl border border-zinc-200 bg-white text-sm focus:outline-none focus:border-zinc-900"
      />
    </div>
  );
}

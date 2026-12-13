import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from 'firebase/storage';
import { createDemoBundle } from '../data/demoData';
import { auth, db, handleFirestoreError, OperationType, storage } from '../lib/firebase';
import {
  compressImageWithCanvas,
  isSafeHttpUrl,
  sanitizeText,
  validateImageFile,
  validatePdfFile,
  validateVideoFile,
} from '../lib/security';
import {
  AdminPinConfig,
  AppointmentBooking,
  ContactMessage,
  CvDocument,
  DEFAULT_WIDGET_VISIBILITY,
  FIELD_LIMITS,
  PersonalInfo,
  PortfolioBundle,
  PortfolioItem,
  PortfolioProfile,
  PortfolioSettings,
} from '../types/portfolio';

const PRIMARY_ADMIN_EMAIL = 'me592308@gmail.com';

function cleanId(id: string): string {
  const cleaned = id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `item_${Date.now()}`;
}

export async function checkAdminAccess(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email === PRIMARY_ADMIN_EMAIL) return true;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchPublicPortfolio(isAdminMode = false): Promise<{
  bundle: PortfolioBundle;
  hasCustomData: boolean;
}> {
  const demo = createDemoBundle();
  let hasCustomData = false;

  try {
    const [profileSnap, settingsSnap, personalSnap, cvSnap, itemsSnap] = await Promise.all([
      getDoc(doc(db, 'publicPortfolio', 'profile')),
      getDoc(doc(db, 'publicPortfolio', 'settings')),
      getDoc(doc(db, 'publicPortfolio', 'personalInfo')),
      getDoc(doc(db, 'publicPortfolio', 'cv')),
      getDocs(
        isAdminMode
          ? query(collection(db, 'portfolioItems'), limit(200))
          : query(
              collection(db, 'portfolioItems'),
              where('isPublic', '==', true),
              limit(200)
            )
      ),
    ]);

    const profile: PortfolioProfile = profileSnap.exists()
      ? (profileSnap.data() as PortfolioProfile)
      : demo.profile;

    const settings: PortfolioSettings = settingsSnap.exists()
      ? {
          ...demo.settings,
          ...(settingsSnap.data() as PortfolioSettings),
          widgetVisibility: {
            ...DEFAULT_WIDGET_VISIBILITY,
            ...((settingsSnap.data() as PortfolioSettings).widgetVisibility || {}),
          },
        }
      : demo.settings;

    const personalInfo: PersonalInfo = personalSnap.exists()
      ? (personalSnap.data() as PersonalInfo)
      : demo.personalInfo;

    const cv: CvDocument = cvSnap.exists()
      ? (cvSnap.data() as CvDocument)
      : demo.cv;

    const firestoreItems: PortfolioItem[] = itemsSnap.docs.map((d) => ({
      ...(d.data() as Omit<PortfolioItem, 'id'>),
      id: d.id,
    }));

    if (
      profileSnap.exists() ||
      settingsSnap.exists() ||
      personalSnap.exists() ||
      cvSnap.exists() ||
      firestoreItems.length > 0
    ) {
      hasCustomData = true;
    }

    const items =
      firestoreItems.length > 0
        ? firestoreItems.sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        : hasCustomData
        ? []
        : demo.items;

    return {
      bundle: {
        profile,
        settings,
        personalInfo,
        cv,
        items,
      },
      hasCustomData,
    };
  } catch (error) {
    console.error('Error loading portfolio from Firestore, falling back carefully:', error);
    throw error;
  }
}

export async function saveProfile(profile: PortfolioProfile): Promise<void> {
  const path = 'publicPortfolio/profile';
  try {
    const payload: Record<string, unknown> = {
      brandName: sanitizeText(profile.brandName, FIELD_LIMITS.brandName) || 'Portfolio',
      fullName: sanitizeText(profile.fullName, FIELD_LIMITS.fullName) || 'User',
      roleTitle: sanitizeText(profile.roleTitle, FIELD_LIMITS.roleTitle) || 'Creator',
      liveStatus: sanitizeText(profile.liveStatus, FIELD_LIMITS.liveStatus) || 'Available',
      shortBio: sanitizeText(profile.shortBio, FIELD_LIMITS.shortBio) || '-',
      location: sanitizeText(profile.location || '', FIELD_LIMITS.location),
      photoUrl: isSafeHttpUrl(profile.photoUrl) ? profile.photoUrl.trim().slice(0, FIELD_LIMITS.url) : '',
      photoStoragePath: sanitizeText(profile.photoStoragePath || '', 500),
      isDemo: false,
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'publicPortfolio', 'profile'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveSettings(settings: PortfolioSettings): Promise<void> {
  const path = 'publicPortfolio/settings';
  try {
    const safeAccent = /^#[0-9A-Fa-f]{6}$/.test(settings.accentColor)
      ? settings.accentColor
      : '#18181B';
    const payload: Record<string, unknown> = {
      themePreset: settings.themePreset,
      accentColor: safeAccent,
      phone: sanitizeText(settings.phone || '', 40),
      whatsapp: sanitizeText(settings.whatsapp || '', 40),
      email: sanitizeText(settings.email || '', 150),
      facebook: isSafeHttpUrl(settings.facebook) ? settings.facebook.trim().slice(0, 300) : '',
      instagram: isSafeHttpUrl(settings.instagram) ? settings.instagram.trim().slice(0, 300) : '',
      website: isSafeHttpUrl(settings.website) ? settings.website.trim().slice(0, 300) : '',
      appointmentNote: sanitizeText(settings.appointmentNote || '', 400),
      appointmentSlots: (settings.appointmentSlots || [])
        .map((s) => sanitizeText(s, 40))
        .filter(Boolean)
        .slice(0, 12),
      widgetVisibility: settings.widgetVisibility,
      isDemo: false,
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'publicPortfolio', 'settings'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function savePersonalInfo(info: PersonalInfo): Promise<void> {
  const path = 'publicPortfolio/personalInfo';
  try {
    const payload: Record<string, unknown> = {
      fullName: sanitizeText(info.fullName, 120) || 'নাম যুক্ত করুন',
      nickname: sanitizeText(info.nickname || '', 80),
      fatherName: sanitizeText(info.fatherName || '', 120),
      motherName: sanitizeText(info.motherName || '', 120),
      birthDate: sanitizeText(info.birthDate || '', 60),
      siblings: sanitizeText(info.siblings || '', 300),
      presentAddress: sanitizeText(info.presentAddress || '', 300),
      permanentAddress: sanitizeText(info.permanentAddress || '', 300),
      languages: sanitizeText(info.languages || '', 200),
      isDemo: false,
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'publicPortfolio', 'personalInfo'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCvDocument(cv: CvDocument): Promise<void> {
  const path = 'publicPortfolio/cv';
  try {
    const safeUrl =
      cv.fileUrl && (isSafeHttpUrl(cv.fileUrl) || cv.fileUrl.startsWith('blob:'))
        ? cv.fileUrl.startsWith('blob:')
          ? ''
          : cv.fileUrl.trim().slice(0, FIELD_LIMITS.url)
        : '';
    const payload: Record<string, unknown> = {
      title: sanitizeText(cv.title, 120) || 'জীবনবৃত্তান্ত (CV)',
      summary: sanitizeText(cv.summary || '', 600),
      fileUrl: safeUrl,
      storagePath: sanitizeText(cv.storagePath || '', 500),
      fileName: sanitizeText(cv.fileName || '', 200),
      updatedLabel: sanitizeText(cv.updatedLabel || '', 60),
      isDemo: false,
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'publicPortfolio', 'cv'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function buildItemPayload(item: PortfolioItem, isNew: boolean): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    category: item.category,
    title: sanitizeText(item.title, FIELD_LIMITS.itemTitle) || 'শিরোনামহীন',
    subtitle: sanitizeText(item.subtitle || '', FIELD_LIMITS.itemSubtitle),
    description: sanitizeText(item.description || '', FIELD_LIMITS.itemDescription),
    imageUrl: isSafeHttpUrl(item.imageUrl) ? item.imageUrl!.trim().slice(0, FIELD_LIMITS.url) : '',
    storagePath: sanitizeText(item.storagePath || '', 500),
    videoUrl: isSafeHttpUrl(item.videoUrl) ? item.videoUrl!.trim().slice(0, FIELD_LIMITS.url) : '',
    externalUrl: isSafeHttpUrl(item.externalUrl) ? item.externalUrl!.trim().slice(0, FIELD_LIMITS.url) : '',
    mediaType: item.mediaType || 'other',
    metaPrimary: sanitizeText(item.metaPrimary || '', FIELD_LIMITS.meta),
    metaSecondary: sanitizeText(item.metaSecondary || '', FIELD_LIMITS.meta),
    metaTertiary: sanitizeText(item.metaTertiary || '', FIELD_LIMITS.meta),
    metaQuaternary: sanitizeText(item.metaQuaternary || '', FIELD_LIMITS.meta),
    colorHex:
      item.colorHex && /^#[0-9A-Fa-f]{6}$/.test(item.colorHex) ? item.colorHex : '',
    order: Number.isFinite(item.order) ? Math.max(0, Math.min(10000, Math.round(item.order))) : 0,
    isPublic: Boolean(item.isPublic),
    isDemo: false,
    updatedAt: serverTimestamp(),
  };

  if (isNew) {
    payload.createdAt = serverTimestamp();
  }
  return payload;
}

export async function upsertPortfolioItem(item: PortfolioItem, isNew: boolean): Promise<string> {
  const itemId = cleanId(item.id || `${item.category}_${Date.now()}`);
  const path = `portfolioItems/${itemId}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'portfolioItems', itemId), buildItemPayload(item, true));
    } else {
      const existingSnap = await getDoc(doc(db, 'portfolioItems', itemId));
      if (!existingSnap.exists()) {
        await setDoc(doc(db, 'portfolioItems', itemId), buildItemPayload(item, true));
      } else {
        await updateDoc(doc(db, 'portfolioItems', itemId), buildItemPayload(item, false));
      }
    }
    return itemId;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deletePortfolioItem(item: PortfolioItem): Promise<void> {
  const itemId = cleanId(item.id);
  const path = `portfolioItems/${itemId}`;
  try {
    await deleteDoc(doc(db, 'portfolioItems', itemId));
    if (item.storagePath) {
      await deleteMediaFromStorage(item.storagePath);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveFullBundleToFirestore(bundle: PortfolioBundle): Promise<void> {
  try {
    await Promise.all([
      saveProfile(bundle.profile),
      saveSettings(bundle.settings),
      savePersonalInfo(bundle.personalInfo),
      saveCvDocument(bundle.cv),
    ]);

    const existingSnap = await getDocs(query(collection(db, 'portfolioItems'), limit(300)));
    const existingMap = new Map<string, boolean>();
    existingSnap.docs.forEach((d) => existingMap.set(d.id, true));

    const batch = writeBatch(db);
    const keepIds = new Set<string>();

    bundle.items.slice(0, 250).forEach((item, index) => {
      const id = cleanId(item.id || `${item.category}_${index}_${Date.now()}`);
      keepIds.add(id);
      const exists = existingMap.has(id);
      const docRef = doc(db, 'portfolioItems', id);
      if (exists) {
        batch.update(docRef, buildItemPayload({ ...item, order: item.order ?? index + 1 }, false));
      } else {
        batch.set(docRef, buildItemPayload({ ...item, order: item.order ?? index + 1 }, true));
      }
    });

    existingSnap.docs.forEach((d) => {
      if (!keepIds.has(d.id)) {
        batch.delete(d.ref);
      }
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'portfolioBundle');
  }
}

export async function resetToDemoBundle(): Promise<void> {
  try {
    const batch = writeBatch(db);
    ['profile', 'settings', 'personalInfo', 'cv'].forEach((docId) => {
      batch.delete(doc(db, 'publicPortfolio', docId));
    });
    const itemsSnap = await getDocs(query(collection(db, 'portfolioItems'), limit(300)));
    itemsSnap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'publicPortfolio');
  }
}

async function isCloudinaryAvailable(idToken: string): Promise<boolean> {
  try {
    const res = await fetch('/api/cloudinary/status', {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { configured?: boolean };
    return Boolean(data.configured);
  } catch {
    return false;
  }
}

async function uploadViaCloudinary(
  blob: Blob,
  mediaKind: 'image' | 'video' | 'pdf',
  fileName: string,
  onProgress?: (percent: number) => void
): Promise<{ url: string; storagePath: string } | null> {
  const user = auth.currentUser;
  if (!user) return null;

  const idToken = await user.getIdToken();
  const configured = await isCloudinaryAvailable(idToken);
  if (!configured) return null;

  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60) || 'upload';

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/cloudinary/upload');
    xhr.setRequestHeader('Authorization', `Bearer ${idToken}`);
    xhr.setRequestHeader('Content-Type', blob.type);
    xhr.setRequestHeader('X-Media-Kind', mediaKind);
    xhr.setRequestHeader('X-File-Name', safeName);

    xhr.upload.onprogress = (event) => {
      if (onProgress && event.lengthComputable && event.total > 0) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || '{}') as {
          url?: string;
          storagePath?: string;
          code?: string;
          error?: string;
        };
        if (xhr.status >= 200 && xhr.status < 300 && parsed.url && parsed.storagePath) {
          resolve({ url: parsed.url, storagePath: parsed.storagePath });
          return;
        }
        if (xhr.status === 503 && parsed.code === 'CLOUDINARY_NOT_CONFIGURED') {
          resolve(null);
          return;
        }
        reject(new Error(parsed.error || 'Cloudinary-তে ফাইল আপলোড করা যায়নি।'));
      } catch {
        reject(new Error('Cloudinary সার্ভার থেকে অবৈধ উত্তর পাওয়া গেছে।'));
      }
    };

    xhr.onerror = () => reject(new Error('Cloudinary আপলোডের সময় নেটওয়ার্ক ত্রুটি হয়েছে।'));
    xhr.send(blob);
  });
}

// Cloudinary (Primary) + Firebase Storage (Fallback) Uploads + Old File Cleanup
export async function uploadImageToStorage(
  file: File,
  onProgress?: (percent: number) => void,
  previousStoragePath?: string
): Promise<{ url: string; storagePath: string }> {
  const check = validateImageFile(file);
  if (!check.valid) throw new Error(check.error);

  const compressedBlob = await compressImageWithCanvas(file, 1400, 0.82);

  const cloudResult = await uploadViaCloudinary(compressedBlob, 'image', file.name, onProgress);
  if (cloudResult) {
    if (previousStoragePath && previousStoragePath !== cloudResult.storagePath) {
      await deleteMediaFromStorage(previousStoragePath);
    }
    return cloudResult;
  }

  const ext = compressedBlob.type === 'image/webp' ? 'webp' : 'jpg';
  const storagePath = `portfolio/images/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const storageRef = ref(storage, storagePath);

  const url = await new Promise<string>((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, compressedBlob, {
      contentType: compressedBlob.type,
    });
    task.on(
      'state_changed',
      (snap) => {
        if (onProgress && snap.totalBytes > 0) {
          onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
        }
      },
      (err) => reject(err),
      async () => {
        try {
          const dl = await getDownloadURL(task.snapshot.ref);
          resolve(dl);
        } catch (e) {
          reject(e);
        }
      }
    );
  });

  if (previousStoragePath && previousStoragePath !== storagePath) {
    await deleteMediaFromStorage(previousStoragePath);
  }
  return { url, storagePath };
}

export async function uploadVideoToStorage(
  file: File,
  onProgress?: (percent: number) => void,
  previousStoragePath?: string
): Promise<{ url: string; storagePath: string }> {
  const check = validateVideoFile(file);
  if (!check.valid) throw new Error(check.error);

  const cloudResult = await uploadViaCloudinary(file, 'video', file.name, onProgress);
  if (cloudResult) {
    if (previousStoragePath && previousStoragePath !== cloudResult.storagePath) {
      await deleteMediaFromStorage(previousStoragePath);
    }
    return cloudResult;
  }

  const ext = file.type === 'video/webm' ? 'webm' : 'mp4';
  const storagePath = `portfolio/videos/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const storageRef = ref(storage, storagePath);

  const url = await new Promise<string>((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
    });
    task.on(
      'state_changed',
      (snap) => {
        if (onProgress && snap.totalBytes > 0) {
          onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
        }
      },
      (err) => reject(err),
      async () => {
        try {
          const dl = await getDownloadURL(task.snapshot.ref);
          resolve(dl);
        } catch (e) {
          reject(e);
        }
      }
    );
  });

  if (previousStoragePath && previousStoragePath !== storagePath) {
    await deleteMediaFromStorage(previousStoragePath);
  }
  return { url, storagePath };
}

export async function uploadCvPdfToStorage(
  file: File,
  onProgress?: (percent: number) => void,
  previousStoragePath?: string
): Promise<{ url: string; storagePath: string; fileName: string }> {
  const check = validatePdfFile(file);
  if (!check.valid) throw new Error(check.error);

  const cloudResult = await uploadViaCloudinary(file, 'pdf', file.name, onProgress);
  if (cloudResult) {
    if (previousStoragePath && previousStoragePath !== cloudResult.storagePath) {
      await deleteMediaFromStorage(previousStoragePath);
    }
    return { ...cloudResult, fileName: file.name };
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100);
  const storagePath = `portfolio/cv/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, storagePath);

  const url = await new Promise<string>((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: 'application/pdf',
    });
    task.on(
      'state_changed',
      (snap) => {
        if (onProgress && snap.totalBytes > 0) {
          onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
        }
      },
      (err) => reject(err),
      async () => {
        try {
          const dl = await getDownloadURL(task.snapshot.ref);
          resolve(dl);
        } catch (e) {
          reject(e);
        }
      }
    );
  });

  if (previousStoragePath && previousStoragePath !== storagePath) {
    await deleteMediaFromStorage(previousStoragePath);
  }
  return { url, storagePath, fileName: file.name };
}

export async function deleteMediaFromStorage(storagePath?: string): Promise<void> {
  if (!storagePath) return;

  if (storagePath.startsWith('cloudinary:')) {
    try {
      const user = auth.currentUser;
      if (!user) return;
      const idToken = await user.getIdToken();
      await fetch('/api/cloudinary/destroy', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ storagePath }),
      });
    } catch (err) {
      console.warn('Could not delete old Cloudinary asset:', err);
    }
    return;
  }

  if (!storagePath.startsWith('portfolio/')) return;
  try {
    await deleteObject(ref(storage, storagePath));
  } catch (err) {
    console.warn('Could not delete old storage object (may already be removed):', err);
  }
}

// Visitor Public Interactions (Create Only)
export async function submitContactMessage(input: {
  name: string;
  contact: string;
  message: string;
}): Promise<void> {
  const id = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `messages/${id}`;
  try {
    await setDoc(doc(db, 'messages', id), {
      name: sanitizeText(input.name, FIELD_LIMITS.visitorName),
      contact: sanitizeText(input.contact, FIELD_LIMITS.visitorContact),
      message: sanitizeText(input.message, FIELD_LIMITS.visitorMessage),
      status: 'unread',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitAppointmentBooking(input: {
  name: string;
  contact: string;
  date: string;
  time: string;
  subject: string;
}): Promise<void> {
  const id = `appt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `appointments/${id}`;
  try {
    await setDoc(doc(db, 'appointments', id), {
      name: sanitizeText(input.name, FIELD_LIMITS.visitorName),
      contact: sanitizeText(input.contact, FIELD_LIMITS.visitorContact),
      date: sanitizeText(input.date, 10),
      time: sanitizeText(input.time, 30),
      subject: sanitizeText(input.subject, FIELD_LIMITS.appointmentSubject),
      status: 'pending',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// Admin Inbox Operations
export async function fetchAdminMessages(): Promise<ContactMessage[]> {
  const path = 'messages';
  try {
    const snap = await getDocs(
      query(collection(db, 'messages'), orderBy('createdAt', 'desc'), limit(100))
    );
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<ContactMessage, 'id'>),
      id: d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateMessageStatus(
  id: string,
  status: ContactMessage['status']
): Promise<void> {
  const path = `messages/${id}`;
  try {
    await updateDoc(doc(db, 'messages', id), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMessage(id: string): Promise<void> {
  const path = `messages/${id}`;
  try {
    await deleteDoc(doc(db, 'messages', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAdminAppointments(): Promise<AppointmentBooking[]> {
  const path = 'appointments';
  try {
    const snap = await getDocs(
      query(collection(db, 'appointments'), orderBy('createdAt', 'desc'), limit(100))
    );
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<AppointmentBooking, 'id'>),
      id: d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateAppointmentStatus(
  id: string,
  status: AppointmentBooking['status']
): Promise<void> {
  const path = `appointments/${id}`;
  try {
    await updateDoc(doc(db, 'appointments', id), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAppointment(id: string): Promise<void> {
  const path = `appointments/${id}`;
  try {
    await deleteDoc(doc(db, 'appointments', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Secondary PIN Config (Admin Only)
export async function fetchAdminPinConfig(): Promise<AdminPinConfig | null> {
  const path = 'adminSecurity/pinConfig';
  try {
    const snap = await getDoc(doc(db, 'adminSecurity', 'pinConfig'));
    return snap.exists() ? (snap.data() as AdminPinConfig) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveAdminPinConfig(config: Omit<AdminPinConfig, 'updatedAt'>): Promise<void> {
  const path = 'adminSecurity/pinConfig';
  try {
    await setDoc(doc(db, 'adminSecurity', 'pinConfig'), {
      ...config,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

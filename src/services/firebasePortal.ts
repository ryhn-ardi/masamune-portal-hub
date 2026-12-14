import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { auth, db } from '../firebase';
import {
  PORTAL_APPS,
  PORTAL_IDENTITY,
  type AppIconKey,
  type PortalApp,
  type PortalIdentity,
} from '../data/portalData';

export const ADMIN_BOOTSTRAP_EMAIL = 'reyhan.masamune@gmail.com';

const ALLOWED_ICONS = new Set<AppIconKey>([
  'terminal',
  'qr',
  'atom',
  'languages',
  'waves',
  'layers',
  'cpu',
  'compass',
]);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function getSafeExternalHref(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    // Fallback below
  }
  return '#';
}

export function getSafeMailtoHref(rawEmail: string): string {
  const cleaned = rawEmail.trim();
  const address = cleaned.startsWith('mailto:') ? cleaned.slice(7).trim() : cleaned;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
    return `mailto:${address}`;
  }
  return '#';
}

function validateTextRange(
  value: string,
  label: string,
  min: number,
  max: number
): string {
  const trimmed = value.trim();
  if (trimmed.length < min || trimmed.length > max) {
    throw new Error(`${label} harus antara ${min} sampai ${max} karakter.`);
  }
  return trimmed;
}

function validateHttpUrl(value: string, label: string): string {
  const trimmed = value.trim();
  if (trimmed.length < 8 || trimmed.length > 300 || !/^https?:\/\/.+/.test(trimmed)) {
    throw new Error(`${label} harus diawali http:// atau https:// (maks 300 karakter).`);
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('Invalid protocol');
    }
    return parsed.toString();
  } catch {
    throw new Error(`${label} bukan format URL yang valid.`);
  }
}

function validateAppInput(input: Omit<PortalApp, 'id'>): Omit<PortalApp, 'id'> {
  const code = validateTextRange(input.code, 'Kode modul', 2, 24);
  const name = validateTextRange(input.name, 'Nama web/tool', 2, 80);
  const category = validateTextRange(input.category, 'Kategori', 2, 32);
  const description = validateTextRange(input.description, 'Deskripsi', 6, 240);
  const url = validateHttpUrl(input.url, 'URL aplikasi');
  if (!ALLOWED_ICONS.has(input.icon)) {
    throw new Error('Ikon tidak valid.');
  }
  return { code, name, category, description, url, icon: input.icon };
}

function validateIdentityInput(identity: PortalIdentity) {
  const brandName = validateTextRange(identity.brandName, 'Nama brand', 2, 48);
  const brandCode = validateTextRange(identity.brandCode, 'Kode brand', 2, 24);
  const tagline = validateTextRange(identity.tagline, 'Tagline', 4, 200);
  const domain = validateHttpUrl(identity.domain, 'Domain utama');
  const version = validateTextRange(identity.version, 'Versi sistem', 2, 24);
  const copyrightName = validateTextRange(identity.copyrightName, 'Hak cipta', 2, 48);
  const githubUrl = validateHttpUrl(identity.socials.github, 'URL GitHub');
  const instagramUrl = validateHttpUrl(identity.socials.instagram, 'URL Instagram');
  const rawEmail = identity.socials.email.trim();
  const cleanEmail = rawEmail.startsWith('mailto:') ? rawEmail.slice(7).trim() : rawEmail;
  if (cleanEmail.length < 5 || cleanEmail.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Format email kontak tidak valid.');
  }

  return {
    brandName,
    brandCode,
    tagline,
    domain,
    version,
    copyrightName,
    githubUrl,
    instagramUrl,
    contactEmail: cleanEmail,
  };
}

export function resolveAdminEmail(usernameOrEmail: string): string {
  const trimmed = usernameOrEmail.trim().toLowerCase();
  if (trimmed === 'admin') {
    return ADMIN_BOOTSTRAP_EMAIL;
  }
  return trimmed;
}

export async function checkIsAdminUser(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email === ADMIN_BOOTSTRAP_EMAIL) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export interface CloudPortalSnapshot {
  identity: PortalIdentity;
  apps: PortalApp[];
  hasCloudApps: boolean;
  hasCloudConfig: boolean;
}

export async function loadCloudPortalSnapshot(): Promise<CloudPortalSnapshot> {
  let identity = PORTAL_IDENTITY;
  let hasCloudConfig = false;

  const configPath = 'portal_config/main';
  try {
    const configSnap = await getDoc(doc(db, 'portal_config', 'main'));
    if (configSnap.exists()) {
      const data = configSnap.data();
      hasCloudConfig = true;
      identity = {
        brandName: String(data.brandName || PORTAL_IDENTITY.brandName),
        brandCode: String(data.brandCode || PORTAL_IDENTITY.brandCode),
        tagline: String(data.tagline || PORTAL_IDENTITY.tagline),
        domain: String(data.domain || PORTAL_IDENTITY.domain),
        version: String(data.version || PORTAL_IDENTITY.version),
        copyrightName: String(data.copyrightName || PORTAL_IDENTITY.copyrightName),
        socials: {
          github: String(data.githubUrl || PORTAL_IDENTITY.socials.github),
          instagram: String(data.instagramUrl || PORTAL_IDENTITY.socials.instagram),
          email: `mailto:${String(data.contactEmail || 'reyhan.masamune@gmail.com')}`,
        },
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, configPath);
  }

  const appsPath = 'apps';
  let apps: PortalApp[] = [];
  let hasCloudApps = false;
  try {
    const q = query(
      collection(db, appsPath),
      where('isPublic', '==', true),
      limit(100)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      hasCloudApps = true;
      apps = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            code: String(d.code || 'SYS // 01'),
            name: String(d.name || ''),
            category: String(d.category || 'Utilitas'),
            description: String(d.description || ''),
            url: String(d.url || 'https://example.com'),
            icon: (ALLOWED_ICONS.has(d.icon as AppIconKey)
              ? d.icon
              : 'terminal') as AppIconKey,
          };
        })
        .sort((a, b) => a.code.localeCompare(b.code));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, appsPath);
  }

  return {
    identity,
    apps: hasCloudApps ? apps : PORTAL_APPS,
    hasCloudApps,
    hasCloudConfig,
  };
}

function generateSafeDocId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `app-${crypto.randomUUID().slice(0, 12)}`;
  }
  return `app-${Date.now().toString(36)}`;
}

export async function createCloudApp(
  uid: string,
  input: Omit<PortalApp, 'id'>
): Promise<PortalApp> {
  const clean = validateAppInput(input);
  const id = generateSafeDocId();
  const path = `apps/${id}`;
  try {
    await setDoc(doc(db, 'apps', id), {
      ...clean,
      isPublic: true,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id, ...clean };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudApp(
  id: string,
  input: Omit<PortalApp, 'id'>
): Promise<PortalApp> {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
    throw new Error('ID aplikasi tidak valid.');
  }
  const clean = validateAppInput(input);
  const path = `apps/${id}`;
  try {
    await updateDoc(doc(db, 'apps', id), {
      ...clean,
      isPublic: true,
      updatedAt: serverTimestamp(),
    });
    return { id, ...clean };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudApp(id: string): Promise<void> {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
    throw new Error('ID aplikasi tidak valid.');
  }
  const path = `apps/${id}`;
  try {
    await deleteDoc(doc(db, 'apps', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCloudIdentity(
  identity: PortalIdentity
): Promise<PortalIdentity> {
  const clean = validateIdentityInput(identity);
  const path = 'portal_config/main';
  try {
    await setDoc(doc(db, 'portal_config', 'main'), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
    return {
      brandName: clean.brandName,
      brandCode: clean.brandCode,
      tagline: clean.tagline,
      domain: clean.domain,
      version: clean.version,
      copyrightName: clean.copyrightName,
      socials: {
        github: clean.githubUrl,
        instagram: clean.instagramUrl,
        email: `mailto:${clean.contactEmail}`,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedDefaultAppsToCloud(uid: string): Promise<PortalApp[]> {
  const path = 'apps';
  try {
    const batch = writeBatch(db);
    for (const item of PORTAL_APPS) {
      batch.set(doc(db, 'apps', item.id), {
        code: item.code,
        name: item.name,
        category: item.category,
        description: item.description,
        url: item.url,
        icon: item.icon,
        isPublic: true,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    const cleanIdentity = validateIdentityInput(PORTAL_IDENTITY);
    batch.set(doc(db, 'portal_config', 'main'), {
      ...cleanIdentity,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return PORTAL_APPS;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

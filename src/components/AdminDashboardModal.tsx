import { useEffect, useState, type FormEvent } from 'react';
import {
  Atom,
  Check,
  CloudUpload,
  Compass,
  Cpu,
  Edit3,
  Languages,
  Layers,
  LogOut,
  Plus,
  QrCode,
  ShieldCheck,
  Terminal,
  Trash2,
  Waves,
  X,
} from 'lucide-react';
import type { AppIconKey, PortalApp, PortalIdentity } from '../data/portalData';
import {
  createCloudApp,
  deleteCloudApp,
  saveCloudIdentity,
  seedDefaultAppsToCloud,
  updateCloudApp,
} from '../services/firebasePortal';

interface AdminDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  adminUid: string;
  adminEmail: string;
  identity: PortalIdentity;
  apps: PortalApp[];
  hasCloudApps: boolean;
  onAppsUpdated: (apps: PortalApp[], hasCloudApps: boolean) => void;
  onIdentityUpdated: (identity: PortalIdentity) => void;
  onLogout: () => void;
}

const ICON_OPTIONS: { key: AppIconKey; label: string; Icon: typeof Terminal }[] = [
  { key: 'terminal', label: 'Terminal', Icon: Terminal },
  { key: 'qr', label: 'QR / Kode', Icon: QrCode },
  { key: 'atom', label: 'Sains', Icon: Atom },
  { key: 'languages', label: 'Bahasa', Icon: Languages },
  { key: 'waves', label: 'Audio', Icon: Waves },
  { key: 'layers', label: 'Desain', Icon: Layers },
  { key: 'cpu', label: 'Sistem', Icon: Cpu },
  { key: 'compass', label: 'Navigasi', Icon: Compass },
];

const QUICK_CATEGORIES = ['Utilitas', 'Edukasi', 'Eksperimen'];

export function AdminDashboardModal({
  isOpen,
  onClose,
  adminUid,
  adminEmail,
  identity,
  apps,
  hasCloudApps,
  onAppsUpdated,
  onIdentityUpdated,
  onLogout,
}: AdminDashboardModalProps) {
  const [activeTab, setActiveTab] = useState<'apps' | 'identity'>('apps');

  // App Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [appCode, setAppCode] = useState('');
  const [appName, setAppName] = useState('');
  const [appCategory, setAppCategory] = useState('Utilitas');
  const [appUrl, setAppUrl] = useState('');
  const [appIcon, setAppIcon] = useState<AppIconKey>('terminal');
  const [appDescription, setAppDescription] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Identity Form State
  const [identityDraft, setIdentityDraft] = useState<PortalIdentity>(identity);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    setIdentityDraft(identity);
  }, [identity]);

  useEffect(() => {
    if (!isOpen) return;
    if (!editingId) {
      setAppCode(`SYS // ${String(apps.length + 1).padStart(2, '0')}`);
    }
  }, [isOpen, apps.length, editingId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const resetAppForm = () => {
    setEditingId(null);
    setAppCode(`SYS // ${String(apps.length + 1).padStart(2, '0')}`);
    setAppName('');
    setAppCategory('Utilitas');
    setAppUrl('');
    setAppIcon('terminal');
    setAppDescription('');
  };

  const startEditApp = (app: PortalApp) => {
    setEditingId(app.id);
    setAppCode(app.code);
    setAppName(app.name);
    setAppCategory(app.category);
    setAppUrl(app.url);
    setAppIcon(app.icon);
    setAppDescription(app.description);
    setFeedback(null);
  };

  const handleSeedCloud = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const seeded = await seedDefaultAppsToCloud(adminUid);
      onAppsUpdated(seeded, true);
      setFeedback({
        type: 'success',
        message: '6 modul awal & konfigurasi berhasil disimpan ke Firestore.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal menyinkronkan data awal.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveApp = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const payload = {
        code: appCode.trim(),
        name: appName.trim(),
        category: appCategory.trim(),
        url: appUrl.trim(),
        icon: appIcon,
        description: appDescription.trim(),
      };

      if (editingId) {
        const updated = await updateCloudApp(editingId, payload);
        const nextList = apps
          .map((item) => (item.id === editingId ? updated : item))
          .sort((a, b) => a.code.localeCompare(b.code));
        onAppsUpdated(nextList, true);
        setFeedback({
          type: 'success',
          message: `Modul "${updated.name}" berhasil diperbarui di Firestore.`,
        });
        resetAppForm();
      } else {
        const created = await createCloudApp(adminUid, payload);
        const baseList = hasCloudApps ? apps : [];
        const nextList = [...baseList, created].sort((a, b) =>
          a.code.localeCompare(b.code)
        );
        onAppsUpdated(nextList, true);
        setFeedback({
          type: 'success',
          message: `Modul "${created.name}" berhasil disimpan ke Firestore.`,
        });
        resetAppForm();
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal menyimpan aplikasi.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteApp = async (id: string) => {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      await deleteCloudApp(id);
      const nextList = apps.filter((item) => item.id !== id);
      onAppsUpdated(nextList, nextList.length > 0);
      if (editingId === id) resetAppForm();
      setConfirmDeleteId(null);
      setFeedback({
        type: 'success',
        message: 'Modul berhasil dihapus dari Firestore.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal menghapus aplikasi.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveIdentity = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const saved = await saveCloudIdentity(identityDraft);
      onIdentityUpdated(saved);
      setFeedback({
        type: 'success',
        message: 'Identitas portal berhasil disimpan ke Firestore.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal menyimpan identitas portal.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 backdrop-blur-sm sm:p-6"
      style={{ backgroundColor: 'rgba(5, 6, 10, 0.84)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-console-title"
    >
      <div className="hud-frame hud-frame-cyber-glow chamfer-card flex max-h-[92vh] w-full max-w-5xl flex-col">
        <div
          className="chamfer-card flex max-h-[92vh] flex-col overflow-hidden"
          style={{ backgroundColor: 'var(--bg-surface)' }}
        >
          {/* Console Header */}
          <div
            className="flex flex-wrap items-center justify-between gap-4 border-b px-5 py-4 sm:px-6"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center gap-3">
              <ShieldCheck
                className="h-5 w-5"
                style={{ color: 'var(--accent-primary)' }}
              />
              <div>
                <p
                  className="font-mono text-[11px] tracking-widest uppercase"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  ADMIN FIRESTORE · {adminEmail}
                </p>
                <h2
                  id="admin-console-title"
                  className="font-mono text-base font-bold sm:text-lg"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Konsol Pengaturan Portal
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onLogout}
                className="hud-focus chamfer-btn inline-flex items-center gap-1.5 border px-3 py-1.5 font-mono text-xs font-semibold tracking-wider cursor-pointer transition-colors hover:bg-[var(--accent-secondary-dim)]"
                style={{
                  borderColor: 'var(--border-secondary)',
                  color: 'var(--accent-secondary)',
                }}
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>LOGOUT</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup konsol admin"
                className="hud-focus chamfer-sm p-2 cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-surface-elevated)',
                  color: 'var(--text-secondary)',
                }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Sub-Nav Tabs */}
          <div
            className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-2.5 sm:px-6"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-canvas)',
            }}
          >
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('apps');
                  setFeedback(null);
                }}
                className="hud-focus chamfer-sm px-3.5 py-1.5 font-mono text-xs font-semibold tracking-wider cursor-pointer"
                style={{
                  backgroundColor:
                    activeTab === 'apps'
                      ? 'var(--accent-primary)'
                      : 'var(--bg-surface)',
                  color:
                    activeTab === 'apps'
                      ? 'var(--text-on-accent)'
                      : 'var(--text-secondary)',
                }}
              >
                KELOLA WEB APPS ({apps.length})
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('identity');
                  setFeedback(null);
                }}
                className="hud-focus chamfer-sm px-3.5 py-1.5 font-mono text-xs font-semibold tracking-wider cursor-pointer"
                style={{
                  backgroundColor:
                    activeTab === 'identity'
                      ? 'var(--accent-primary)'
                      : 'var(--bg-surface)',
                  color:
                    activeTab === 'identity'
                      ? 'var(--text-on-accent)'
                      : 'var(--text-secondary)',
                }}
              >
                IDENTITAS PORTAL
              </button>
            </div>

            {!hasCloudApps && (
              <button
                type="button"
                disabled={saving}
                onClick={handleSeedCloud}
                className="hud-focus chamfer-sm inline-flex items-center gap-1.5 border px-3 py-1.5 font-mono text-[11px] font-semibold tracking-wider cursor-pointer disabled:opacity-50"
                style={{
                  borderColor: 'var(--accent-primary)',
                  color: 'var(--accent-primary)',
                }}
              >
                <CloudUpload className="h-3.5 w-3.5" />
                <span>IMPOR 6 DATA CONTOH KE CLOUD</span>
              </button>
            )}
          </div>

          {/* Feedback Banner */}
          {feedback && (
            <div
              className="border-b px-5 py-2.5 font-mono text-xs break-words sm:px-6"
              style={{
                borderColor:
                  feedback.type === 'error'
                    ? 'var(--border-secondary)'
                    : 'var(--border-subtle)',
                backgroundColor:
                  feedback.type === 'error'
                    ? 'var(--accent-secondary-dim)'
                    : 'var(--accent-primary-dim)',
                color:
                  feedback.type === 'error'
                    ? 'var(--accent-secondary)'
                    : 'var(--accent-primary)',
              }}
              role="status"
            >
              {feedback.message}
            </div>
          )}

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6">
            {activeTab === 'apps' ? (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Left: Add / Edit Form */}
                <form
                  onSubmit={handleSaveApp}
                  className="space-y-4 lg:col-span-5"
                >
                  <div className="flex items-center justify-between">
                    <h3
                      className="font-mono text-sm font-bold tracking-wider uppercase"
                      style={{ color: 'var(--accent-primary)' }}
                    >
                      {editingId ? 'Edit Modul Web' : 'Tambah Web Baru'}
                    </h3>
                    {editingId && (
                      <button
                        type="button"
                        onClick={resetAppForm}
                        className="font-mono text-xs underline cursor-pointer"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Batal Edit
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block font-mono text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                        Kode Modul
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={24}
                        value={appCode}
                        onChange={(e) => setAppCode(e.target.value)}
                        placeholder="SYS // 07"
                        className="hud-focus chamfer-sm w-full border px-3 py-2 font-mono text-xs outline-none"
                        style={{
                          backgroundColor: 'var(--bg-canvas)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-primary)',
                        }}
                      />
                    </div>

                    <div>
                      <label className="mb-1 block font-mono text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                        Kategori
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={32}
                        value={appCategory}
                        onChange={(e) => setAppCategory(e.target.value)}
                        placeholder="Utilitas"
                        className="hud-focus chamfer-sm w-full border px-3 py-2 font-mono text-xs outline-none"
                        style={{
                          backgroundColor: 'var(--bg-canvas)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-primary)',
                        }}
                      />
                    </div>
                  </div>

                  {/* Quick Category Selector */}
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setAppCategory(cat)}
                        className="chamfer-tag border px-2 py-0.5 font-mono text-[10px] uppercase cursor-pointer"
                        style={{
                          borderColor:
                            appCategory === cat
                              ? 'var(--accent-primary)'
                              : 'var(--border-subtle)',
                          color:
                            appCategory === cat
                              ? 'var(--accent-primary)'
                              : 'var(--text-muted)',
                        }}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div>
                    <label className="mb-1 block font-mono text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                      Nama Web / Tool
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      value={appName}
                      onChange={(e) => setAppName(e.target.value)}
                      placeholder="Contoh: Markdown Pitch Deck"
                      className="hud-focus chamfer-sm w-full border px-3 py-2 font-mono text-xs outline-none"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-mono text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                      URL Aplikasi (https://...)
                    </label>
                    <input
                      type="url"
                      required
                      maxLength={300}
                      value={appUrl}
                      onChange={(e) => setAppUrl(e.target.value)}
                      placeholder="https://tool.domainkamu.com"
                      className="hud-focus chamfer-sm w-full border px-3 py-2 font-mono text-xs outline-none"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block font-mono text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                      Pilih Ikon
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {ICON_OPTIONS.map(({ key, label, Icon }) => {
                        const selected = appIcon === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setAppIcon(key)}
                            className="hud-focus chamfer-sm flex flex-col items-center gap-1 border py-2 font-mono text-[10px] cursor-pointer"
                            style={{
                              borderColor: selected
                                ? 'var(--accent-primary)'
                                : 'var(--border-subtle)',
                              backgroundColor: selected
                                ? 'var(--accent-primary-dim)'
                                : 'var(--bg-canvas)',
                              color: selected
                                ? 'var(--accent-primary)'
                                : 'var(--text-secondary)',
                            }}
                          >
                            <Icon className="h-4 w-4" />
                            <span>{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block font-mono text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                      Deskripsi Singkat (6–240 Karakter)
                    </label>
                    <textarea
                      required
                      rows={3}
                      minLength={6}
                      maxLength={240}
                      value={appDescription}
                      onChange={(e) => setAppDescription(e.target.value)}
                      placeholder="Jelaskan fungsi utama tool dalam 1 kalimat ringkas..."
                      className="hud-focus chamfer-sm w-full border px-3 py-2 text-xs outline-none"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="hud-focus chamfer-btn flex w-full items-center justify-center gap-2 px-4 py-2.5 font-mono text-xs font-semibold tracking-wider cursor-pointer disabled:opacity-50"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--text-on-accent)',
                    }}
                  >
                    {editingId ? (
                      <>
                        <Check className="h-4 w-4" />
                        <span>{saving ? 'MENYIMPAN...' : 'SIMPAN PERUBAHAN'}</span>
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4" />
                        <span>{saving ? 'MENYIMPAN...' : 'TAMBAHKAN KE CLOUD'}</span>
                      </>
                    )}
                  </button>
                </form>

                {/* Right: Existing Web List */}
                <div className="space-y-3 lg:col-span-7">
                  <div className="flex items-center justify-between gap-2">
                    <h3
                      className="font-mono text-sm font-bold tracking-wider uppercase"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      Daftar Web ({apps.length})
                    </h3>
                    <span
                      className="font-mono text-[11px]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {hasCloudApps ? 'SYNC: FIRESTORE' : 'MODE: CONTOH LOKAL'}
                    </span>
                  </div>

                  {!hasCloudApps && (
                    <p
                      className="chamfer-sm border p-3 text-xs"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        backgroundColor: 'var(--bg-canvas)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      Database cloud masih kosong sehingga halaman menampilkan 6 contoh lokal.
                      Tambahkan web baru atau klik <strong>IMPOR 6 DATA CONTOH KE CLOUD</strong> di atas untuk mengedit/menghapusnya di Firestore.
                    </p>
                  )}

                  <div className="space-y-2.5">
                    {apps.map((item) => {
                      const isConfirming = confirmDeleteId === item.id;
                      return (
                        <div
                          key={item.id}
                          className="chamfer-sm flex flex-col justify-between gap-3 border p-3.5 sm:flex-row sm:items-center"
                          style={{
                            borderColor:
                              editingId === item.id
                                ? 'var(--accent-primary)'
                                : 'var(--border-subtle)',
                            backgroundColor: 'var(--bg-canvas)',
                          }}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="mb-1 flex items-center gap-2 font-mono text-[11px]">
                              <span style={{ color: 'var(--text-muted)' }}>{item.code}</span>
                              <span style={{ color: 'var(--text-muted)' }}>·</span>
                              <span style={{ color: 'var(--accent-secondary)' }}>
                                {item.category}
                              </span>
                            </div>
                            <p
                              className="truncate font-mono text-sm font-bold"
                              style={{ color: 'var(--text-primary)' }}
                            >
                              {item.name}
                            </p>
                            <p
                              className="truncate font-mono text-[11px]"
                              style={{ color: 'var(--accent-primary)' }}
                            >
                              {item.url}
                            </p>
                          </div>

                          {hasCloudApps && (
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => startEditApp(item)}
                                className="hud-focus chamfer-sm inline-flex items-center gap-1 border px-2.5 py-1.5 font-mono text-[11px] font-semibold cursor-pointer"
                                style={{
                                  borderColor: 'var(--border-subtle)',
                                  color: 'var(--text-primary)',
                                }}
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                                <span>Edit</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteApp(item.id)}
                                className="hud-focus chamfer-sm inline-flex items-center gap-1 border px-2.5 py-1.5 font-mono text-[11px] font-semibold cursor-pointer"
                                style={{
                                  borderColor: 'var(--border-secondary)',
                                  backgroundColor: isConfirming
                                    ? 'var(--accent-secondary)'
                                    : 'transparent',
                                  color: isConfirming
                                    ? 'var(--text-on-accent)'
                                    : 'var(--accent-secondary)',
                                }}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>{isConfirming ? 'Yakin Hapus?' : 'Hapus'}</span>
                              </button>

                              {isConfirming && (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="font-mono text-[11px] underline cursor-pointer"
                                  style={{ color: 'var(--text-muted)' }}
                                >
                                  Batal
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSaveIdentity}
                className="mx-auto max-w-2xl space-y-4"
              >
                <h3
                  className="font-mono text-sm font-bold tracking-wider uppercase"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  Identitas, Domain &amp; Tautan Portal
                </h3>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-mono text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                      Nama Brand
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={48}
                      value={identityDraft.brandName}
                      onChange={(e) =>
                        setIdentityDraft({ ...identityDraft, brandName: e.target.value })
                      }
                      className="hud-focus chamfer-sm w-full border px-3 py-2 font-mono text-xs outline-none"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-mono text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                      Kode Brand
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={24}
                      value={identityDraft.brandCode}
                      onChange={(e) =>
                        setIdentityDraft({ ...identityDraft, brandCode: e.target.value })
                      }
                      className="hud-focus chamfer-sm w-full border px-3 py-2 font-mono text-xs outline-none"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-mono text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                    Tagline / Bio Singkat
                  </label>
                  <input
                    type="text"
                    required
                    minLength={4}
                    maxLength={200}
                    value={identityDraft.tagline}
                    onChange={(e) =>
                      setIdentityDraft({ ...identityDraft, tagline: e.target.value })
                    }
                    className="hud-focus chamfer-sm w-full border px-3 py-2 text-xs outline-none"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block font-mono text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                      Domain Utama
                    </label>
                    <input
                      type="url"
                      required
                      maxLength={300}
                      value={identityDraft.domain}
                      onChange={(e) =>
                        setIdentityDraft({ ...identityDraft, domain: e.target.value })
                      }
                      className="hud-focus chamfer-sm w-full border px-3 py-2 font-mono text-xs outline-none"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-mono text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                      Versi Sistem
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={24}
                      value={identityDraft.version}
                      onChange={(e) =>
                        setIdentityDraft({ ...identityDraft, version: e.target.value })
                      }
                      className="hud-focus chamfer-sm w-full border px-3 py-2 font-mono text-xs outline-none"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-mono text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                      Hak Cipta
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={48}
                      value={identityDraft.copyrightName}
                      onChange={(e) =>
                        setIdentityDraft({
                          ...identityDraft,
                          copyrightName: e.target.value,
                        })
                      }
                      className="hud-focus chamfer-sm w-full border px-3 py-2 font-mono text-xs outline-none"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block font-mono text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                      URL GitHub
                    </label>
                    <input
                      type="url"
                      required
                      maxLength={300}
                      value={identityDraft.socials.github}
                      onChange={(e) =>
                        setIdentityDraft({
                          ...identityDraft,
                          socials: { ...identityDraft.socials, github: e.target.value },
                        })
                      }
                      className="hud-focus chamfer-sm w-full border px-3 py-2 font-mono text-xs outline-none"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-mono text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                      URL Instagram
                    </label>
                    <input
                      type="url"
                      required
                      maxLength={300}
                      value={identityDraft.socials.instagram}
                      onChange={(e) =>
                        setIdentityDraft({
                          ...identityDraft,
                          socials: {
                            ...identityDraft.socials,
                            instagram: e.target.value,
                          },
                        })
                      }
                      className="hud-focus chamfer-sm w-full border px-3 py-2 font-mono text-xs outline-none"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-mono text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                      Email Kontak
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={160}
                      value={identityDraft.socials.email}
                      onChange={(e) =>
                        setIdentityDraft({
                          ...identityDraft,
                          socials: { ...identityDraft.socials, email: e.target.value },
                        })
                      }
                      className="hud-focus chamfer-sm w-full border px-3 py-2 font-mono text-xs outline-none"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="hud-focus chamfer-btn px-5 py-2.5 font-mono text-xs font-semibold tracking-wider cursor-pointer disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--text-on-accent)',
                  }}
                >
                  {saving ? 'MENYIMPAN...' : 'SIMPAN IDENTITAS KE CLOUD'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

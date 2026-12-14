import { useEffect, useState, type FormEvent } from 'react';
import {
  Atom,
  Check,
  Compass,
  Cpu,
  Edit3,
  KeyRound,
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
  ApiError,
  changeAdminPassword,
  createPortalApp,
  deletePortalApp,
  updatePortalApp,
  updatePortalIdentity,
} from '../services/portalApi';

interface AdminDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  token: string;
  adminUsername: string;
  managedByEnv: boolean;
  identity: PortalIdentity;
  apps: PortalApp[];
  onAppsUpdated: (apps: PortalApp[]) => void;
  onIdentityUpdated: (identity: PortalIdentity) => void;
  onLogout: () => void;
  onSessionExpired: () => void;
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
  token,
  adminUsername,
  managedByEnv,
  identity,
  apps,
  onAppsUpdated,
  onIdentityUpdated,
  onLogout,
  onSessionExpired,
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

  // Password Change State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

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

  const handleApiError = (err: unknown, fallback: string) => {
    if (err instanceof ApiError) {
      if (err.status === 401) {
        onSessionExpired();
        return;
      }
      setFeedback({ type: 'error', message: err.message });
      return;
    }
    setFeedback({ type: 'error', message: fallback });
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
        const res = await updatePortalApp(token, editingId, payload);
        onAppsUpdated(res.apps);
        setFeedback({ type: 'success', message: `Modul "${res.app.name}" berhasil diperbarui.` });
        resetAppForm();
      } else {
        const res = await createPortalApp(token, payload);
        onAppsUpdated(res.apps);
        setFeedback({ type: 'success', message: `Modul "${res.app.name}" berhasil ditambahkan.` });
        resetAppForm();
      }
    } catch (err) {
      handleApiError(err, 'Gagal menyimpan aplikasi.');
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
      const res = await deletePortalApp(token, id);
      onAppsUpdated(res.apps);
      if (editingId === id) resetAppForm();
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', message: 'Modul berhasil dihapus dari portal.' });
    } catch (err) {
      handleApiError(err, 'Gagal menghapus aplikasi.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveIdentity = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await updatePortalIdentity(token, identityDraft);
      onIdentityUpdated(res.identity);
      setFeedback({ type: 'success', message: 'Identitas portal berhasil disimpan.' });
    } catch (err) {
      handleApiError(err, 'Gagal menyimpan identitas portal.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await changeAdminPassword(token, currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setFeedback({ type: 'success', message: 'Password admin berhasil diperbarui.' });
    } catch (err) {
      handleApiError(err, 'Gagal memperbarui password.');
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
                  SESI ADMIN AKTIF · {adminUsername}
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
            className="flex items-center gap-2 border-b px-5 py-2.5 sm:px-6"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-canvas)',
            }}
          >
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
              IDENTITAS &amp; KEAMANAN
            </button>
          </div>

          {/* Feedback Banner */}
          {feedback && (
            <div
              className="border-b px-5 py-2.5 font-mono text-xs sm:px-6"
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
                      value={appUrl}
                      onChange={(e) => setAppUrl(e.target.value)}
                      placeholder="https://tool.masamune.dev"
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
                      Deskripsi Singkat (1–2 Baris)
                    </label>
                    <textarea
                      required
                      rows={3}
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
                        <span>{saving ? 'MENAMBAHKAN...' : 'TAMBAHKAN KE PORTAL'}</span>
                      </>
                    )}
                  </button>
                </form>

                {/* Right: Existing Web List */}
                <div className="space-y-3 lg:col-span-7">
                  <h3
                    className="font-mono text-sm font-bold tracking-wider uppercase"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Daftar Web Terdaftar ({apps.length})
                  </h3>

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
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                {/* Identity Settings */}
                <form
                  onSubmit={handleSaveIdentity}
                  className="space-y-4 lg:col-span-7"
                >
                  <h3
                    className="font-mono text-sm font-bold tracking-wider uppercase"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    Identitas &amp; Tautan Portal
                  </h3>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-mono text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                        Nama Brand
                      </label>
                      <input
                        type="text"
                        required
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

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-mono text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                        Domain Utama
                      </label>
                      <input
                        type="url"
                        required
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
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block font-mono text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                        URL GitHub
                      </label>
                      <input
                        type="url"
                        required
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
                        value={identityDraft.socials.instagram}
                        onChange={(e) =>
                          setIdentityDraft({
                            ...identityDraft,
                            socials: { ...identityDraft.socials, instagram: e.target.value },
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
                        Email
                      </label>
                      <input
                        type="text"
                        required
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
                    {saving ? 'MENYIMPAN...' : 'SIMPAN IDENTITAS'}
                  </button>
                </form>

                {/* Security / Password Change */}
                <div className="space-y-4 lg:col-span-5">
                  <div className="flex items-center gap-2">
                    <KeyRound
                      className="h-4 w-4"
                      style={{ color: 'var(--accent-secondary)' }}
                    />
                    <h3
                      className="font-mono text-sm font-bold tracking-wider uppercase"
                      style={{ color: 'var(--accent-secondary)' }}
                    >
                      Keamanan Password Admin
                    </h3>
                  </div>

                  {managedByEnv ? (
                    <div
                      className="chamfer-sm border p-4 text-xs leading-relaxed"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        backgroundColor: 'var(--bg-canvas)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      Password admin saat ini dikelola melalui secret lingkungan server (
                      <span className="font-mono">ADMIN_PASSCODE</span>). Untuk
                      mengubahnya, perbarui nilai secret pada pengaturan deployment.
                    </div>
                  ) : (
                    <form
                      onSubmit={handleChangePassword}
                      className="chamfer-sm space-y-3 border p-4"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        backgroundColor: 'var(--bg-canvas)',
                      }}
                    >
                      <div>
                        <label className="mb-1 block font-mono text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                          Password Saat Ini
                        </label>
                        <input
                          type="password"
                          required
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          className="hud-focus chamfer-sm w-full border px-3 py-2 font-mono text-xs outline-none"
                          style={{
                            backgroundColor: 'var(--bg-surface)',
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-primary)',
                          }}
                        />
                      </div>

                      <div>
                        <label className="mb-1 block font-mono text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                          Password Baru (Min. 8 Karakter)
                        </label>
                        <input
                          type="password"
                          required
                          minLength={8}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="hud-focus chamfer-sm w-full border px-3 py-2 font-mono text-xs outline-none"
                          style={{
                            backgroundColor: 'var(--bg-surface)',
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-primary)',
                          }}
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={saving}
                        className="hud-focus chamfer-btn w-full border px-4 py-2 font-mono text-xs font-semibold tracking-wider cursor-pointer"
                        style={{
                          borderColor: 'var(--border-secondary)',
                          color: 'var(--accent-secondary)',
                        }}
                      >
                        PERBARUI PASSWORD
                      </button>
                    </form>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

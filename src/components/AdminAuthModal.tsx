import { useEffect, useState } from 'react';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import { LogIn, LogOut, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { ADMIN_BOOTSTRAP_EMAIL } from '../services/firebasePortal';

interface AdminAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  isAdmin: boolean;
  checkingRole: boolean;
}

export function AdminAuthModal({
  isOpen,
  onClose,
  currentUser,
  isAdmin,
  checkingRole,
}: AdminAuthModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: string }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setErrorMsg('Jendela login Google ditutup sebelum proses selesai.');
      } else if (code === 'auth/unauthorized-domain') {
        setErrorMsg(
          'Domain ini belum terdaftar di Firebase Console → Authentication → Settings → Authorized domains.'
        );
      } else {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Gagal melakukan autentikasi Google.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await signOut(auth);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
      style={{ backgroundColor: 'rgba(5, 6, 10, 0.8)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-auth-title"
    >
      <div className="hud-frame hud-frame-cyber-glow chamfer-card w-full max-w-md">
        <div
          className="chamfer-card p-6 sm:p-7"
          style={{ backgroundColor: 'var(--bg-surface)' }}
        >
          {/* Header */}
          <div className="mb-5 flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div
                className="chamfer-sm p-px"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                <div
                  className="chamfer-sm flex h-10 w-10 items-center justify-center"
                  style={{ backgroundColor: 'var(--accent-primary-dim)' }}
                >
                  <ShieldCheck
                    className="h-5 w-5"
                    style={{ color: 'var(--accent-primary)' }}
                  />
                </div>
              </div>
              <div>
                <p
                  className="font-mono text-[11px] tracking-widest uppercase"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  FIREBASE CLOUD AUTH
                </p>
                <h2
                  id="admin-auth-title"
                  className="font-mono text-lg font-bold tracking-tight"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Login Admin Portal
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup jendela login"
              className="hud-focus chamfer-sm p-1.5 cursor-pointer transition-opacity hover:opacity-80"
              style={{
                backgroundColor: 'var(--bg-surface-elevated)',
                color: 'var(--text-secondary)',
              }}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-4">
            <div
              className="chamfer-sm border p-3.5 text-xs leading-relaxed"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-canvas)',
                color: 'var(--text-secondary)',
              }}
            >
              Masuk dengan akun Google admin terverifikasi (
              <span className="font-mono" style={{ color: 'var(--accent-primary)' }}>
                {ADMIN_BOOTSTRAP_EMAIL}
              </span>
              ) untuk menambah, mengedit, atau menghapus web apps langsung ke database cloud Firestore.
            </div>

            {currentUser && !isAdmin && !checkingRole && (
              <div
                className="chamfer-sm flex items-start gap-2 border p-3 text-xs"
                style={{
                  borderColor: 'var(--border-secondary)',
                  backgroundColor: 'var(--accent-secondary-dim)',
                  color: 'var(--accent-secondary)',
                }}
                role="alert"
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">Akses Ditolak</p>
                  <p className="mt-0.5">
                    Akun <span className="font-mono">{currentUser.email}</span> tidak
                    memiliki izin administrator pada portal ini.
                  </p>
                </div>
              </div>
            )}

            {errorMsg && (
              <div
                className="chamfer-sm flex items-start gap-2 border p-3 text-xs"
                style={{
                  borderColor: 'var(--border-secondary)',
                  backgroundColor: 'var(--accent-secondary-dim)',
                  color: 'var(--accent-secondary)',
                }}
                role="alert"
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <p>{errorMsg}</p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="hud-focus chamfer-btn border px-4 py-2 font-mono text-xs font-semibold tracking-wider cursor-pointer"
                style={{
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                BATAL
              </button>

              {currentUser && !isAdmin ? (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSignOut}
                  className="hud-focus chamfer-btn inline-flex items-center gap-2 px-5 py-2 font-mono text-xs font-semibold tracking-wider cursor-pointer disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--accent-secondary)',
                    color: 'var(--text-on-accent)',
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  <span>GANTI AKUN GOOGLE</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting || checkingRole}
                  onClick={handleGoogleSignIn}
                  className="hud-focus chamfer-btn inline-flex items-center gap-2 px-5 py-2 font-mono text-xs font-semibold tracking-wider cursor-pointer disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--text-on-accent)',
                  }}
                >
                  <LogIn className="h-4 w-4" />
                  <span>
                    {submitting || checkingRole
                      ? 'MEMVERIFIKASI...'
                      : 'MASUK DENGAN GOOGLE'}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

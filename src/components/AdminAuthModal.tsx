import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, KeyRound, Lock, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import {
  ApiError,
  bootstrapAdminAccount,
  fetchAdminStatus,
  loginAdminAccount,
  type AdminAuthStatus,
  type AdminLoginResponse,
} from '../services/portalApi';

interface AdminAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticated: (session: AdminLoginResponse) => void;
}

export function AdminAuthModal({
  isOpen,
  onClose,
  onAuthenticated,
}: AdminAuthModalProps) {
  const [status, setStatus] = useState<AdminAuthStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [backendUnavailable, setBackendUnavailable] = useState(false);
  const [lockSeconds, setLockSeconds] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setLoadingStatus(true);
    setErrorMsg(null);
    setBackendUnavailable(false);
    setPassword('');
    setConfirmPassword('');

    fetchAdminStatus(null)
      .then((res) => {
        if (!active) return;
        setStatus(res);
        setUsername(res.defaultUsername || 'admin');
      })
      .catch((err) => {
        if (!active) return;
        setBackendUnavailable(true);
        setErrorMsg(
          err instanceof ApiError
            ? err.message
            : 'Tidak dapat terhubung ke server backend (/api).'
        );
        setStatus({
          configured: true,
          managedByEnv: false,
          defaultUsername: 'admin',
          authenticated: false,
          username: null,
        });
      })
      .finally(() => {
        if (active) setLoadingStatus(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (lockSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setLockSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockSeconds]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isFirstRunSetup = Boolean(status && !status.configured);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting || lockSeconds > 0 || backendUnavailable) return;
    setErrorMsg(null);

    if (isFirstRunSetup) {
      if (password.length < 8) {
        setErrorMsg('Password minimal 8 karakter.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Konfirmasi password tidak cocok.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const result = isFirstRunSetup
        ? await bootstrapAdminAccount(username.trim(), password)
        : await loginAdminAccount(username.trim(), password);
      setPassword('');
      setConfirmPassword('');
      onAuthenticated(result);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
        if (err.retryAfterSeconds && err.retryAfterSeconds > 0) {
          setLockSeconds(err.retryAfterSeconds);
        }
      } else {
        setErrorMsg('Gagal menghubungi server autentikasi.');
      }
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
                  {isFirstRunSetup ? (
                    <KeyRound
                      className="h-5 w-5"
                      style={{ color: 'var(--accent-primary)' }}
                    />
                  ) : (
                    <Lock
                      className="h-5 w-5"
                      style={{ color: 'var(--accent-primary)' }}
                    />
                  )}
                </div>
              </div>
              <div>
                <p
                  className="font-mono text-[11px] tracking-widest uppercase"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  {isFirstRunSetup ? 'INISIALISASI KEAMANAN' : 'AKSES TERPROTEKSI'}
                </p>
                <h2
                  id="admin-auth-title"
                  className="font-mono text-lg font-bold tracking-tight"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {isFirstRunSetup ? 'Aktivasi Admin Portal' : 'Login Admin'}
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

          {loadingStatus ? (
            <div
              className="py-10 text-center font-mono text-xs tracking-wider"
              style={{ color: 'var(--text-secondary)' }}
            >
              MEMERIKSA STATUS KEAMANAN SERVER...
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {isFirstRunSetup && (
                <div
                  className="chamfer-sm border p-3 text-xs leading-relaxed"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--accent-primary-dim)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <div className="mb-1 flex items-center gap-1.5 font-mono font-semibold" style={{ color: 'var(--accent-primary)' }}>
                    <ShieldCheck className="h-4 w-4" />
                    <span>Setup Sekali Pakai</span>
                  </div>
                  Tetapkan password admin awal Anda (minimal 8 karakter). Password
                  akan dienkripsi dengan <span className="font-mono">scrypt</span> di
                  server dan endpoint setup langsung dikunci setelah aktivasi.
                </div>
              )}

              <div>
                <label
                  htmlFor="admin-username"
                  className="mb-1.5 block font-mono text-xs tracking-wider uppercase"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Username
                </label>
                <div className="hud-frame chamfer-sm focus-within:bg-[var(--border-hover)]">
                  <input
                    id="admin-username"
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="chamfer-sm w-full px-3.5 py-2.5 font-mono text-sm outline-none"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="mb-1.5 block font-mono text-xs tracking-wider uppercase"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {isFirstRunSetup ? 'Password Baru' : 'Password'}
                </label>
                <div className="hud-frame chamfer-sm focus-within:bg-[var(--border-hover)]">
                  <div
                    className="chamfer-sm flex items-center pr-2"
                    style={{ backgroundColor: 'var(--bg-canvas)' }}
                  >
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete={isFirstRunSetup ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={isFirstRunSetup ? 'Minimal 8 karakter' : 'Masukkan password'}
                      className="w-full bg-transparent px-3.5 py-2.5 font-mono text-sm outline-none"
                      style={{ color: 'var(--text-primary)' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                      className="hud-focus p-1.5 cursor-pointer"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {isFirstRunSetup && (
                <div>
                  <label
                    htmlFor="admin-password-confirm"
                    className="mb-1.5 block font-mono text-xs tracking-wider uppercase"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Konfirmasi Password
                  </label>
                  <div className="hud-frame chamfer-sm focus-within:bg-[var(--border-hover)]">
                    <input
                      id="admin-password-confirm"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Ulangi password"
                      className="chamfer-sm w-full px-3.5 py-2.5 font-mono text-sm outline-none"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        color: 'var(--text-primary)',
                      }}
                    />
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
                  <div>
                    <p>{errorMsg}</p>
                    {lockSeconds > 0 && (
                      <p className="mt-1 font-mono font-semibold tabular-nums">
                        Terkunci: {lockSeconds} detik
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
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

                <button
                  type="submit"
                  disabled={submitting || lockSeconds > 0 || backendUnavailable}
                  className="hud-focus chamfer-btn px-5 py-2 font-mono text-xs font-semibold tracking-wider cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--text-on-accent)',
                  }}
                >
                  {submitting
                    ? 'MEMPROSES...'
                    : isFirstRunSetup
                      ? 'AKTIFKAN & MASUK'
                      : 'MASUK ADMIN'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

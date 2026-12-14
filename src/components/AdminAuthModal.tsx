import { useEffect, useState, type FormEvent } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  MailCheck,
  RefreshCw,
  ShieldAlert,
  X,
} from 'lucide-react';
import { auth } from '../firebase';
import { resolveAdminEmail } from '../services/firebasePortal';

interface AdminAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  isAdmin: boolean;
  checkingRole: boolean;
  onRefreshAuth: () => Promise<void>;
}

function mapFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: string }).code)
      : '';

  switch (code) {
    case 'auth/operation-not-allowed':
      return 'Provider Email/Password belum diaktifkan di Firebase Console. Aktifkan di Authentication → Sign-in method → Email/Password.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Username atau password salah. Jika baru pertama kali memakai Firebase, gunakan tab SETUP PASSWORD terlebih dahulu.';
    case 'auth/email-already-in-use':
      return 'Akun admin sudah terdaftar. Silakan masuk melalui tab LOGIN ADMIN.';
    case 'auth/weak-password':
      return 'Password terlalu lemah. Gunakan minimal 8 karakter.';
    case 'auth/invalid-email':
      return 'Format username/email tidak valid. Gunakan "admin" atau email admin yang valid.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan gagal. Akun dikunci sementara, silakan tunggu beberapa menit.';
    default:
      return err instanceof Error ? err.message : 'Gagal melakukan autentikasi.';
  }
}

export function AdminAuthModal({
  isOpen,
  onClose,
  currentUser,
  isAdmin,
  checkingRole,
  onRefreshAuth,
}: AdminAuthModalProps) {
  const [mode, setMode] = useState<'login' | 'setup'>('login');
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setPassword('');
    setConfirmPassword('');
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const needsVerification = Boolean(currentUser && !currentUser.emailVerified);
  const unauthorizedAccount = Boolean(
    currentUser && currentUser.emailVerified && !isAdmin && !checkingRole
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);
    setInfoMsg(null);

    const resolvedEmail = resolveAdminEmail(username);
    if (!resolvedEmail.includes('@')) {
      setErrorMsg('Gunakan username "admin" atau alamat email yang valid.');
      return;
    }

    if (mode === 'setup') {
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
      if (mode === 'setup') {
        const cred = await createUserWithEmailAndPassword(
          auth,
          resolvedEmail,
          password
        );
        await sendEmailVerification(cred.user);
        setInfoMsg(
          `Password berhasil dibuat. Link verifikasi telah dikirim ke ${resolvedEmail}—klik link tersebut lalu tekan "Cek Verifikasi".`
        );
        setPassword('');
        setConfirmPassword('');
      } else {
        await signInWithEmailAndPassword(auth, resolvedEmail, password);
        setPassword('');
      }
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    if (!currentUser || submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await sendEmailVerification(currentUser);
      setInfoMsg(
        `Link verifikasi ulang telah dikirim ke ${currentUser.email}. Periksa kotak masuk atau folder spam.`
      );
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckVerification = async () => {
    if (!currentUser || submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await currentUser.reload();
      await onRefreshAuth();
      if (!auth.currentUser?.emailVerified) {
        setErrorMsg('Email belum terverifikasi. Pastikan Anda sudah mengklik tautan di email.');
      }
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    setInfoMsg(null);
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
                  {mode === 'setup' ? (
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
                  AKSES TERPROTEKSI
                </p>
                <h2
                  id="admin-auth-title"
                  className="font-mono text-lg font-bold tracking-tight"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {mode === 'setup' ? 'Aktivasi Password Admin' : 'Login Admin'}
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

          {needsVerification ? (
            <div className="space-y-4">
              <div
                className="chamfer-sm border p-3.5 text-xs leading-relaxed"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--accent-primary-dim)',
                  color: 'var(--text-secondary)',
                }}
              >
                <div
                  className="mb-1 flex items-center gap-1.5 font-mono font-semibold"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  <MailCheck className="h-4 w-4" />
                  <span>Verifikasi Satu Kali Diperlukan</span>
                </div>
                Akun <span className="font-mono">{currentUser?.email}</span> sudah
                masuk, namun perlu verifikasi email satu kali agar aturan keamanan
                Firestore mengizinkan penyimpanan data. Cek inbox/spam lalu klik
                tautan verifikasi.
              </div>

              {infoMsg && (
                <div
                  className="chamfer-sm flex items-start gap-2 border p-3 text-xs"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-canvas)',
                    color: 'var(--accent-primary)',
                  }}
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>{infoMsg}</p>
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

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSignOut}
                  className="hud-focus chamfer-btn inline-flex items-center gap-1.5 border px-3 py-2 font-mono text-xs font-semibold cursor-pointer"
                  style={{
                    borderColor: 'var(--border-secondary)',
                    color: 'var(--accent-secondary)',
                  }}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>KELUAR</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleResendVerification}
                    className="hud-focus chamfer-btn border px-3 py-2 font-mono text-xs font-semibold cursor-pointer"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    KIRIM ULANG
                  </button>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleCheckVerification}
                    className="hud-focus chamfer-btn inline-flex items-center gap-1.5 px-4 py-2 font-mono text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--text-on-accent)',
                    }}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>CEK VERIFIKASI</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Mode Switcher */}
              <div
                className="hud-frame chamfer-sm"
                role="tablist"
                aria-label="Mode Autentikasi Admin"
              >
                <div
                  className="chamfer-sm grid grid-cols-2 p-0.5"
                  style={{ backgroundColor: 'var(--bg-canvas)' }}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'login'}
                    onClick={() => {
                      setMode('login');
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className="hud-focus chamfer-sm py-1.5 font-mono text-xs font-semibold tracking-wider cursor-pointer"
                    style={{
                      backgroundColor:
                        mode === 'login' ? 'var(--accent-primary)' : 'transparent',
                      color:
                        mode === 'login'
                          ? 'var(--text-on-accent)'
                          : 'var(--text-secondary)',
                    }}
                  >
                    LOGIN ADMIN
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'setup'}
                    onClick={() => {
                      setMode('setup');
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className="hud-focus chamfer-sm py-1.5 font-mono text-xs font-semibold tracking-wider cursor-pointer"
                    style={{
                      backgroundColor:
                        mode === 'setup' ? 'var(--accent-primary)' : 'transparent',
                      color:
                        mode === 'setup'
                          ? 'var(--text-on-accent)'
                          : 'var(--text-secondary)',
                    }}
                  >
                    SETUP PASSWORD
                  </button>
                </div>
              </div>

              {mode === 'setup' && (
                <div
                  className="chamfer-sm border p-3 text-xs leading-relaxed"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--accent-primary-dim)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  Daftarkan password pertama untuk username{' '}
                  <span className="font-mono font-semibold" style={{ color: 'var(--accent-primary)' }}>
                    admin
                  </span>
                  . Pastikan provider <strong>Email/Password</strong> sudah diaktifkan di
                  Firebase Console.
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
                    placeholder="admin"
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
                  {mode === 'setup' ? 'Password Baru' : 'Password'}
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
                      autoComplete={
                        mode === 'setup' ? 'new-password' : 'current-password'
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={
                        mode === 'setup' ? 'Minimal 8 karakter' : 'Masukkan password'
                      }
                      className="w-full bg-transparent px-3.5 py-2.5 font-mono text-sm outline-none"
                      style={{ color: 'var(--text-primary)' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? 'Sembunyikan password' : 'Tampilkan password'
                      }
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

              {mode === 'setup' && (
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

              {unauthorizedAccount && (
                <div
                  className="chamfer-sm flex items-start justify-between gap-2 border p-3 text-xs"
                  style={{
                    borderColor: 'var(--border-secondary)',
                    backgroundColor: 'var(--accent-secondary-dim)',
                    color: 'var(--accent-secondary)',
                  }}
                  role="alert"
                >
                  <span>
                    Akun saat ini ({currentUser?.email}) tidak memiliki izin admin.
                  </span>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="font-mono underline shrink-0 cursor-pointer"
                  >
                    Keluar
                  </button>
                </div>
              )}

              {infoMsg && (
                <div
                  className="chamfer-sm flex items-start gap-2 border p-3 text-xs"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--accent-primary-dim)',
                    color: 'var(--accent-primary)',
                  }}
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>{infoMsg}</p>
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
                  disabled={submitting || checkingRole}
                  className="hud-focus chamfer-btn px-5 py-2 font-mono text-xs font-semibold tracking-wider cursor-pointer disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--text-on-accent)',
                  }}
                >
                  {submitting || checkingRole
                    ? 'MEMPROSES...'
                    : mode === 'setup'
                      ? 'AKTIFKAN PASSWORD'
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

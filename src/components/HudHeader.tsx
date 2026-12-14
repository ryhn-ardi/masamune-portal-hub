import { Cpu, Lock, Shield, ShieldCheck, Zap } from 'lucide-react';
import { PortalIdentity } from '../data/portalData';
import { PortalTheme } from '../hooks/useTheme';

interface HudHeaderProps {
  identity: PortalIdentity;
  theme: PortalTheme;
  onSelectTheme: (theme: PortalTheme) => void;
  totalTools: number;
  isAdmin: boolean;
  onOpenAdmin: () => void;
}

export function HudHeader({
  identity,
  theme,
  onSelectTheme,
  totalTools,
  isAdmin,
  onOpenAdmin,
}: HudHeaderProps) {
  return (
    <header
      className="sticky top-0 z-30 border-b backdrop-blur-md transition-colors duration-200"
      style={{
        backgroundColor: 'var(--bg-header)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-4 py-3 sm:gap-4 sm:px-6">
        {/* Brand Wordmark */}
        <a
          href="#top"
          className="hud-focus flex items-center gap-2.5 whitespace-nowrap shrink-0 group sm:gap-3"
        >
          <div
            className="hud-frame chamfer-sm"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <div
              className="chamfer-sm flex h-9 w-9 items-center justify-center"
              style={{ backgroundColor: 'var(--bg-surface)' }}
            >
              <Cpu
                className="h-4 w-4 transition-transform duration-200 group-hover:scale-110"
                style={{ color: 'var(--accent-primary)' }}
              />
            </div>
          </div>
          <div className="flex flex-col">
            <span
              className="font-mono text-sm font-bold tracking-wider sm:text-lg"
              style={{ color: 'var(--text-primary)' }}
            >
              {identity.brandName}
            </span>
          </div>
        </a>

        {/* Status Indikator Singkat (Desktop) */}
        <div
          className="hidden lg:flex items-center gap-3 font-mono text-xs tracking-wider whitespace-nowrap shrink-0"
          style={{ color: 'var(--text-secondary)' }}
        >
          <span className="inline-flex items-center gap-2">
            <span
              className="inline-block h-2 w-2 rotate-45"
              style={{
                backgroundColor: 'var(--accent-primary)',
                boxShadow:
                  theme === 'cyber' ? '0 0 8px var(--accent-primary)' : 'none',
              }}
              aria-hidden="true"
            />
            <span style={{ color: 'var(--accent-primary)' }}>ONLINE</span>
          </span>
          <span aria-hidden="true" style={{ color: 'var(--text-muted)' }}>
            /
          </span>
          <span className="tabular-nums">
            {String(totalTools).padStart(2, '0')} MODUL AKTIF
          </span>
        </div>

        {/* Right Controls: Theme Switcher + Admin Trigger */}
        <div className="flex items-center gap-2 shrink-0 sm:gap-2.5">
          {/* Tactical Theme Switcher */}
          <div
            className="hud-frame chamfer-sm shrink-0"
            role="group"
            aria-label="Pengubah Tema Antarmuka"
          >
            <div
              className="chamfer-sm flex items-center p-0.5"
              style={{ backgroundColor: 'var(--bg-surface)' }}
            >
              <button
                type="button"
                onClick={() => onSelectTheme('cyber')}
                aria-pressed={theme === 'cyber'}
                className="hud-focus chamfer-sm flex items-center gap-1.5 px-2 py-1.5 font-mono text-[10px] font-semibold tracking-wider whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer sm:px-3 sm:text-xs"
                style={{
                  backgroundColor:
                    theme === 'cyber' ? 'var(--accent-primary)' : 'transparent',
                  color:
                    theme === 'cyber'
                      ? 'var(--text-on-accent)'
                      : 'var(--text-secondary)',
                }}
              >
                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">NEON CYBER</span>
                <span className="sm:hidden">CYBER</span>
              </button>

              <button
                type="button"
                onClick={() => onSelectTheme('techwear')}
                aria-pressed={theme === 'techwear'}
                className="hud-focus chamfer-sm flex items-center gap-1.5 px-2 py-1.5 font-mono text-[10px] font-semibold tracking-wider whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer sm:px-3 sm:text-xs"
                style={{
                  backgroundColor:
                    theme === 'techwear' ? 'var(--accent-primary)' : 'transparent',
                  color:
                    theme === 'techwear'
                      ? 'var(--text-on-accent)'
                      : 'var(--text-secondary)',
                }}
              >
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                <span>TECHWEAR</span>
              </button>
            </div>
          </div>

          {/* Admin Access Button */}
          <button
            type="button"
            onClick={onOpenAdmin}
            aria-label={isAdmin ? 'Buka Konsol Kelola Web' : 'Login Admin'}
            className="hud-focus hud-frame chamfer-sm shrink-0 cursor-pointer transition-colors hover:bg-[var(--border-hover)]"
            style={{
              backgroundColor: isAdmin
                ? 'var(--accent-primary)'
                : 'var(--border-subtle)',
            }}
          >
            <span
              className="chamfer-sm flex items-center gap-1.5 px-2.5 py-1.5 font-mono text-[10px] font-semibold tracking-wider whitespace-nowrap sm:px-3 sm:text-xs"
              style={{
                backgroundColor: isAdmin
                  ? 'var(--accent-primary-dim)'
                  : 'var(--bg-surface)',
                color: isAdmin
                  ? 'var(--accent-primary)'
                  : 'var(--text-secondary)',
              }}
            >
              {isAdmin ? (
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{isAdmin ? 'KELOLA' : 'ADMIN'}</span>
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}

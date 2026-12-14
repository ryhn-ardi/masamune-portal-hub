import {
  ArrowUpRight,
  Atom,
  Compass,
  Cpu,
  Languages,
  Layers,
  QrCode,
  Terminal,
  Waves,
} from 'lucide-react';
import { AppIconKey, PortalApp } from '../data/portalData';
import { getSafeExternalHref } from '../services/firebasePortal';

interface AppCardProps {
  app: PortalApp;
}

const ICON_MAP: Record<AppIconKey, typeof Terminal> = {
  terminal: Terminal,
  qr: QrCode,
  atom: Atom,
  languages: Languages,
  waves: Waves,
  layers: Layers,
  cpu: Cpu,
  compass: Compass,
};

function formatHostname(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname;
  } catch {
    return rawUrl.replace(/^https?:\/\//, '');
  }
}

export function AppCard({ app }: AppCardProps) {
  const IconComponent = ICON_MAP[app.icon] ?? Terminal;
  const hostname = formatHostname(app.url);
  const safeUrl = getSafeExternalHref(app.url);

  return (
    <article className="hud-card-group h-full">
      <div className="hud-frame hud-frame-cyber-glow chamfer-card h-full transition-transform duration-200 hover:-translate-y-0.5">
        <div className="hud-frame-inner chamfer-card flex h-full flex-col justify-between p-5 sm:p-6">
          {/* Top Metadata & Category Badge */}
          <div>
            <div className="mb-5 flex items-center justify-between gap-3">
              <span
                className="font-mono text-xs font-semibold tracking-widest tabular-nums"
                style={{ color: 'var(--text-muted)' }}
              >
                {app.code}
              </span>

              <div
                className="chamfer-tag p-px"
                style={{ backgroundColor: 'var(--border-secondary)' }}
              >
                <span
                  className="chamfer-tag block px-2.5 py-0.5 font-mono text-[11px] font-semibold tracking-wider uppercase whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--accent-secondary-dim)',
                    color: 'var(--accent-secondary)',
                  }}
                >
                  {app.category}
                </span>
              </div>
            </div>

            {/* Icon & Title */}
            <div className="mb-3 flex items-center gap-3.5">
              <div
                className="chamfer-sm p-px shrink-0"
                style={{ backgroundColor: 'var(--border-subtle)' }}
              >
                <div
                  className="chamfer-sm flex h-10 w-10 items-center justify-center"
                  style={{ backgroundColor: 'var(--accent-primary-dim)' }}
                >
                  <IconComponent
                    className="h-5 w-5"
                    style={{ color: 'var(--accent-primary)' }}
                    aria-hidden="true"
                  />
                </div>
              </div>

              <h2
                className="font-mono text-base font-bold tracking-tight sm:text-lg"
                style={{ color: 'var(--text-primary)' }}
              >
                {app.name}
              </h2>
            </div>

            {/* 2-Line Description */}
            <p
              className="line-clamp-2 text-sm leading-relaxed"
              style={{ color: 'var(--text-secondary)' }}
            >
              {app.description}
            </p>
          </div>

          {/* Tactical Divider & Action Footer */}
          <div className="mt-6">
            <div
              className="mb-4 h-px w-full"
              style={{ backgroundColor: 'var(--border-subtle)' }}
              aria-hidden="true"
            />

            <div className="flex items-center justify-between gap-3">
              <span
                className="truncate font-mono text-[11px]"
                style={{ color: 'var(--text-muted)' }}
                title={safeUrl}
              >
                {hostname}
              </span>

              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hud-focus chamfer-btn p-px shrink-0 transition-transform duration-150 active:scale-[0.98]"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                <span
                  className="chamfer-btn inline-flex items-center gap-1.5 px-3.5 py-2 font-mono text-xs font-semibold tracking-wider whitespace-nowrap transition-colors duration-150 hover:bg-[var(--accent-primary)] hover:text-[var(--text-on-accent)]"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--accent-primary)',
                  }}
                >
                  <span>[ BUKA APLIKASI</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>]</span>
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

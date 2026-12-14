import { Github, Globe, Instagram, Mail } from 'lucide-react';
import { PortalIdentity } from '../data/portalData';
import { PortalTheme } from '../hooks/useTheme';
import { getSafeExternalHref, getSafeMailtoHref } from '../services/firebasePortal';

interface HudFooterProps {
  identity: PortalIdentity;
  theme: PortalTheme;
}

export function HudFooter({ identity, theme }: HudFooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer
      className="mt-16 border-t"
      style={{ borderColor: 'var(--border-subtle)' }}
    >
      {theme === 'techwear' && (
        <div className="techwear-hazard-strip h-1.5 w-full opacity-60" aria-hidden="true" />
      )}

      <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-4 px-4 py-6 sm:flex-row sm:items-center sm:px-6">
        {/* Copyright & System Version */}
        <div
          className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs"
          style={{ color: 'var(--text-muted)' }}
        >
          <span style={{ color: 'var(--text-secondary)' }}>
            © {year} {identity.copyrightName}
          </span>
          <span aria-hidden="true">//</span>
          <span>{identity.version}</span>
          <span aria-hidden="true">//</span>
          <a
            href={getSafeExternalHref(identity.domain)}
            target="_blank"
            rel="noopener noreferrer"
            className="hud-focus inline-flex items-center gap-1 transition-colors hover:underline"
            style={{ color: 'var(--accent-primary)' }}
          >
            <Globe className="h-3 w-3" aria-hidden="true" />
            <span>{identity.domain.replace(/^https?:\/\//, '')}</span>
          </a>
        </div>

        {/* Profile Links */}
        <nav
          aria-label="Tautan Profil"
          className="flex items-center gap-5 font-mono text-xs"
        >
          <a
            href={getSafeExternalHref(identity.socials.github)}
            target="_blank"
            rel="noopener noreferrer"
            className="hud-focus inline-flex items-center gap-1.5 whitespace-nowrap transition-colors duration-150 hover:text-[var(--accent-primary)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Github className="h-3.5 w-3.5" aria-hidden="true" />
            <span>GitHub</span>
          </a>

          <a
            href={getSafeExternalHref(identity.socials.instagram)}
            target="_blank"
            rel="noopener noreferrer"
            className="hud-focus inline-flex items-center gap-1.5 whitespace-nowrap transition-colors duration-150 hover:text-[var(--accent-primary)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Instagram className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Instagram</span>
          </a>

          <a
            href={getSafeMailtoHref(identity.socials.email)}
            className="hud-focus inline-flex items-center gap-1.5 whitespace-nowrap transition-colors duration-150 hover:text-[var(--accent-primary)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Email</span>
          </a>
        </nav>
      </div>
    </footer>
  );
}

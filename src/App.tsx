/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { ExternalLink, RotateCcw, Terminal } from 'lucide-react';
import { AdminAuthModal } from './components/AdminAuthModal';
import { AdminDashboardModal } from './components/AdminDashboardModal';
import { AppCard } from './components/AppCard';
import { ControlBar } from './components/ControlBar';
import { HudFooter } from './components/HudFooter';
import { HudHeader } from './components/HudHeader';
import {
  PORTAL_APPS,
  PORTAL_IDENTITY,
  type PortalApp,
  type PortalIdentity,
} from './data/portalData';
import { auth } from './firebase';
import { useTheme } from './hooks/useTheme';
import {
  checkIsAdminUser,
  getSafeExternalHref,
  loadCloudPortalSnapshot,
} from './services/firebasePortal';

export default function App() {
  const { theme, setTheme } = useTheme();
  const [identity, setIdentity] = useState<PortalIdentity>(PORTAL_IDENTITY);
  const [apps, setApps] = useState<PortalApp[]>(PORTAL_APPS);
  const [hasCloudApps, setHasCloudApps] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('Semua');

  // Firebase Auth & Admin State
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingRole, setCheckingRole] = useState(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [dashboardOpen, setDashboardOpen] = useState(false);

  const evaluateUserRole = async (user: User | null) => {
    setCurrentUser(user);
    if (!user) {
      setIsAdmin(false);
      setAuthReady(true);
      return;
    }
    setCheckingRole(true);
    try {
      const adminOk = await checkIsAdminUser(user);
      setIsAdmin(adminOk);
      if (adminOk && authModalOpen) {
        setAuthModalOpen(false);
        setDashboardOpen(true);
      }
    } finally {
      setCheckingRole(false);
      setAuthReady(true);
    }
  };

  // Subscribe to Firebase Auth readiness
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      void evaluateUserRole(user);
    });
    return unsubscribe;
  }, [authModalOpen]);

  // Load portal data from Firestore once auth SDK is ready
  useEffect(() => {
    if (!authReady) return;
    let active = true;
    loadCloudPortalSnapshot()
      .then((snapshot) => {
        if (!active) return;
        setIdentity(snapshot.identity);
        setApps(snapshot.apps);
        setHasCloudApps(snapshot.hasCloudApps);
      })
      .catch((err) => {
        console.error('Gagal memuat snapshot Firestore:', err);
      });
    return () => {
      active = false;
    };
  }, [authReady]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(apps.map((app) => app.category)));
    return ['Semua', ...unique];
  }, [apps]);

  useEffect(() => {
    if (activeCategory !== 'Semua' && !categories.includes(activeCategory)) {
      setActiveCategory('Semua');
    }
  }, [categories, activeCategory]);

  const filteredApps = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    return apps.filter((app) => {
      const matchesCategory =
        activeCategory === 'Semua' || app.category === activeCategory;
      if (!matchesCategory) return false;

      if (!normalizedQuery) return true;
      return (
        app.name.toLowerCase().includes(normalizedQuery) ||
        app.description.toLowerCase().includes(normalizedQuery) ||
        app.category.toLowerCase().includes(normalizedQuery) ||
        app.code.toLowerCase().includes(normalizedQuery) ||
        app.url.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [apps, searchQuery, activeCategory]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setActiveCategory('Semua');
  };

  const handleOpenAdmin = () => {
    if (currentUser && isAdmin) {
      setDashboardOpen(true);
    } else {
      setAuthModalOpen(true);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setDashboardOpen(false);
  };

  return (
    <div
      id="top"
      className="hud-grid-bg flex min-h-screen flex-col transition-colors duration-200"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        color: 'var(--text-primary)',
      }}
    >
      <HudHeader
        identity={identity}
        theme={theme}
        onSelectTheme={setTheme}
        totalTools={apps.length}
        isAdmin={Boolean(currentUser && isAdmin)}
        onOpenAdmin={handleOpenAdmin}
      />

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 pt-8 pb-6 sm:px-6 sm:pt-12">
        {/* Identity & Tactical Intro Strip */}
        <section aria-label="Identitas Portal" className="mb-8 sm:mb-10">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <div className="mb-3 flex flex-wrap items-center gap-3 font-mono text-xs tracking-widest">
                <span style={{ color: 'var(--accent-primary)' }}>
                  {identity.brandCode}
                </span>
                <span aria-hidden="true" style={{ color: 'var(--text-muted)' }}>
                  //
                </span>
                <span style={{ color: 'var(--text-muted)' }}>
                  DIREKTORI WEB APPS &amp; TOOLS
                </span>
                <span
                  className="inline-flex items-center gap-1.5 lg:hidden"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  <span aria-hidden="true" style={{ color: 'var(--text-muted)' }}>
                    ·
                  </span>
                  <span>ONLINE</span>
                </span>
              </div>

              <h1
                className="font-mono text-2xl font-bold tracking-tight text-balance sm:text-4xl"
                style={{ color: 'var(--text-primary)' }}
              >
                {identity.brandName}
              </h1>

              <p
                className="mt-2.5 text-sm leading-relaxed sm:text-base"
                style={{ color: 'var(--text-secondary)' }}
              >
                {identity.tagline}
              </p>
            </div>

            {/* Domain & Mode Indicator */}
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href={getSafeExternalHref(identity.domain)}
                target="_blank"
                rel="noopener noreferrer"
                className="hud-focus hud-frame chamfer-sm inline-block transition-colors duration-150 hover:bg-[var(--border-hover)]"
              >
                <span
                  className="chamfer-sm inline-flex items-center gap-2 px-3.5 py-2 font-mono text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span style={{ color: 'var(--text-muted)' }}>DOMAIN:</span>
                  <span style={{ color: 'var(--accent-primary)' }}>
                    {identity.domain.replace(/^https?:\/\//, '')}
                  </span>
                  <ExternalLink
                    className="h-3.5 w-3.5"
                    style={{ color: 'var(--accent-primary)' }}
                    aria-hidden="true"
                  />
                </span>
              </a>
            </div>
          </div>

          {/* Tactical Hairline Divider */}
          <div className="mt-7 flex items-center gap-2" aria-hidden="true">
            <div
              className="h-1.5 w-8"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            />
            <div
              className="h-px flex-1"
              style={{ backgroundColor: 'var(--border-subtle)' }}
            />
            <div
              className="h-1.5 w-3"
              style={{ backgroundColor: 'var(--accent-secondary)' }}
            />
          </div>
        </section>

        {/* Search & Category Filter Control Bar */}
        <ControlBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          categories={categories}
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
          filteredCount={filteredApps.length}
          totalCount={apps.length}
        />

        {/* App Cards Grid */}
        {filteredApps.length > 0 ? (
          <section
            aria-label="Daftar Aplikasi dan Tools"
            className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6"
          >
            {filteredApps.map((app) => (
              <AppCard key={app.id} app={app} />
            ))}
          </section>
        ) : (
          <section
            aria-label="Tidak ada hasil"
            className="hud-frame chamfer-card mx-auto max-w-lg"
          >
            <div
              className="chamfer-card flex flex-col items-center px-6 py-12 text-center"
              style={{ backgroundColor: 'var(--bg-surface)' }}
            >
              <div
                className="chamfer-sm mb-4 p-px"
                style={{ backgroundColor: 'var(--border-secondary)' }}
              >
                <div
                  className="chamfer-sm flex h-11 w-11 items-center justify-center"
                  style={{ backgroundColor: 'var(--accent-secondary-dim)' }}
                >
                  <Terminal
                    className="h-5 w-5"
                    style={{ color: 'var(--accent-secondary)' }}
                    aria-hidden="true"
                  />
                </div>
              </div>

              <h2
                className="font-mono text-base font-bold tracking-wide"
                style={{ color: 'var(--text-primary)' }}
              >
                MODUL TIDAK DITEMUKAN
              </h2>
              <p
                className="mt-2 max-w-sm text-sm"
                style={{ color: 'var(--text-secondary)' }}
              >
                Tidak ada web app yang cocok dengan kata kunci &ldquo;{searchQuery}&rdquo;
                pada kategori {activeCategory}.
              </p>

              <button
                type="button"
                onClick={handleResetFilters}
                className="hud-focus chamfer-btn mt-6 p-px cursor-pointer"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                <span
                  className="chamfer-btn inline-flex items-center gap-2 px-4 py-2 font-mono text-xs font-semibold tracking-wider transition-colors hover:bg-[var(--accent-primary)] hover:text-[var(--text-on-accent)]"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--accent-primary)',
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>RESET FILTER</span>
                </span>
              </button>
            </div>
          </section>
        )}
      </main>

      <HudFooter identity={identity} theme={theme} />

      <AdminAuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        currentUser={currentUser}
        isAdmin={isAdmin}
        checkingRole={checkingRole}
        onRefreshAuth={() => evaluateUserRole(auth.currentUser)}
      />

      {currentUser && isAdmin && (
        <AdminDashboardModal
          isOpen={dashboardOpen}
          onClose={() => setDashboardOpen(false)}
          adminUid={currentUser.uid}
          adminEmail={currentUser.email || 'Admin'}
          identity={identity}
          apps={apps}
          hasCloudApps={hasCloudApps}
          onAppsUpdated={(nextApps, cloudFlag) => {
            setApps(nextApps);
            setHasCloudApps(cloudFlag);
          }}
          onIdentityUpdated={setIdentity}
          onLogout={handleLogout}
        />
      )}
    </div>
  );
}

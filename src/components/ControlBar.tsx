import { Search, X } from 'lucide-react';

interface ControlBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  categories: string[];
  activeCategory: string;
  onCategoryChange: (category: string) => void;
  filteredCount: number;
  totalCount: number;
}

export function ControlBar({
  searchQuery,
  onSearchChange,
  categories,
  activeCategory,
  onCategoryChange,
  filteredCount,
  totalCount,
}: ControlBarProps) {
  return (
    <section
      aria-label="Pencarian dan Filter Aplikasi"
      className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
    >
      {/* Search Input HUD */}
      <div className="w-full lg:max-w-md">
        <div
          className="hud-frame hud-frame-cyber-glow chamfer-sm focus-within:bg-[var(--border-hover)]"
        >
          <div
            className="chamfer-sm flex items-center gap-3 px-3.5 py-2.5"
            style={{ backgroundColor: 'var(--bg-surface)' }}
          >
            <Search
              className="h-4 w-4 shrink-0"
              style={{ color: 'var(--accent-primary)' }}
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari nama tool, kategori, atau deskripsi..."
              aria-label="Cari tool atau web app"
              className="w-full bg-transparent font-mono text-sm outline-none placeholder:opacity-60"
              style={{ color: 'var(--text-primary)' }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Hapus kata kunci pencarian"
                className="hud-focus flex h-6 w-6 shrink-0 items-center justify-center cursor-pointer transition-opacity hover:opacity-80"
                style={{ color: 'var(--accent-secondary)' }}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Category Filter Buttons & Result Readout */}
      <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-end">
        <div
          className="flex flex-wrap items-center gap-2"
          role="tablist"
          aria-label="Filter Kategori Tool"
        >
          {categories.map((category) => {
            const isActive = activeCategory === category;
            return (
              <div
                key={category}
                className="hud-frame chamfer-sm"
                style={{
                  backgroundColor: isActive
                    ? 'var(--accent-primary)'
                    : 'var(--border-subtle)',
                }}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onCategoryChange(category)}
                  className="hud-focus chamfer-sm px-3.5 py-2 font-mono text-xs font-semibold tracking-wider uppercase whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
                  style={{
                    backgroundColor: isActive
                      ? 'var(--accent-primary)'
                      : 'var(--bg-surface)',
                    color: isActive
                      ? 'var(--text-on-accent)'
                      : 'var(--text-secondary)',
                  }}
                >
                  {category}
                </button>
              </div>
            );
          })}
        </div>

        <div
          className="font-mono text-xs tabular-nums whitespace-nowrap shrink-0 pl-1"
          style={{ color: 'var(--text-muted)' }}
        >
          [{String(filteredCount).padStart(2, '0')}/
          {String(totalCount).padStart(2, '0')}]
        </div>
      </div>
    </section>
  );
}

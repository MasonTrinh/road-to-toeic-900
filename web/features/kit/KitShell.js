'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PALETTES } from '@/features/appearance/palettes';
import { Input } from '@/shared/ui/atoms/Input';
import { Select } from '@/shared/ui/atoms/Select';
import { ENTRIES, GROUPS } from './registry';

export function KitShell({ initialPalette, children }) {
  const pathname = usePathname();
  const [query, setQuery] = useState('');
  const [palette, setPalette] = useState(initialPalette);
  const found = ENTRIES.filter((entry) => entry.name.toLowerCase().includes(query.trim().toLowerCase()));

  // Colour preview only: no cookie is written, so the app keeps its palette.
  function preview(id) {
    setPalette(id);
    document.documentElement.dataset.palette = id;
  }

  return (
    <div className="kit-shell">
      <header className="kit-bar">
        <Link href="/kit" className="kit-brand">
          TOEIC <b>900</b> UI kit
        </Link>
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search components…"
          aria-label="Search components"
        />
        <Select value={palette} onChange={(e) => preview(e.target.value)} aria-label="Palette">
          {PALETTES.map(({ id, label }) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </Select>
        <a href="/lessons" className="kit-back">
          Open app ↗
        </a>
      </header>
      <aside className="kit-side" aria-label="Components">
        {GROUPS.map((group) => {
          const items = found.filter((entry) => entry.group === group);
          return (
            items.length > 0 && (
              <div key={group}>
                <h2>{group}</h2>
                {items.map((entry) => (
                  <Link
                    key={entry.slug}
                    href={`/kit/${entry.slug}`}
                    aria-current={pathname === `/kit/${entry.slug}` ? 'page' : undefined}
                  >
                    {entry.name}
                  </Link>
                ))}
              </div>
            )
          );
        })}
        {!found.length && <p className="caption">No component matches “{query}”.</p>}
      </aside>
      <main className="kit-main">{children}</main>
    </div>
  );
}

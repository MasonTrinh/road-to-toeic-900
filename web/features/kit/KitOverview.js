'use client';

import Link from 'next/link';
import { Card } from '@/shared/ui/atoms/Card';
import { ENTRIES, GROUPS } from './registry';

export function KitOverview() {
  return (
    <article className="kit-doc">
      <header>
        <h1>UI kit</h1>
        <p>
          The real components of the app, with the code to use them. Check here before writing anything new. Rules for
          agents: <code>docs/ui-kit.md</code>.
        </p>
      </header>
      {GROUPS.map((group) => (
        <section key={group}>
          <h2>{group}</h2>
          <div className="kit-index">
            {ENTRIES.filter((entry) => entry.group === group).map((entry) => (
              <Link key={entry.slug} href={`/kit/${entry.slug}`}>
                <Card>
                  <strong>{entry.name}</strong>
                  <p className="caption">{entry.use}</p>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </article>
  );
}

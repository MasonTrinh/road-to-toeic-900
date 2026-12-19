'use client';

// One page per component: demo → code → props.

import { useState } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Button } from '@/shared/ui/atoms/Button';
import { ENTRIES } from './registry';

export function KitEntry({ slug }) {
  const at = ENTRIES.findIndex((item) => item.slug === slug);
  if (at < 0) notFound();
  const entry = ENTRIES[at];
  const previous = ENTRIES[at - 1];
  const next = ENTRIES[at + 1];

  return (
    <article className="kit-doc" key={entry.slug}>
      <header>
        <p className="kit-group">{entry.group}</p>
        <h1>{entry.name}</h1>
        <p>{entry.use}</p>
      </header>

      {entry.from && <Code label="Import" code={entry.from} />}

      {entry.examples.map(({ title, Demo, code }) => (
        <section key={title}>
          <h2>{title}</h2>
          <div className="kit-example">
            <div className="kit-preview">
              <Demo />
            </div>
            <Code label="Code" code={code} />
          </div>
        </section>
      ))}

      {entry.props && (
        <section>
          <h2>Props</h2>
          <div className="kit-table">
            <table>
              <thead>
                <tr>
                  <th>Prop</th>
                  <th>Type</th>
                  <th>Default</th>
                  <th>What it does</th>
                </tr>
              </thead>
              <tbody>
                {entry.props.map(([name, type, fallback, about]) => (
                  <tr key={name}>
                    <td>
                      <code>{name}</code>
                    </td>
                    <td>
                      <code>{type}</code>
                    </td>
                    <td>{fallback ? <code>{fallback}</code> : '—'}</td>
                    <td>{about}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <nav className="kit-pager">
        {previous ? <Link href={`/kit/${previous.slug}`}>← {previous.name}</Link> : <span />}
        {next && <Link href={`/kit/${next.slug}`}>{next.name} →</Link>}
      </nav>
    </article>
  );
}

function Code({ label, code }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
  }
  return (
    <div className="kit-code">
      <pre aria-label={label}>
        <code>{code}</code>
      </pre>
      <Button size="sm" onClick={copy}>
        {copied ? 'Copied' : 'Copy'}
      </Button>
    </div>
  );
}

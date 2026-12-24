'use client';

// Kit entries: shared/ui/templates.

import { useState } from 'react';
import { Button } from '@/shared/ui/atoms/Button';
import { Card } from '@/shared/ui/atoms/Card';
import { Select } from '@/shared/ui/atoms/Select';
import { PageHeader } from '@/shared/ui/molecules/PageHeader';
import { ErrorScreen } from '@/shared/ui/templates/ErrorScreen';
import { ScreenLayout } from '@/shared/ui/templates/ScreenLayout';
import { SplitPane } from '@/shared/ui/templates/SplitPane';
import { CHILDREN, CLASSNAME, entry, example, lines } from './helpers';

function ErrorScreenDemo() {
  const [kind, setKind] = useState('404');
  return (
    <div style={{ width: '100%' }}>
      <Select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Kind">
        {ERROR_KINDS.map((id) => (
          <option key={id} value={id}>
            {id}
          </option>
        ))}
      </Select>
      <ErrorScreen
        compact
        kind={kind}
        onRetry={() => {}}
        onSignIn={() => {}}
        details={
          kind === 'server' || kind === 'crash' ? 'status: 503\nwhere:  GET /app/v1/days\nid:     a41f-9c20' : undefined
        }
      />
    </div>
  );
}

const ERROR_KINDS = ['404', 'offline', 'server', 'signedout', 'slow', 'crash'];

function SplitDemo() {
  return (
    <div className="kit-frame">
      <ScreenLayout>
        <SplitPane ratio="half" aside={<Card>{lines('Passage', 6)}</Card>}>
          {lines('Question', 6)}
        </SplitPane>
      </ScreenLayout>
    </div>
  );
}

function ScreenDemo() {
  return (
    <div className="kit-frame">
      <ScreenLayout
        header={<PageHeader eyebrow="Day 1" title="Practice" />}
        footer={
          <>
            <Button>Previous</Button>
            <Button variant="primary">Next</Button>
          </>
        }
      >
        {lines('Row', 8)}
      </ScreenLayout>
    </div>
  );
}

export const TEMPLATES_ENTRIES = [
  entry(
    'screen-layout',
    'ScreenLayout',
    'Layouts',
    'templates',
    'Working screen: header, toolbar and footer stay put, only the body scrolls (windows 1081px wide and up; narrower ones scroll the page).',
    [
      example(
        'Fixed header and footer',
        ScreenDemo,
        '<ScreenLayout header={<PageHeader … />} toolbar={<StepList … />}\n  footer={<><Button>Previous</Button><Button variant="primary">Next</Button></>}>\n  …\n</ScreenLayout>',
      ),
    ],
    [
      ['header', 'node', '', 'Usually PageHeader.'],
      ['toolbar', 'node', '', 'Row under the header, e.g. StepList.'],
      ['footer', 'node', '', 'Sticky action bar.'],
      ['rootRef', 'ref', '', 'Ref of the root element.'],
      CLASSNAME,
      ['children', 'node', '', 'Scrolling body.'],
    ],
  ),
  entry(
    'split-pane',
    'SplitPane',
    'Layouts',
    'templates',
    'Material on the left, work on the right, each column scrolls on its own inside ScreenLayout. Stacks under 1081px.',
    [
      example(
        'Two columns',
        SplitDemo,
        '<ScreenLayout>\n  <SplitPane ratio="half" aside={<Card>…</Card>}>\n    …\n  </SplitPane>\n</ScreenLayout>',
      ),
    ],
    [
      ['aside', 'node', '', 'Left column. Empty means one column.'],
      ['ratio', "'narrow' | 'half' | 'wide'", "'narrow'", 'Left share: 39, 48 or 52%.'],
      ['contentKey', 'string', '', 'Change it to scroll the right column back to the top.'],
      ['asideClassName', 'string', '', 'Extra class, left column.'],
      ['mainClassName', 'string', '', 'Extra class, right column.'],
      CLASSNAME,
      CHILDREN,
    ],
  ),
  entry(
    'error-screen',
    'ErrorScreen',
    'Display',
    'templates',
    "A whole screen that failed: wrong address, load failed, signed out, crash. Next's not-found.js and error.js render it; screens use it with errorKind().",
    [
      example(
        'Every kind',
        ErrorScreenDemo,
        "import { errorDetails, errorKind } from '@/adapters/errors';\n\nif (error) return <ErrorScreen kind={errorKind(error)} onRetry={reload} details={errorDetails(error, 'GET /app/v1/days')} />;",
      ),
    ],
    [
      [
        'kind',
        "'404' | 'offline' | 'server' | 'signedout' | 'slow' | 'crash'",
        "'crash'",
        'Which picture, words and buttons. Get it from errorKind(error).',
      ],
      ['onRetry', 'function', '', 'Adds Try again. For `crash` the default is a page reload.'],
      ['onSignIn', 'function', '', 'Sign in with Google, for kind `signedout`.'],
      ['onBack', 'function', '', 'Go back. Default: the browser back.'],
      ['details', 'string', '', 'Text for support, with a Copy button.'],
      ['compact', 'boolean', 'false', 'Inside a screen instead of a whole page.'],
      ['homeHref', 'string', "'/lessons'", 'Where Go to my lessons leads.'],
    ],
  ),
];

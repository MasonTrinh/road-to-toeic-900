'use client';

// Step-by-step guide for saving words from any website with the browser extension.

import { PageHeader } from '@/shared/ui/molecules/PageHeader';
import { Button } from '@/shared/ui/atoms/Button';
import { CopyAddress } from './CopyAddress';
import { ApiKey } from './ApiKey';
import { DownloadUnzipArt, KeyArt, LoadExtensionArt, UseArt } from './GuideArt';

export const EXTENSION_ZIP = '/extension/road-to-toeic-extension.zip';

/** Guide to the browser extension. */
export function ExtensionGuideScreen() {
  const steps = [
    {
      Art: DownloadUnzipArt,
      title: 'Download and unzip',
      text: 'Download the file below, then open the .zip so you get a folder. Keep that folder: Chrome reads the extension from it.',
      extra: (
        <Button variant="primary" href={EXTENSION_ZIP} download prefetch={false}>
          Download extension
        </Button>
      ),
    },
    {
      Art: LoadExtensionArt,
      title: 'Load it in Chrome',
      text: 'Copy this address, open a new tab (Cmd+T on Mac, Ctrl+T on Windows), paste it and press Enter.',
      extra: (
        <>
          <CopyAddress />
          <ol className="guide-sublist">
            <li>Turn on Developer mode (top right).</li>
            <li>Click Load unpacked.</li>
            <li>Choose the folder you unzipped.</li>
          </ol>
        </>
      ),
    },
    {
      Art: KeyArt,
      title: 'Paste your API key',
      text: 'Click the extension icon in the toolbar, paste your API key, then press Save API key.',
      extra: <ApiKey />,
    },
    {
      Art: UseArt,
      title: 'Select a word',
      text: 'Refresh any page that was already open. On any website, select a word and press Look up. Press Save to keep it in My words.',
    },
  ];

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Lessons', href: '/lessons' }, { label: 'Look up and save words on any website' }]}
        title="Look up and save words on any website"
        chick={{ pose: 'lookup', line: 'extension' }}
        subtitle="Works in Chrome on a computer. Setup takes about two minutes."
      />
      <ol className="guide-steps">
        {steps.map(({ Art, title, text, extra }) => (
          <li key={title} className="guide-step">
            <Art label={title} />
            <div className="guide-step-text">
              <h2>{title}</h2>
              <p>{text}</p>
              {extra}
            </div>
          </li>
        ))}
      </ol>
      <p className="guide-note">
        You can look words up without an API key. The API key is only needed to save them.
      </p>
    </>
  );
}

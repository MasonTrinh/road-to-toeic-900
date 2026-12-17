'use client';

// Step-by-step guide for saving words from any website with the browser extension.

import { PageHeader } from '@/shared/ui/molecules/PageHeader';
import { Button } from '@/shared/ui/atoms/Button';
import { useLanguage } from '@/features/language/LanguageProvider';
import { ExtensionKey } from './ExtensionKey';
import { DownloadArt, ExtensionsPageArt, KeyArt, LoadArt, UnzipArt, UseArt } from './GuideArt';

export const EXTENSION_ZIP = '/extension/road-to-toeic-extension.zip';

export function ExtensionGuideScreen() {
  const { t } = useLanguage();
  const steps = [
    { Art: DownloadArt, title: 'Download the extension', text: 'Download the file below. It is a .zip.', extra: <Button variant="primary" href={EXTENSION_ZIP} download prefetch={false}>Download extension</Button> },
    { Art: UnzipArt, title: 'Unzip it', text: 'Open the .zip so you get a folder. Keep that folder: Chrome reads the extension from it.' },
    { Art: ExtensionsPageArt, title: 'Open the extensions page', text: 'In Chrome, go to chrome://extensions and turn on Developer mode (top right).' },
    { Art: LoadArt, title: 'Load the folder', text: 'Click Load unpacked and choose the folder you unzipped.' },
    { Art: KeyArt, title: 'Paste your key', text: 'Click the extension icon in the toolbar, paste your key, then press Save key.', extra: <ExtensionKey /> },
    { Art: UseArt, title: 'Select a word', text: 'On any website, select a word and press Look up. Press Save to keep it in My words.' },
  ];

  return (
    <>
      <PageHeader eyebrow="Browser extension" title="Look up and save words on any website" subtitle="Works in Chrome on a computer. Setup takes about two minutes." />
      <ol className="guide-steps">
        {steps.map(({ Art, title, text, extra }) => (
          <li key={title} className="guide-step">
            <Art label={t(title)} />
            <div className="guide-step-text">
              <h2>{t(title)}</h2>
              <p>{t(text)}</p>
              {extra}
            </div>
          </li>
        ))}
      </ol>
      <p className="guide-note">{t('You can look words up without a key. The key is only needed to save them.')}</p>
    </>
  );
}

'use client';

// Kit entries: shared/ui/organisms.

import { useState } from 'react';
import { Button } from '@/shared/ui/atoms/Button';
import { Drawer } from '@/shared/ui/organisms/Drawer';
import { Modal } from '@/shared/ui/organisms/Modal';
import { CHILDREN, entry, example } from './helpers';

function DrawerDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open drawer</Button>
      <Drawer open={open} onClose={() => setOpen(false)} label="Menu">
        <Button onClick={() => setOpen(false)}>Close</Button>
      </Drawer>
    </>
  );
}

function ModalDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open modal</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Transcript">
        <p>Where is the meeting room?</p>
      </Modal>
    </>
  );
}

export const ORGANISMS_ENTRIES = [
  entry(
    'modal',
    'Modal',
    'Overlays',
    'organisms',
    'Centered dialog; bottom sheet on phones.',
    [example('Default', ModalDemo, '<Modal open={open} onClose={close} title="Transcript">\n  <p>…</p>\n</Modal>')],
    [
      ['open', 'boolean', '', 'Shown or not.'],
      ['onClose', '() => void', '', 'Escape, backdrop and ×.'],
      ['title', 'string', '', 'Heading.'],
      CHILDREN,
    ],
  ),
  entry(
    'drawer',
    'Drawer',
    'Overlays',
    'organisms',
    'Side panel.',
    [example('Default', DrawerDemo, '<Drawer open={open} onClose={close} label="Menu">\n  …\n</Drawer>')],
    [
      ['open', 'boolean', '', 'Shown or not.'],
      ['onClose', '() => void', '', 'Escape and backdrop.'],
      ['label', 'string', '', 'Accessible name.'],
      CHILDREN,
    ],
  ),
];

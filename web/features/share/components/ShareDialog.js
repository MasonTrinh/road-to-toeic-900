'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/shared/ui/atoms/Button';
import { Icon } from '@/shared/ui/atoms/Icon';
import { IconButton } from '@/shared/ui/atoms/IconButton';
import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { Switch } from '@/shared/ui/atoms/Switch';
import { Modal } from '@/shared/ui/organisms/Modal';
import { roomPathOf } from '../rules/shareLink';
import { hasSwearWord, mildLineFor, storyFaceOf, storyOf } from '../rules/storyText';
import { playerIdIn } from '../state/roomMemory';
import { useShareRoom } from '../state/useShareRoom';
import { useStoryPicture } from '../state/useStoryPicture';

const FALLBACK_SITUATION = 'setDone';
/** A daily or per-minute limit: the server says which. */
const TOO_MANY_REQUESTS = 429;

/**
 * The share sheet: the story picture, the room's link and ways to send them. Opening it makes the room.
 * @param {{share: object, bubble: {text: string, situation?: string, picture?: object}, roomId?: string,
 *   hideBoard?: boolean, onClose: Function}} props - see ShareButton
 * @returns {JSX.Element} The dialog.
 */
export function ShareDialog({ share: currentShare, bubble: currentBubble, roomId: knownRoomId, hideBoard, onClose }) {
  // The screen behind may move on while the sheet is open.
  const [share] = useState(currentShare);
  const [bubble] = useState(currentBubble);
  const [mildLine] = useState(() => mildLineFor(bubble.situation ?? FALLBACK_SITUATION));
  const [isMild, setIsMild] = useState(false);
  const [canSend] = useState(canSendPictures);
  const [done, setDone] = useState(null); // the last thing that worked: 'saved' | 'copied'
  const [problem, setProblem] = useState('');
  const close = useRef(onClose);
  close.current = onClose;
  const onCloseOnce = useCallback(() => close.current(), []); // Modal listens again whenever this changes

  const { roomId, error: roomError, retry } = useShareRoom(share, knownRoomId);
  const story = storyOf({ share, line: isMild ? mildLine : bubble.text, faceName: storyFaceOf(bubble) });
  const { file, address, hasFailed } = useStoryPicture(story);
  const link = roomId && window.location.origin + roomPathOf(roomId, playerIdIn(roomId));

  // A changed picture was not saved yet.
  useEffect(() => setDone(null), [isMild]);

  /**
   * Opens the phone's own share sheet with the picture.
   * @returns {Promise<void>} once it closes
   */
  async function send() {
    setProblem('');
    try {
      await navigator.share({ files: [file] });
    } catch (error) {
      if (error.name !== 'AbortError') setProblem('Could not open sharing here. Save the image instead.');
    }
  }

  /**
   * Copies the link; when the browser refuses, the link is shown to be copied by hand.
   * @returns {Promise<void>} once copied
   */
  async function copyLink() {
    setProblem('');
    try {
      await navigator.clipboard.writeText(link);
      setDone('copied');
    } catch {
      setProblem(`Could not copy. Copy it by hand: ${link}`);
    }
  }

  return (
    <Modal open onClose={onCloseOnce} title="Share with friends">
      <div className="share-body">
        <div className="share-preview">
          {address && <img src={address} alt={`The chicken says: ${story.line}`} />}
          {!address && !hasFailed && <Skeleton width="100%" height="100%" />}
          {hasFailed && <p className="caption">Could not make the picture. You can still copy the link.</p>}
        </div>
        <p className="share-lead">Friends answer {sharedThing(share)} any time. Everyone shows on one board.</p>
        {hasSwearWord(bubble.text) && (
          <Switch checked={isMild} onChange={() => setIsMild(!isMild)}>
            Mild words
          </Switch>
        )}
        <div className="share-actions">
          <Button variant={done === 'copied' ? 'success' : 'primary'} disabled={!link} onClick={copyLink}>
            {done !== 'copied' && <Icon name="link" />}
            {done === 'copied' ? 'Copied ✓' : 'Copy link'}
          </Button>
          {canSend && (
            <Button disabled={!file} onClick={send}>
              <Icon name="share" />
              Share
            </Button>
          )}
          <SaveButton file={file} address={address} isSaved={done === 'saved'} onSave={() => setDone('saved')} />
        </div>
        {roomError ? (
          <p className="share-problem" role="alert">
            {roomError.status === TOO_MANY_REQUESTS ? roomError.message : 'Could not make the link.'}{' '}
            <Button size="sm" onClick={retry}>
              Try again
            </Button>
          </p>
        ) : hideBoard ? null : (
          <Button
            variant="ghost"
            className="share-board"
            href={roomId ? roomPathOf(roomId) : undefined}
            disabled={!roomId}
            onClick={onCloseOnce}
          >
            Open the board
          </Button>
        )}
        {problem && (
          <p className="share-problem" role="alert" ref={scrollIntoSheet}>
            {problem}
          </p>
        )}
      </div>
    </Modal>
  );
}

/**
 * Whether this browser can hand a picture to the phone's share sheet.
 * @returns {boolean} false on most desktop browsers
 */
function canSendPictures() {
  return Boolean(navigator.canShare?.({ files: [new File([''], 'test.png', { type: 'image/png' })] }));
}

/**
 * What a friend will be asked, in a few words.
 * @param {object} share - from rules/practiceShare.js
 * @returns {string} "this question", "these 10 questions" or "this test"
 */
function sharedThing(share) {
  if (share.kind === 'exam') return 'this test';
  if (share.kind === 'question' || share.results.length === 1) return 'this question';
  return `these ${share.results.length} questions`;
}

/**
 * Shows a message that appeared under the buttons, should the sheet be scrolled.
 * @param {?HTMLElement} message - null when it goes away
 * @returns {void}
 */
function scrollIntoSheet(message) {
  message?.scrollIntoView({ block: 'nearest' });
}

/**
 * Downloads the picture.
 * @param {{file: ?File, address: ?string, isSaved: boolean, onSave: Function}} props - no `file`, not ready yet
 * @returns {JSX.Element} The icon button.
 */
function SaveButton({ file, address, isSaved, onSave }) {
  /**
   * Saves the file under its own name.
   * @returns {void}
   */
  function save() {
    Object.assign(document.createElement('a'), { href: address, download: file.name }).click();
    onSave();
  }

  return (
    <IconButton size="md" aria-label="Save image" title="Save image" disabled={!file} onClick={save}>
      {isSaved ? '✓' : <Icon name="save" />}
    </IconButton>
  );
}

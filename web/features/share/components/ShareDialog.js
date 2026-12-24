'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/features/auth/AuthProvider';
import { Button } from '@/shared/ui/atoms/Button';
import { Icon } from '@/shared/ui/atoms/Icon';
import { Input } from '@/shared/ui/atoms/Input';
import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { Switch } from '@/shared/ui/atoms/Switch';
import { Modal } from '@/shared/ui/organisms/Modal';
import { cleanNameOf, NAME_MAX_LENGTH, sharePathOf } from '../rules/shareLink';
import { hasSwearWord, mildLineFor, storyFaceOf, storyOf } from '../rules/storyText';
import { useStoryPicture } from '../state/useStoryPicture';

const FALLBACK_SITUATION = 'setDone';
const TYPING_PAUSE_MS = 400;

/**
 * The share sheet: the story picture, what it says, and ways to send it.
 * @param {{share: object, bubble: {text: string, situation?: string, picture?: object}, onClose: Function}} props - see
 *   ShareButton
 * @returns {JSX.Element} The dialog.
 */
export function ShareDialog({ share, bubble: currentBubble, onClose }) {
  const [bubble] = useState(currentBubble); // the chicken may say something else while the sheet is open
  const [mildLine] = useState(() => mildLineFor(bubble.situation ?? FALLBACK_SITUATION));
  const { name: accountName } = useAuth();
  const [isMild, setIsMild] = useState(false);
  const [isNamed, setIsNamed] = useState(false);
  const [typedName, setTypedName] = useState(cleanNameOf(accountName ?? ''));
  const [canSend] = useState(canSendPictures);
  const [done, setDone] = useState(null); // the last thing that worked: 'saved' | 'copied'
  const [problem, setProblem] = useState('');
  const close = useRef(onClose);
  close.current = onClose;
  const onCloseOnce = useCallback(() => close.current(), []); // Modal listens again whenever this changes

  const name = isNamed ? cleanNameOf(typedName) : '';
  const drawnName = useSettledText(name);
  const line = isMild ? mildLine : bubble.text;
  const story = storyOf({ share, line, faceName: storyFaceOf(bubble), name: drawnName });
  const { file: drawnFile, address, hasFailed } = useStoryPicture(story);
  const file = drawnName === name ? drawnFile : null; // still shows the name typed before
  const link = window.location.origin + sharePathOf(share, name);

  // A changed picture or link was neither saved nor copied yet.
  useEffect(() => setDone(null), [link, isMild]);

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
   * Copies the link; when the browser refuses, the link on screen can still be copied by hand.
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
        <div className="share-side">
          {hasSwearWord(bubble.text) && (
            <Switch checked={isMild} onChange={() => setIsMild(!isMild)}>
              Mild words, no swearing
            </Switch>
          )}
          <Switch checked={isNamed} onChange={() => setIsNamed(!isNamed)}>
            Show my name
          </Switch>
          {isNamed && (
            <Input
              value={typedName}
              maxLength={NAME_MAX_LENGTH}
              aria-label="Name on the picture"
              placeholder="Your name"
              onChange={(event) => setTypedName(event.target.value)}
            />
          )}
          <div className="share-actions">
            {canSend && (
              <Button variant="primary" disabled={!file} onClick={send}>
                <Icon name="share" />
                Share
              </Button>
            )}
            <SaveButton
              file={file}
              address={address}
              isMain={!canSend}
              isSaved={done === 'saved'}
              onSave={() => setDone('saved')}
            />
            <Button variant={done === 'copied' ? 'success' : 'default'} onClick={copyLink}>
              {done !== 'copied' && <Icon name="link" />}
              {done === 'copied' ? 'Copied ✓' : 'Copy link'}
            </Button>
          </div>
          {done === 'copied' && (
            <div className="share-link" role="status" ref={scrollIntoSheet}>
              <b>{link.replace(/^https?:\/\//, '')}</b>
              <p>Your friend can answer without signing in.</p>
            </div>
          )}
          {problem && (
            <p className="share-problem" role="alert" ref={scrollIntoSheet}>
              {problem}
            </p>
          )}
        </div>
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
 * A text once typing pauses, so the picture is not drawn again at every key. Switched off, it is empty at once.
 * @param {string} text - as typed
 * @returns {string} the last settled text
 */
function useSettledText(text) {
  const [settled, setSettled] = useState(text);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(text), text ? TYPING_PAUSE_MS : 0);
    return () => clearTimeout(timer);
  }, [text]);
  return text ? settled : '';
}

/**
 * Shows a message that appeared under the buttons: on a phone it starts below the sheet.
 * @param {?HTMLElement} message - null when it goes away
 * @returns {void}
 */
function scrollIntoSheet(message) {
  message?.scrollIntoView({ block: 'nearest' });
}

/**
 * Downloads the picture.
 * @param {{file: ?File, address: ?string, isMain: boolean, isSaved: boolean, onSave: Function}} props - `isMain` when
 *   the phone's share sheet is not there; no `file`, not ready yet
 * @returns {JSX.Element} The button.
 */
function SaveButton({ file, address, isMain, isSaved, onSave }) {
  /**
   * Saves the file under its own name.
   * @returns {void}
   */
  function save() {
    Object.assign(document.createElement('a'), { href: address, download: file.name }).click();
    onSave();
  }

  return (
    <Button variant={isSaved ? 'success' : isMain ? 'primary' : 'default'} disabled={!file} onClick={save}>
      {!isSaved && <Icon name="save" />}
      {isSaved ? 'Saved ✓' : 'Save image'}
    </Button>
  );
}

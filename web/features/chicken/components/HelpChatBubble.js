'use client';

// The words beside the chicken's round button. Its status text for screen readers is in HelpChat, which is always there.
import { useEffect, useState } from 'react';
import { Icon } from '@/shared/ui/atoms/Icon';

const SHOWN_MS = 8000; // PROVISIONAL: the owner's pick on the mockup
const FADE_MS = 210; // same as --motion-quick in styles/motion.css
const CLOSE_ICON_SIZE = 16; // px, inside the 44px target

/**
 * A greeting or an offer to help; a tap opens the chat. It leaves by itself, but not while pointed at or focused.
 * @param {{text: string, boxRef: object, onOpen: () => void, onLeave: () => void, onClose: () => void}} props - `text` is
 *   Vietnamese. `onLeave`: its time is over; `onClose`: the learner sent it away.
 * @returns {JSX.Element} The bubble.
 */
export function HelpChatBubble({ text, boxRef, onOpen, onLeave, onClose }) {
  const [isHovered, setHovered] = useState(false);
  const [isFocused, setFocused] = useState(false);
  const [isLeaving, setLeaving] = useState(false);
  const isHeld = isHovered || isFocused;

  useEffect(() => {
    if (isHeld) {
      setLeaving(false);
      return undefined;
    }
    const timer = setTimeout(isLeaving ? onLeave : () => setLeaving(true), isLeaving ? FADE_MS : SHOWN_MS);
    return () => clearTimeout(timer);
  }, [isHeld, isLeaving, onLeave]);

  return (
    <div
      ref={boxRef}
      className={`help-chat-bubble${isLeaving ? ' is-leaving' : ''}`}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      <button type="button" className="help-chat-bubble-text" lang="vi" onClick={onOpen}>
        {text}
      </button>
      <button type="button" className="help-chat-bubble-close" aria-label="Close" onClick={onClose}>
        <Icon name="close" size={CLOSE_ICON_SIZE} />
      </button>
    </div>
  );
}

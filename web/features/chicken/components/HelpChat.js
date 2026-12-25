'use client';

// The chicken's face floating bottom right, and the chat card it opens.
import { useEffect, useRef, useState } from 'react';
import { ChickFace } from '@/shared/ui/molecules/ChickFace';
import { useAuth } from '@/features/auth/AuthProvider';
import { useChickenHeat } from '@/features/settings/chickenSettings';
import { isHelpChatHidden } from '../rules/chatConversation';
import { useIsTimedGameRunning } from '../state/timedGame';
import { useAngryChicken } from '../state/useAngryChicken';
import { useIsChickenSilenced } from '../state/chickenSilence';
import { useHelpChatBubble } from '../state/useHelpChatBubble';
import { useHelpChat } from '../state/useHelpChat';
import { useIsOverControl } from '../state/useIsOverControl';
import { HelpChatBubble } from './HelpChatBubble';
import { HelpChatPanel } from './HelpChatPanel';

/**
 * The help chat of the whole site. Signing in, out or into another account starts an empty chat.
 * @param {{isExamRunning: boolean, isWorkScreen: boolean}} props - No chat during an exam. `isWorkScreen`: the learner
 *   is answering or reading, so the chicken does not greet.
 * @returns {JSX.Element} The floating face and its card.
 */
export function HelpChat({ isExamRunning, isWorkScreen }) {
  const account = useAuth();
  const [isOpen, setOpen] = useState(false);
  const learnerKey = account.anonymous ? 'guest' : account.uid;
  return (
    <HelpChatForLearner
      key={learnerKey}
      account={account}
      isExamRunning={isExamRunning}
      isWorkScreen={isWorkScreen}
      isOpen={isOpen}
      setOpen={setOpen}
    />
  );
}

/**
 * The chat of one learner: its conversation lives as long as this component.
 * @param {{account: object, isExamRunning: boolean, isWorkScreen: boolean, isOpen: boolean, setOpen: Function}} props -
 *   `account` is useAuth().
 * @returns {?JSX.Element} null when the chicken is Off, or an exam or a timed game runs.
 */
function HelpChatForLearner({ account, isExamRunning, isWorkScreen, isOpen, setOpen }) {
  const heat = useChickenHeat();
  const { silenceUntilReload } = useAngryChicken();
  const chat = useHelpChat({ heat, onDistress: silenceUntilReload });
  const isTimedGameRunning = useIsTimedGameRunning();
  const isHidden = isHelpChatHidden({ heat, isExamRunning, isTimedGameRunning });
  const [isExpanded, setExpanded] = useState(false);
  const face = useRef(null);
  const wasOpen = useRef(false);
  const isOverControl = useIsOverControl(face);
  const isSilenced = useIsChickenSilenced();
  const bubble = useHelpChatBubble({
    face,
    heat,
    account,
    isWorkScreen,
    isAllowed: account.ready && !isHidden && !isOpen && !isSilenced && !chat.conversation.isGentle,
  });

  useEffect(() => {
    if (isHidden) setOpen(false);
  }, [isHidden, setOpen]);

  // Minimising puts the cursor back on the face.
  useEffect(() => {
    if (wasOpen.current && !isOpen) face.current?.focus();
    wasOpen.current = isOpen;
  }, [isOpen]);

  if (isHidden) return null;

  // Both stay on the page: CSS moves between them, so a second press mid-way simply turns back.
  return (
    <>
      <p className="visually-hidden" role="status" lang="vi">
        {bubble.text}
      </p>
      {bubble.text && (
        <HelpChatBubble
          text={bubble.text}
          boxRef={bubble.box}
          onOpen={() => setOpen(true)}
          onLeave={bubble.leave}
          onClose={() => {
            face.current.focus();
            bubble.close();
          }}
        />
      )}
      <button
        ref={face}
        type="button"
        className={`help-chat-fab${isOpen ? ' is-handed-over' : ''}${bubble.text ? ' is-speaking' : ''}`}
        data-tucked={isOverControl || undefined}
        inert={isOpen}
        aria-label="Help chat"
        onClick={() => setOpen(true)}
      >
        <ChickFace mood={chat.conversation.isGentle ? 'kind' : 'grumpy'} />
      </button>
      <HelpChatPanel
        chat={chat}
        heat={heat}
        account={account}
        isOpen={isOpen}
        isExpanded={isExpanded}
        onToggleExpanded={() => setExpanded(!isExpanded)}
        onMinimise={() => setOpen(false)}
      />
    </>
  );
}

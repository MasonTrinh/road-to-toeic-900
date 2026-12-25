'use client';

// The help chat card: it floats over the page, which stays as it was and can still be used.
import { ChickSays } from '@/shared/ui/molecules/ChickSays';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/shared/ui/atoms/Button';
import { Icon } from '@/shared/ui/atoms/Icon';
import { IconButton } from '@/shared/ui/atoms/IconButton';
import { Input } from '@/shared/ui/atoms/Input';
import { Notice } from '@/shared/ui/atoms/Notice';
import { ChickFace } from '@/shared/ui/molecules/ChickFace';
import {
  CHAT_QUESTION_MAX_LENGTH,
  chatGreeting,
  isSendableQuestion,
  keyboardInset,
  SUGGESTED_QUESTIONS,
} from '../rules/chatConversation';
import { ChatHistory } from './ChatHistory';

const CARD_ICON_SIZE = 18; // px, inside the 40px round buttons

/**
 * The chat card, open or folded into the face. Escape and the minimise button call `onMinimise`.
 * @param {{chat: object, heat: number, account: object, isOpen: boolean, isExpanded: boolean, onToggleExpanded: () => void,
 *   onMinimise: () => void}} props - `chat` is useHelpChat(), `account` is useAuth().
 * @returns {JSX.Element} The card.
 */
export function HelpChatPanel({ chat, heat, account, isOpen, isExpanded, onToggleExpanded, onMinimise }) {
  const card = useRef(null);
  const [isHistoryOpen, setHistoryOpen] = useState(false);
  const isEmpty = chat.conversation.messages.length === 0;

  useEffect(() => {
    if (!isOpen) return;
    const box = card.current.querySelector('input');
    (box || card.current).focus({ preventScroll: true });
  }, [isOpen]);

  useEffect(() => followKeyboard(card.current), []);

  // A folded card leaves the history, so it loads afresh next time.
  useEffect(() => {
    if (!isOpen) setHistoryOpen(false);
  }, [isOpen]);

  /**
   * Starts an empty chat and puts the cursor in the box.
   * @returns {void}
   */
  function startNewChat() {
    card.current.querySelector('input')?.focus();
    chat.startConversation();
    setHistoryOpen(false);
  }

  // Coming back from the history (or a new chat) puts the cursor in the box again.
  useEffect(() => {
    if (isOpen && !isHistoryOpen) card.current.querySelector('input')?.focus({ preventScroll: true });
  }, [isHistoryOpen]);

  /**
   * Keeps key presses in the chat away from the page's shortcuts (flashcards, games) and minimises on Escape.
   * @param {KeyboardEvent} event - A key pressed inside the card.
   * @returns {void}
   */
  function onKeyDown(event) {
    event.stopPropagation();
    if (event.key === 'Escape') onMinimise();
  }

  return (
    <aside
      className={`help-chat${isOpen ? ' is-open' : ''}`}
      inert={!isOpen}
      data-expanded={isExpanded || undefined}
      ref={card}
      role="dialog"
      aria-label="Help chat"
      tabIndex={-1}
      onKeyDown={onKeyDown}
    >
      <div className="help-chat-sheet">
        <header className="help-chat-head">
          <span className="help-chat-title">
            <span className="help-chat-face">
              <ChickFace mood={chat.conversation.isGentle ? 'kind' : 'grumpy'} />
            </span>
          </span>
          <IconButton
            size="md"
            onClick={() => setHistoryOpen(!isHistoryOpen)}
            disabled={account.anonymous}
            aria-pressed={isHistoryOpen}
            aria-label="Chat history"
            title="Chat history"
          >
            <Icon name="history" size={CARD_ICON_SIZE} />
          </IconButton>
          <IconButton size="md" onClick={startNewChat} disabled={isEmpty} aria-label="New chat" title="New chat">
            <Icon name="pen" size={CARD_ICON_SIZE} />
          </IconButton>
          <IconButton size="md" onClick={onToggleExpanded} aria-label={isExpanded ? 'Shrink' : 'Expand'}>
            <Icon name={isExpanded ? 'shrink' : 'expand'} size={CARD_ICON_SIZE} />
          </IconButton>
          <IconButton size="md" onClick={onMinimise} aria-label="Minimise">
            <Icon name="minimise" size={CARD_ICON_SIZE} />
          </IconButton>
        </header>
        {account.anonymous && <SignInPrompt account={account} />}
        {!account.anonymous && isHistoryOpen && <ChatHistory chat={chat} onOpened={() => setHistoryOpen(false)} />}
        {!account.anonymous && !isHistoryOpen && <Conversation chat={chat} heat={heat} />}
      </div>
    </aside>
  );
}

/**
 * The log and the box; an empty chat shows the greeting and the suggested questions.
 * @param {{chat: object, heat: number}} props - `chat` is useHelpChat().
 * @returns {JSX.Element} The body of the card.
 */
function Conversation({ chat, heat }) {
  const { conversation, draft, setDraft, isWaiting, errorMessage, send } = chat;
  const log = useRef(null);
  const box = useRef(null);
  const isEmpty = conversation.messages.length === 0;
  const lastMessage = conversation.messages.at(-1);
  // Only under the chicken's last words, and gone while the next answer is on its way.
  const suggestions = isWaiting ? [] : (lastMessage?.suggestions ?? []);

  useEffect(() => {
    log.current.scrollTop = isEmpty ? 0 : log.current.scrollHeight;
  }, [isEmpty, conversation.messages.length, isWaiting, errorMessage]);

  /**
   * Sends and keeps the cursor in the box.
   * @param {string} text - the box or a suggested question
   * @returns {void}
   */
  function ask(text) {
    box.current.querySelector('input').focus();
    send(text);
  }

  /**
   * The form of the box.
   * @param {Event} event - submit
   * @returns {void}
   */
  function onSubmit(event) {
    event.preventDefault();
    ask(draft);
  }

  return (
    <>
      <div className="help-chat-log" ref={log} role="log" aria-live="polite">
        {isEmpty && (
          <div className="help-chat-welcome">
            <p lang="vi">{chatGreeting(heat, conversation.isGentle)}</p>
            <Suggestions questions={SUGGESTED_QUESTIONS} onAsk={ask} />
          </div>
        )}
        {conversation.messages.map((message, index) => (
          <p
            key={index}
            className="help-chat-message"
            data-from={message.from}
            data-kind={message.isKind || undefined}
            lang="vi"
          >
            {message.opener && <b>{message.opener}</b>}
            {message.text}
          </p>
        ))}
        {suggestions.length > 0 && <Suggestions questions={suggestions} onAsk={ask} />}
        {isWaiting && (
          <p className="help-chat-message" data-from="chicken" data-waiting="true" lang="vi">
            Đang tra, đợi tí…
          </p>
        )}
        {errorMessage && (
          <p className="help-chat-message" data-from="chicken" data-failed="true" lang="vi" role="alert">
            {errorMessage}
          </p>
        )}
      </div>
      <form className="help-chat-form" ref={box} onSubmit={onSubmit}>
        <Input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          maxLength={CHAT_QUESTION_MAX_LENGTH}
          readOnly={isWaiting}
          placeholder="Site, English or TOEIC…"
          aria-label="Ask about this website, English or TOEIC study"
          enterKeyHint="send"
        />
        <IconButton size="md" type="submit" aria-label="Send" disabled={!isSendableQuestion(draft, isWaiting)}>
          <Icon name="send" size={CARD_ICON_SIZE} />
        </IconButton>
      </form>
    </>
  );
}

/**
 * Questions to send with one tap.
 * @param {{questions: string[], onAsk: (question: string) => void}} props - Vietnamese questions.
 * @returns {JSX.Element} The buttons.
 */
function Suggestions({ questions, onAsk }) {
  return (
    <div className="help-chat-suggestions" aria-label="Suggested questions" role="group">
      {questions.map((question) => (
        <Button key={question} size="sm" lang="vi" onClick={() => onAsk(question)}>
          {question}
        </Button>
      ))}
    </div>
  );
}

/**
 * What a guest sees instead of the box.
 * @param {{account: object}} props - `account` is useAuth().
 * @returns {JSX.Element} The prompt.
 */
function SignInPrompt({ account }) {
  return (
    <div className="help-chat-guest">
      <ChickSays pose="hello" line={account.cloud ? 'signInToChat' : undefined} />
      <p className={account.cloud ? 'chick-line-plain' : undefined}>
        {account.cloud
          ? 'Sign in with Google to chat with the chicken. Your progress carries over.'
          : 'Sign-in is unavailable here, so the chat is closed.'}
      </p>
      {account.cloud && (
        <Button variant="primary" onClick={account.signIn} disabled={Boolean(account.busy)}>
          {account.busy ? 'Opening Google…' : 'Sign in with Google'}
        </Button>
      )}
      {account.error && <Notice>{account.error}</Notice>}
    </div>
  );
}

/**
 * Lifts the card above a phone keyboard: dynamic viewport units leave the keyboard out, so it is measured.
 * @param {HTMLElement} card - gets the CSS variable --help-chat-keyboard
 * @returns {?Function} stops following; null where the browser cannot tell
 */
function followKeyboard(card) {
  const visible = window.visualViewport;
  if (!visible) return null;
  /**
   * Writes how much of the screen the keyboard covers.
   * @returns {void}
   */
  const measure = () => {
    const inset = keyboardInset({
      innerHeight: window.innerHeight,
      visibleHeight: visible.height,
      offsetTop: visible.offsetTop,
    });
    card.style.setProperty('--help-chat-keyboard', `${inset}px`);
  };
  measure();
  visible.addEventListener('resize', measure);
  visible.addEventListener('scroll', measure);
  return () => {
    visible.removeEventListener('resize', measure);
    visible.removeEventListener('scroll', measure);
  };
}

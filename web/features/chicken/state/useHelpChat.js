'use client';

// One learner's help chat on screen. A reload starts empty; saved chats come back from the server's history.
import { useEffect, useRef, useState } from 'react';
import { askChickenQuestion } from '@/adapters/resources/chicken';
import {
  addAnswer,
  addQuestion,
  dropUnansweredQuestion,
  EMPTY_CONVERSATION,
  gentleChatId,
  isSendableQuestion,
} from '../rules/chatConversation';
import { chatErrorMessage } from '../rules/chatErrors';

/**
 * The conversation, the box and the sending of one question at a time.
 * @param {{heat: number, onDistress: () => void}} chat - the chicken setting, and what to do after a distress message
 * @returns {{conversation: object, draft: string, setDraft: Function, isWaiting: boolean, errorMessage: string,
 *   send: (text: string) => Promise<void>,
 *   startConversation: Function, currentNumber: () => number, gentleChatIds: Set<string>, deletedIds: string[],
 *   setDeletedIds: Function, hasFailedDelete: boolean, setFailedDelete: Function}} `errorMessage` is '' when the last
 *   question was answered.
 */
export function useHelpChat({ heat, onDistress }) {
  const [conversation, setConversation] = useState(EMPTY_CONVERSATION);
  const [draft, setDraft] = useState('');
  const [isWaiting, setWaiting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const isSending = useRef(false); // state is too late for a double press
  const conversationNumber = useRef(0); // goes up when another conversation comes on screen
  // In memory only, gone at a reload or sign-out: chats that turned gentle, and what the history deleted.
  const gentleChatIds = useRef(new Set()).current;
  const [deletedIds, setDeletedIds] = useState([]);
  const [hasFailedDelete, setFailedDelete] = useState(false);

  useEffect(() => {
    const chatId = gentleChatId(conversation);
    if (chatId) gentleChatIds.add(chatId);
  }, [conversation, gentleChatIds]);

  /**
   * Puts another conversation on screen (an empty one: New chat). An answer still on its way belongs to the old one and
   * is dropped. The one place a conversation is left, so keeping the old one can be added here.
   * @param {object} [next] - a Conversation of rules/chatConversation
   * @returns {void}
   */
  function startConversation(next = EMPTY_CONVERSATION) {
    conversationNumber.current += 1;
    isSending.current = false;
    setConversation(next);
    setDraft('');
    setWaiting(false);
    setErrorMessage('');
  }

  /**
   * Sends a question; a failed one goes back into the box.
   * @param {string} text - the box or a suggested question
   * @returns {Promise<void>}
   */
  async function send(text) {
    if (!isSendableQuestion(text, isSending.current)) return;
    const question = text.trim();
    const askedIn = conversationNumber.current;
    /**
     * Whether another conversation came on screen since this question was asked.
     * @returns {boolean} true when the answer belongs nowhere.
     */
    const isLeft = () => askedIn !== conversationNumber.current;
    isSending.current = true;
    setWaiting(true);
    setErrorMessage('');
    setConversation((current) => addQuestion(current, question));
    setDraft((current) => (current.trim() === question ? '' : current));
    try {
      const { isGentle, chatId } = conversation;
      const reply = await askChickenQuestion({ question, heat, isGentle, ...(chatId && { chatId }) });
      if (reply.kind === 'distress') {
        onDistress(); // also when the chat was left: lessons stay quiet
        if (chatId) gentleChatIds.add(chatId);
      }
      if (!isLeft()) setConversation((current) => addAnswer(current, reply));
    } catch (error) {
      if (isLeft()) return;
      setConversation(dropUnansweredQuestion);
      setErrorMessage(chatErrorMessage(error));
      setDraft((current) => current || question);
    } finally {
      if (!isLeft()) {
        isSending.current = false;
        setWaiting(false);
      }
    }
  }

  /**
   * Which conversation is on screen; it changes when another one comes.
   * @returns {number} a counter
   */
  const currentNumber = () => conversationNumber.current;
  const deletions = { deletedIds, setDeletedIds, hasFailedDelete, setFailedDelete };
  const talk = { conversation, draft, setDraft, isWaiting, errorMessage, send, startConversation, currentNumber };
  return { ...talk, gentleChatIds, ...deletions };
}

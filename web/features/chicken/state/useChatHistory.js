'use client';

// What the history view does besides listing: open a saved chat, and delete one with a moment to undo.
import { useEffect, useRef, useState } from 'react';
import { deleteChickenChat, fetchChickenChat } from '@/adapters/resources/chicken';
import { runBeforeSignOut } from '@/features/auth/beforeSignOut';
import { conversationFromSavedChat } from '../rules/chatConversation';

const UNDO_WINDOW_MS = 5000; // PROVISIONAL, no measured basis: how long Undo stays before the chat is deleted

/**
 * Opening saved chats. A newer pick, a closed history or another conversation cancels one still loading.
 * @param {object} chat - useHelpChat()
 * @param {() => void} onOpened - leaves the history view
 * @returns {{openingId: ?string, failedId: ?string, open: (chatId: string) => Promise<void>, cancel: () => void}} State.
 */
export function useOpenSavedChat(chat, onOpened) {
  const [openingId, setOpeningId] = useState(null);
  const [failedId, setFailedId] = useState(null);
  const latestPick = useRef(0);

  useEffect(() => cancel, []);

  /**
   * Forgets the chat being loaded.
   * @returns {void}
   */
  function cancel() {
    latestPick.current += 1;
    setOpeningId(null);
  }

  /**
   * Loads a saved chat and puts it on screen.
   * @param {string} chatId - of the list
   * @returns {Promise<void>}
   */
  async function open(chatId) {
    if (chatId === chat.conversation.chatId) {
      onOpened();
      return;
    }
    latestPick.current += 1;
    const pick = latestPick.current;
    const askedIn = chat.currentNumber();
    /**
     * Whether a newer pick or another conversation took over while loading.
     * @returns {boolean} true when this chat must not be shown.
     */
    const isStale = () => pick !== latestPick.current || askedIn !== chat.currentNumber();
    setOpeningId(chatId);
    setFailedId(null);
    try {
      const savedChat = await fetchChickenChat(chatId);
      if (isStale()) return;
      chat.startConversation(conversationFromSavedChat(savedChat, chat.gentleChatIds));
      onOpened();
    } catch {
      if (!isStale()) setFailedId(chatId);
    } finally {
      if (pick === latestPick.current) setOpeningId(null);
    }
  }

  return { openingId, failedId, open, cancel };
}

/**
 * Deletes with undo: the row goes at once, the server is told when the undo time passes, when another chat is deleted
 * when the history closes or just before a sign-out. Leaving the page before that keeps the chat. The deleted ids and a failure are kept by
 * the chat, so both outlive the history view.
 * @param {object} chat - useHelpChat()
 * @returns {{pending: ?object, remove: (savedChat: object) => void, undo: () => void}} `pending` is the chat that can
 *   still be brought back.
 */
export function useDeleteWithUndo({ setDeletedIds, setFailedDelete }) {
  const [pending, setPending] = useState(null);
  const waiting = useRef(null); // { savedChat, timer }

  useEffect(() => {
    const forget = runBeforeSignOut(commit);
    return () => {
      forget();
      commit();
    };
  }, []);

  /**
   * Tells the server about the chat waiting to be deleted; a refusal brings the row back.
   * @returns {?Promise<void>} null when nothing waits
   */
  function commit() {
    if (!waiting.current) return null;
    const { savedChat, timer } = waiting.current;
    waiting.current = null;
    clearTimeout(timer);
    setPending(null);
    return deleteChickenChat(savedChat.id).catch(() => {
      setDeletedIds((ids) => ids.filter((id) => id !== savedChat.id));
      setFailedDelete(true);
    });
  }

  /**
   * Takes a chat off the list.
   * @param {{id: string, title: string}} savedChat - the row
   * @returns {void}
   */
  function remove(savedChat) {
    commit();
    waiting.current = { savedChat, timer: setTimeout(commit, UNDO_WINDOW_MS) };
    setPending(savedChat);
    setFailedDelete(false);
    setDeletedIds((ids) => [...ids, savedChat.id]);
  }

  /**
   * Brings the last deleted chat back.
   * @returns {void}
   */
  function undo() {
    if (!waiting.current) return;
    const { savedChat, timer } = waiting.current;
    waiting.current = null;
    clearTimeout(timer);
    setPending(null);
    setDeletedIds((ids) => ids.filter((id) => id !== savedChat.id));
  }

  return { pending, remove, undo };
}

'use client';

// The help chat (`/app/v1/chicken`): questions, and the learner's saved chats. The server holds the AI key.

import { api } from '../client';

/**
 * Asks the chicken one question.
 * @param {{question: string, heat: number, isGentle: boolean, chatId?: string}} chatRequest - at most 300 characters,
 *   heat 1 to 3, `chatId` of the conversation once the server gave one
 * @returns {Promise<{kind: string, opener: string, answer: string, isGentle: boolean,
 *   chatId: ?string}>} the reply, `chatId` null when nothing was saved; throws ApiError
 */
export function askChickenQuestion(chatRequest) {
  return api('/chicken/questions', { method: 'POST', body: chatRequest, signedIn: true });
}

/**
 * The learner's saved chats.
 * @returns {Promise<{chats: {id: string, title: string, updatedAt: string}[]}>} newest first, at most 20; throws ApiError
 */
export function fetchChickenChats() {
  return api('/chicken/chats', { signedIn: true });
}

/**
 * One saved chat with its messages.
 * @param {string} chatId - of the list
 * @returns {Promise<{id: string, messages: object[]}>} throws ApiError
 */
export function fetchChickenChat(chatId) {
  return api(`/chicken/chats/${encodeURIComponent(chatId)}`, { signedIn: true });
}

/**
 * Deletes one saved chat.
 * @param {string} chatId - of the list
 * @returns {Promise<object>} empty (204); throws ApiError
 */
export function deleteChickenChat(chatId) {
  return api(`/chicken/chats/${encodeURIComponent(chatId)}`, { method: 'DELETE', signedIn: true });
}

'use client';

// The saved chats inside the chat card. Loaded when this view opens, never with the page.
import { fetchChickenChats } from '@/adapters/resources/chicken';
import { errorKind } from '@/adapters/errors';
import { useResource } from '@/adapters/hooks/useResource';
import { Button } from '@/shared/ui/atoms/Button';
import { Icon } from '@/shared/ui/atoms/Icon';
import { IconButton } from '@/shared/ui/atoms/IconButton';
import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { InlineError } from '@/shared/ui/molecules/InlineError';
import { LoadingBlock } from '@/shared/ui/molecules/LoadingBlock';
import { visibleChats } from '../rules/chatConversation';
import { useDeleteWithUndo, useOpenSavedChat } from '../state/useChatHistory';

const ROW_HEIGHT = 48; // px, the height of one chat row
const SKELETON_ROWS = [0, 1, 2];
const TRASH_ICON_SIZE = 16; // px, inside a 32px button

/**
 * The history view: pick a chat to continue it, or delete it.
 * @param {{chat: object, onOpened: () => void}} props - `chat` is useHelpChat(); `onOpened` goes back to the chat.
 * @returns {JSX.Element} Loading, failed, empty or the list.
 */
export function ChatHistory({ chat, onOpened }) {
  const { data, error, loading, reload } = useResource(fetchChickenChats);
  const opening = useOpenSavedChat(chat, onOpened);
  const deletion = useDeleteWithUndo(chat);

  /**
   * Deletes a row; deleting the chat on screen starts a new one.
   * @param {{id: string, title: string}} savedChat - the row
   * @returns {void}
   */
  function remove(savedChat) {
    opening.cancel();
    deletion.remove(savedChat);
    if (savedChat.id === chat.conversation.chatId) chat.startConversation();
  }

  if (loading)
    return (
      <div className="help-chat-history">
        <LoadingBlock label="Loading your chats">
          {SKELETON_ROWS.map((row) => (
            <Skeleton key={row} height={ROW_HEIGHT} />
          ))}
        </LoadingBlock>
      </div>
    );
  if (error)
    return (
      <div className="help-chat-history">
        <InlineError what="Could not load your chats." kind={errorKind(error)} onRetry={reload} />
      </div>
    );

  const chats = visibleChats(data.chats, chat.deletedIds);
  return (
    <div className="help-chat-history">
      {deletion.pending && (
        <div className="undo-bar" role="status">
          <span>{`Deleted “${deletion.pending.title}”.`}</span>
          <Button size="sm" onClick={deletion.undo}>
            Undo
          </Button>
        </div>
      )}
      {chat.hasFailedDelete && <InlineError what="Could not delete that chat." kind="server" />}
      {opening.failedId && (
        <InlineError what="Could not open that chat." kind="server" onRetry={() => opening.open(opening.failedId)} />
      )}
      {chats.length === 0 ? (
        <div className="empty-state">
          <h3>No saved chats</h3>
          <p>Ask the chicken something and it shows up here.</p>
        </div>
      ) : (
        <ul className="help-chat-rows">
          {chats.map((savedChat) => (
            <li key={savedChat.id} data-current={savedChat.id === chat.conversation.chatId || undefined}>
              <button
                type="button"
                className="help-chat-row"
                aria-busy={opening.openingId === savedChat.id}
                onClick={() => opening.open(savedChat.id)}
              >
                <span lang="vi">{savedChat.title}</span>
              </button>
              <IconButton onClick={() => remove(savedChat)} aria-label={`Delete chat: ${savedChat.title}`}>
                <Icon name="trash" size={TRASH_ICON_SIZE} />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

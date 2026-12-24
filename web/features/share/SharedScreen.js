'use client';

import { useEffect, useState } from 'react';
import { errorDetails, errorKind } from '@/adapters/errors';
import { useResource } from '@/adapters/hooks/useResource';
import { fetchRoom, joinRoom } from '@/adapters/resources/rooms';
import { useAuth } from '@/features/auth/AuthProvider';
import { ExamResult } from '@/features/exam/components/ExamResult';
import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { LoadingBlock } from '@/shared/ui/molecules/LoadingBlock';
import { PageHeader } from '@/shared/ui/molecules/PageHeader';
import { ErrorScreen } from '@/shared/ui/templates/ErrorScreen';
import { JoinRoom } from './components/JoinRoom';
import { RoomBoard } from './components/RoomBoard';
import { SharedExam } from './components/SharedExam';
import { SharedPractice } from './components/SharedPractice';
import { SubmitResult } from './components/SubmitResult';
import { joinedKeyOf, roomTitle } from './rules/roomBoard';
import { loadSharedQuestions } from './state/loadSharedQuestions';
import { guestKey, playerIdIn, rememberName, rememberRoom } from './state/roomMemory';

const PANEL_SIZE = { height: 360, radius: 14 };

/**
 * The room behind a shared link: join, play, then one board for everyone.
 * @param {{roomId: string}} props - from the address
 * @returns {JSX.Element} The screen of the current step, or a loading or error state.
 */
export function SharedScreen({ roomId }) {
  const { anonymous } = useAuth();
  const { data: loaded, error, reload } = useResource(() => fetchRoom(roomId), [roomId]);
  const [joined, setJoined] = useState(null); // the room as it was after my result
  const [step, setStep] = useState('join'); // 'join' | 'peek' | 'play' | 'send' | 'board' | 'review'
  const [name, setName] = useState('');
  const [sending, setSending] = useState({ result: null, error: null });
  const [review, setReview] = useState(null);
  const room = joined ?? loaded;
  const content = room?.content;
  const set = useResource(() => loadSharedQuestions(content), [roomId], {
    enabled: Boolean(content) && content.kind !== 'exam',
  });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [step]);

  /**
   * Puts a finished result on the board; a failed one stays on screen to be sent again.
   * @param {object} result - as packages/shared/shareRoom.js shapes it
   * @returns {Promise<void>} once sent or refused
   */
  async function send(result) {
    setSending({ result, error: null });
    setStep('send');
    try {
      const player = { result, guestKey: guestKey(), ...(anonymous && { name }) };
      const answer = await joinRoom(roomId, player, !anonymous);
      rememberRoom({ roomId, playerId: answer.playerId, resultKey: joinedKeyOf(content, result) });
      setJoined(answer.room);
      setStep('board');
    } catch (failure) {
      setSending({ result, error: failure });
    }
  }

  /**
   * Starts playing.
   * @param {string} guestName - '' when signed in
   * @returns {void}
   */
  function start(guestName) {
    setName(guestName);
    if (guestName) rememberName(guestName);
    setStep('play');
  }

  /**
   * Keeps the test to look through, then sends its score.
   * @param {object} result - the score per section
   * @param {{attempt: object, questions: object[]}} taken - the test just taken
   * @returns {void}
   */
  function finishExam(result, taken) {
    setReview(taken);
    send(result);
  }

  /**
   * Goes back to the board.
   * @returns {void}
   */
  function toBoard() {
    setStep('board');
  }

  /**
   * Shows the board of a room that filled up, as it is now.
   * @returns {void}
   */
  function showFullBoard() {
    reload();
    setStep('peek');
  }

  if (error) {
    const details = errorDetails(error, 'shared room');
    return <ErrorScreen compact kind={errorKind(error)} onRetry={reload} details={details} />;
  }
  if (!room) return <Loading />;

  if (step === 'play') {
    if (content.kind === 'exam') return <SharedExam content={content} onDone={finishExam} />;
    return <SharedPractice roomId={roomId} content={content} set={set.data} onDone={send} />;
  }
  if (step === 'review') {
    return (
      <>
        <PageHeader crumbs={[{ label: 'Board', onClick: toBoard }, { label: 'Review' }]} title="Results" />
        <ExamResult roomId={roomId} attempt={review.attempt} questions={review.questions} onBack={toBoard} />
      </>
    );
  }

  const playerId = playerIdIn(roomId);
  const isPlayer = room.players.some((player) => player.id === playerId);
  // The questions are gone or did not load: a newcomer cannot play them.
  if (!isPlayer && set.data === null) return <ErrorScreen compact kind="404" />;
  if (!isPlayer && set.error) {
    const details = errorDetails(set.error, 'shared questions');
    return <ErrorScreen compact kind={errorKind(set.error)} onRetry={set.reload} details={details} />;
  }
  const title = roomTitle(content, set.data);
  const isJoining = step === 'join' && !isPlayer;
  const isBoard = step !== 'send' && !isJoining;

  return (
    <div className={isBoard ? 'room-page room-page-board' : 'room-page'}>
      {step === 'send' && (
        <SubmitResult
          content={content}
          result={sending.result}
          error={sending.error}
          onRetry={() => send(sending.result)}
          onBoard={showFullBoard}
        />
      )}
      {isJoining && (
        <JoinRoom
          room={room}
          title={title}
          canStart={content.kind === 'exam' || Boolean(set.data)}
          onStart={start}
          onPeek={() => setStep('peek')}
        />
      )}
      {isBoard && (
        <RoomBoard
          room={room}
          title={title}
          playerId={isPlayer ? playerId : null}
          onPlay={() => setStep('join')}
          onReview={review && (() => setStep('review'))}
        />
      )}
    </div>
  );
}

/**
 * The room on its way.
 * @returns {JSX.Element} The skeleton.
 */
function Loading() {
  return (
    <LoadingBlock label="Getting the room">
      <Skeleton {...PANEL_SIZE} />
    </LoadingBlock>
  );
}

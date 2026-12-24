'use client';

import { useEffect, useRef, useState } from 'react';
import { ROOM_PLAYERS_MAX } from '@road-to-toeic/shared/shareRoom.js';
import { Button } from '@/shared/ui/atoms/Button';
import { Card } from '@/shared/ui/atoms/Card';
import { avatarColourOf, boardLineFor, rankedPlayers, roomFacts, shareOf } from '../rules/roomBoard';
import { roomPathOf } from '../rules/shareLink';
import { RoomChicken } from './RoomChicken';
import { ShareButton } from './ShareButton';

/** A room with more players than this gets the laughing face. */
const CROWD = 5;
/** Longer rows of marks stay under the name on a wide screen too. */
const MARKS_BESIDE_NAME = 12;

/**
 * Everyone's result. Before playing: names and scores only.
 * @param {{room: object, title: string, playerId: ?string, onPlay: () => void, onReview: ?(() => void)}} props -
 *   `playerId` null before playing; `onPlay` then leads back to the join screen; `onReview` after a test just taken
 * @returns {JSX.Element} The chicken, the board and what to do next.
 */
export function RoomBoard({ room, title, playerId, onPlay, onReview }) {
  const ranked = rankedPlayers(room, playerId);
  const you = ranked.find((player) => player.isYou);
  const { line, isHappy } = boardLineFor(ranked);
  const { list, canScroll } = useOwnRowInView(you?.id);
  return (
    <>
      <RoomChicken face={faceOf(room.content, you, ranked.length, isHappy)} text={line} />
      <Card className="room-board">
        <header>
          <div>
            <h1>{title}</h1>
            <p className="caption">{roomFacts(room.content)} · first answers count</p>
          </div>
          <span className="room-count">
            {ranked.length} {ranked.length === 1 ? 'person' : 'people'}
          </span>
        </header>
        {/* A list that scrolls must be reachable by keyboard: Safari does not do that by itself. */}
        <ol ref={list} tabIndex={canScroll ? 0 : undefined} aria-label="Players">
          {ranked.map((player) => (
            <PlayerRow key={player.id} player={player} content={room.content} hasDetails={Boolean(you)} />
          ))}
        </ol>
      </Card>
      {you ? (
        <>
          <div className="room-actions">
            <InviteButton roomId={room.id} playerId={you.id} />
            <ShareButton
              share={shareOf(room.content, you.result)}
              bubble={{ text: line, situation: isHappy ? 'examPerfect' : 'examWithMistakes' }}
              label="Share my result"
              roomId={room.id}
            />
            {onReview && <Button onClick={onReview}>Review my mistakes</Button>}
          </div>
          <p className="caption room-note">Come back to this link any time. The board stays open.</p>
        </>
      ) : ranked.length >= ROOM_PLAYERS_MAX ? (
        <p className="caption room-note">This room is full ({ROOM_PLAYERS_MAX} players).</p>
      ) : (
        <div className="room-actions">
          <Button variant="primary" onClick={onPlay}>
            Play too
          </Button>
        </div>
      )}
    </>
  );
}

/**
 * Scrolls the list, not the page, to the reader's row when the board opens.
 * @param {?string} playerId - of the reader; undefined before playing
 * @returns {{list: object, canScroll: boolean}} `list` is the ref of the list; `canScroll` while it is taller than its box
 */
function useOwnRowInView(playerId) {
  const list = useRef(null);
  const [canScroll, setCanScroll] = useState(false);

  useEffect(() => {
    const box = list.current;
    const row = box.querySelector('[data-you]');
    if (row) box.scrollTop = row.offsetTop - (box.clientHeight - row.offsetHeight) / 2;
    const watcher = new ResizeObserver(() => setCanScroll(box.scrollHeight > box.clientHeight));
    watcher.observe(box);
    return () => watcher.disconnect();
  }, [playerId]);

  return { list, canScroll };
}

/**
 * The initial of a player in a coloured circle.
 * @param {{name: string}} props - the player's name
 * @returns {JSX.Element} The circle; decoration only.
 */
export function PlayerAvatar({ name }) {
  return (
    <span className="room-avatar" data-c={avatarColourOf(name)} aria-hidden="true">
      {[...name][0]}
    </span>
  );
}

/**
 * One player of the board.
 * @param {{player: object, content: object, hasDetails: boolean}} props - `player` from rankedPlayers; `hasDetails` once
 *   the reader has played: marks, the wrong letter, sections
 * @returns {JSX.Element} The row.
 */
function PlayerRow({ player, content, hasDetails }) {
  const { rank, name, isYou, isOwner, score, result } = player;
  return (
    <li className="room-row" data-you={isYou || undefined}>
      <span className="room-rank">{rank}</span>
      <PlayerAvatar name={name} />
      <span className="room-who">
        <b>{name}</b>
        {isYou && <small>you</small>}
        {isOwner && <small>started this</small>}
      </span>
      <strong>
        {score.correct}
        <small>/{score.count}</small>
      </strong>
      {hasDetails && <Details content={content} result={result} />}
    </li>
  );
}

/**
 * How a result came about: a mark per question, the wrong letter, or the score of each section.
 * @param {{content: object, result: object}} props - of the room and one player
 * @returns {?JSX.Element} null for a test of one section
 */
function Details({ content, result }) {
  if (content.kind === 'exam') {
    if (content.sections.length < 2) return null;
    const parts = content.sections.map((section, index) => `${section.label} ${result.scores[index]}`);
    return <span className="room-parts">{parts.join(' · ')}</span>;
  }
  if (content.kind === 'question') {
    return <span className="room-parts">{result.picked ? `Picked ${result.picked} ×` : 'Right ✓'}</span>;
  }
  const marks = [...result.results].map((mark) => mark === '1');
  return (
    <span className="room-marks" data-long={marks.length > MARKS_BESIDE_NAME || undefined}>
      {marks.map((isRight, index) => (
        <i key={index} data-right={isRight}>
          {isRight ? '✓' : '×'}
        </i>
      ))}
    </span>
  );
}

/**
 * Copies the room's link; when the browser refuses, the link is shown.
 * @param {{roomId: string, playerId: string}} props - of the room on screen, and of the reader
 * @returns {JSX.Element} The button.
 */
function InviteButton({ roomId, playerId }) {
  const [copied, setCopied] = useState(null); // true, or the link to copy by hand

  /**
   * Copies the link.
   * @returns {Promise<void>} once copied
   */
  async function invite() {
    const link = window.location.origin + roomPathOf(roomId, playerId);
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(link);
    }
  }

  return (
    <>
      <Button variant="primary" onClick={invite}>
        {copied === true ? 'Copied ✓' : 'Invite more friends'}
      </Button>
      {typeof copied === 'string' && <p className="share-problem">Copy this link by hand: {copied}</p>}
    </>
  );
}

/**
 * The face that goes with the board.
 * @param {object} content - of the room
 * @param {?object} you - the reader's row; null before playing
 * @param {number} count - players
 * @param {boolean} isHappy - from boardLineFor
 * @returns {string} a face of RoomChicken
 */
function faceOf(content, you, count, isHappy) {
  if (!you) return 'sideEye';
  if (count === 1) return 'smirk';
  if (content.kind === 'exam') return 'facepalm';
  if (count > CROWD) return 'rollingLaugh';
  return isHappy ? 'slowClap' : 'smirk';
}

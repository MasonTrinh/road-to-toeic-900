'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useProgress } from '@/features/progress/ProgressProvider';
import { upcomingSituations } from '@road-to-toeic/shared/angryChicken/reactions.js';
import { ChickenReaction } from '@/features/chicken/components/ChickenReaction';
import { useAngryChicken } from '@/features/chicken/state/useAngryChicken';
import { ShareButton } from '@/features/share/components/ShareButton';
import { firstPickOf, questionShare, setShare } from '@/features/share/rules/practiceShare';
import { useAutoNext, useAutoReplay } from '@/features/settings/listeningSettings';
import { Button } from '@/shared/ui/atoms/Button';
import { Icon } from '@/shared/ui/atoms/Icon';
import { IconButton } from '@/shared/ui/atoms/IconButton';
import { AudioPlayer } from '@/shared/ui/molecules/AudioPlayer';
import { PageHeader } from '@/shared/ui/molecules/PageHeader';
import { QuestionNav } from '@/shared/ui/molecules/QuestionNav';
import { Modal } from '@/shared/ui/organisms/Modal';
import { ScreenLayout } from '@/shared/ui/templates/ScreenLayout';
import { transcriptText } from '@/features/questions/transcript';
import { questionGroups, questionRange } from './groups';
import { setTaskLabel } from './setKind';
import { QuestionCards } from './QuestionCards';
import { QuestionStage } from './QuestionStage';
import { setPathFromId } from '@road-to-toeic/shared/setPath.js';
import { dayCrumbs } from '@/features/lesson/rules/crumbs';

/** Icon size in px for the phone-only Transcript and Previous icon buttons. */
const ICON_SIZE = 16;
/** Most groups shown as chips; more than this switches to pager + map + strip. */
const INLINE_LIMIT = 12;

/**
 * One 48px row: the audio player, Transcript (icon on phones) and the mode switch.
 * @param {{group: object, hideScript: boolean, autoPlay: boolean, loop: boolean, onPlayingChange: Function, modeSwitch?: any}} props
 * @returns {JSX.Element} The player row.
 */
function Player({ group, hideScript, autoPlay, loop, onPlayingChange, modeSwitch }) {
  const [open, setOpen] = useState(false);
  const transcript = transcriptText(group.questions.find((q) => q.transcript)?.transcript);
  return (
    <div className="clip-player">
      <AudioPlayer src={group.src} shortcuts autoPlay={autoPlay} loop={loop} onPlayingChange={onPlayingChange}>
        {!hideScript && transcript && (
          <>
            <Button size="sm" variant="ghost" className="player-text-btn" onClick={() => setOpen(true)}>
              Transcript
            </Button>
            <IconButton className="player-icon-btn" aria-label="Transcript" onClick={() => setOpen(true)}>
              <Icon name="list" size={ICON_SIZE} />
            </IconButton>
          </>
        )}
        {modeSwitch}
      </AudioPlayer>
      {!hideScript && transcript && (
        <Modal open={open} onClose={() => setOpen(false)} title="Transcript">
          <p style={{ whiteSpace: 'pre-line' }}>{transcript}</p>
        </Modal>
      )}
    </div>
  );
}

/** TOEIC Part 7: the reading sets of a Day. */
const READING_PART = 7;

/**
 * One practice set, a group of questions at a time: a set of a Day, or a `round` of random questions of one Part.
 * @param {object} props - `day`, `base` and `nextSet` place a lesson set.
 * @param {{crumbs: object[], results: object, onAnswer: Function, onFinish: ?Function, finishLabel?: string, place?: string,
 *   intro?: any, roomId?: string}} [props.round] - Replaces them for random or shared questions: they start unanswered even when solved
 *   before, and the last button ends the round (`onFinish` null: not yet). `place` is the lesson set they come from,
 *   `intro` stands above them; `roomId` is the room being played, so sharing all of it
 *   makes no other one.
 * @returns {JSX.Element} The practice screen.
 */
export function PracticeSet({ day, set, base = '', nextSet, letters, modeSwitch, renderResponse, round }) {
  const { progress, ready, answer } = useProgress();
  const [index, setIndex] = useState(0);
  const [retry, setRetry] = useState(null);
  const start = useRef(null);
  const firstPicks = useRef({}); // by question id: a lesson keeps only the latest pick, and the first one counts
  const delay = useAutoNext();
  const replay = useAutoReplay();
  const [solvedNow, setSolvedNow] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const single = Boolean(renderResponse);
  const groups = useMemo(() => questionGroups(set.questions, set.part, single), [set, single]);
  const group = groups[index];
  const { questions } = group;
  /**
   * The kept result of a question: of this round, or from the learner's progress.
   * @param {{id: string}} question - of this set
   * @returns {?object} the result, or null before an answer
   */
  const saved = (question) => (round ? round.results[question.id] : ready ? progress.listen[question.id] : null);
  const resultOf = (q) => retry?.[q.id] ?? saved(q);
  const graded = questions.filter((q) => q.answer);
  // Below `graded` and `resultOf`: the hook calls upcomingLines while this screen renders.
  const chicken = useAngryChicken({ isAudioPlaying: playing, upcoming: upcomingLines });
  const correct = graded.filter((q) => resultOf(q)?.correct).length;

  /** Navigator items: current, then wrong, then correct (all answered right), else todo. */
  const navItems = groups.map((entry, i) => ({
    key: entry.id,
    label: questionRange(entry),
    status:
      i === index
        ? 'current'
        : entry.questions.some((question) => saved(question)?.correct === false)
          ? 'wrong'
          : entry.questions.every((question) => saved(question)?.correct)
            ? 'correct'
            : 'todo',
  }));

  const movingNext = solvedNow && delay > 0 && index < groups.length - 1;

  // Count down only while audio is stopped and nothing is being shared; replaying restarts the count.
  useEffect(() => {
    if (!movingNext || playing || isSharing) return undefined;
    const timer = setTimeout(() => go(index + 1, true), delay * 1000);
    return () => clearTimeout(timer);
  }, [movingNext, delay, playing, isSharing, index]);

  function go(i, auto = false) {
    chicken.dismiss();
    setIndex(i);
    setRetry(null);
    setSolvedNow(false);
    setAutoPlay(auto);
    setIsSharing(false);
    start.current.scrollIntoView({ block: 'start' });
  }

  function pick(q, i, picked) {
    const prev = resultOf(q);
    if (!ready || prev?.correct || prev?.picked === picked) return;
    const correct = q.answer ? q.answer === picked : null;
    firstPicks.current[q.id] = firstPickOf(prev, firstPicks.current[q.id], picked);
    // Replaying a solved question must never erase earned progress.
    if (!progress.listen[q.id]?.correct) answer(q.id, picked, correct);
    round?.onAnswer(q, picked);
    if (retry) setRetry({ ...retry, [q.id]: { picked, correct, tries: retry[q.id].tries + 1 } });
    if (correct !== null) tellChicken(q, correct, prev);
    // Only the answer just given triggers it: revisiting a solved question does not advance.
    if (correct && group.src && graded.every((other) => other === q || resultOf(other)?.correct)) setSolvedNow(true);
  }

  /**
   * What the next answer on this screen could make the chicken say.
   * @param {number} wrongStreak - wrong answers in a row so far
   * @returns {string[]} situations; none once the screen is solved
   */
  function upcomingLines(wrongStreak) {
    const open = graded.filter(isUnsolved);
    if (!open.length) return [];
    const left = set.questions.filter((question) => question.answer && isUnsolved(question));
    return upcomingSituations({ wrongStreak, isListening: isListeningSet(), isNearEnd: left.length <= open.length });
  }

  /**
   * Whether a question still waits for its right answer.
   * @param {object} question - of this set
   * @returns {boolean} true until it is answered right
   */
  function isUnsolved(question) {
    return !resultOf(question)?.correct;
  }

  /**
   * Whether this set is heard rather than read.
   * @returns {boolean} true in a listening exercise
   */
  function isListeningSet() {
    return Boolean(group.src) || base.endsWith('/listen');
  }

  /**
   * Passes one graded answer on to the angry chicken.
   * @param {object} question - the answered question
   * @param {boolean} isCorrect - whether the pick was right
   * @param {?object} previous - the result this question had before the pick
   * @returns {void}
   */
  function tellChicken(question, isCorrect, previous) {
    chicken.reactToAnswer({
      place: question.id,
      isCorrect,
      hadWrongAnswer: previous?.correct === false,
      isListening: isListeningSet(),
      isSetFinished:
        isCorrect &&
        set.questions.every((other) => !other.answer || other.id === question.id || resultOf(other)?.correct),
    });
  }

  /**
   * The chicken under one question card.
   * @param {object} question - the card's question
   * @returns {?JSX.Element} the reaction, when the chicken stands there
   */
  function chickenUnder(question) {
    const bubble = chicken.bubbleFor(question.id);
    return bubble && <ChickenReaction {...bubble} action={shareButton(question, bubble)} />;
  }

  /**
   * The button that shares what the chicken just said: the whole set once it is finished, else the question.
   * @param {object} question - the card's question
   * @param {{situation: string}} bubble - what the chicken shows
   * @returns {?JSX.Element} the button; null when the answer is gone, e.g. after signing out with the chicken still up
   */
  function shareButton(question, bubble) {
    const result = resultOf(question);
    if (!result) return null;
    const isSetDone = bubble.situation === 'setDone' && set.questions.length > 1; // one shared question is no set
    const from = { place: round ? (round.place ?? null) : placeOf(base, set), part: question.part ?? set.part };
    const share = isSetDone
      ? setShare({ questions: set.questions, resultOf, ...from })
      : questionShare({ question, result: { ...result, firstPicked: firstPickFor(question, result) }, ...from });
    const label = isSetDone ? 'Share my result' : 'Share';
    const isWholeRoom = isSetDone || set.questions.length === 1;
    return (
      <ShareButton
        share={share}
        bubble={bubble}
        label={label}
        roomId={isWholeRoom ? round?.roomId : undefined}
        hideBoard={Boolean(round?.roomId) && !isWholeRoom}
        onOpenChange={setIsSharing}
      />
    );
  }

  /**
   * The first pick of a question, as far as this screen or the round knows it.
   * @param {{id: string}} question - of this set
   * @param {{firstPicked?: string}} result - its kept result
   * @returns {?string} "B"; null when the answer was given before this screen opened
   */
  function firstPickFor(question, result) {
    return firstPicks.current[question.id] ?? result.firstPicked ?? null;
  }

  // Player row spans the full work width above the stage (not inside the left column).
  const controls =
    group.src || modeSwitch || set.fullAudio ? (
      <>
        {group.src && (
          <Player
            group={group}
            hideScript={single}
            autoPlay={autoPlay}
            loop={replay && !movingNext}
            onPlayingChange={setPlaying}
            modeSwitch={modeSwitch}
          />
        )}
        {!group.src && modeSwitch}
        {set.fullAudio && <p className="caption">A full-length audio track is also available for this set.</p>}
      </>
    ) : null;

  const footer = (
    <>
      <Button className="foot-text-btn" disabled={!index} onClick={() => go(index - 1)}>
        Previous
      </Button>
      <IconButton
        size="md"
        className="foot-icon-btn"
        aria-label="Previous"
        disabled={!index}
        onClick={() => go(index - 1)}
      >
        <Icon name="chevron" size={ICON_SIZE} style={{ transform: 'rotate(180deg)' }} />
      </IconButton>
      {!renderResponse && graded.length > 0 && <span>{`${correct + '/' + graded.length} correct`}</span>}
      {!renderResponse && !round && (
        <Button
          variant="quiet"
          onClick={() => {
            chicken.startOver();
            setSolvedNow(false);
            setRetry(Object.fromEntries(questions.map((q) => [q.id, { tries: 0 }])));
          }}
        >
          Retry
        </Button>
      )}
      {index < groups.length - 1 ? (
        <Button variant="primary" onClick={() => go(index + 1)}>
          Next
        </Button>
      ) : round ? (
        <Button variant="primary" disabled={!round.onFinish} onClick={round.onFinish}>
          {round.finishLabel ?? 'See result'}
        </Button>
      ) : (
        <Button
          variant="primary"
          href={nextSet ? base + '/' + setPathFromId(nextSet.id) : base}
          title={nextSet ? nextSet.title : 'All sets complete — back to list →'}
        >
          {nextSet ? 'Next set' : 'Back to list'}
        </Button>
      )}
    </>
  );

  const crumbs = round?.crumbs ?? lessonCrumbs(day, set, base);

  const taskLabel = setTaskLabel(set, {
    listening: base.endsWith('/listen'),
    dictation: base.endsWith('/listen') && single,
  });

  return (
    <ScreenLayout
      className="practice-set"
      rootRef={start}
      footer={footer}
      header={<PageHeader compact crumbs={crumbs} title={set.title} subtitle={taskLabel} />}
      toolbar={
        <>
          {round?.intro}
          {controls}
          {groups.length > 1 && (
            <QuestionNav
              items={navItems}
              current={index}
              onSelect={go}
              strip={groups.length > INLINE_LIMIT}
              prefix={groups.length > INLINE_LIMIT ? `Q${questionRange(group)}` : ''}
            />
          )}
        </>
      }
    >
      <QuestionStage questions={questions} part={set.part}>
        {renderResponse ? (
          renderResponse(questions[0])
        ) : (
          <QuestionCards
            questions={questions}
            part={set.part}
            letters={letters}
            practice
            disabled={!ready}
            resultOf={resultOf}
            onPick={pick}
            renderBelow={chickenUnder}
          />
        )}
      </QuestionStage>
    </ScreenLayout>
  );
}

/**
 * Where a lesson set is, for a share link.
 * @param {string} base - the address of the set list, '/day/<slug>/listen'
 * @param {{id: string}} set - the set on screen
 * @returns {string} '<slug>/listen/<set>'
 */
function placeOf(base, set) {
  return `${base.replace('/day/', '')}/${setPathFromId(set.id)}`;
}

/**
 * The trail of a set inside its Day.
 * @param {object} day - the lesson
 * @param {{title: string}} set - the set on screen
 * @param {string} base - the address of the set list, '/day/<slug>/listen'
 * @returns {object[]} crumbs for PageHeader
 */
function lessonCrumbs(day, set, base) {
  const listLabel = base.endsWith('/listen')
    ? 'Listening practice'
    : day.exercises.some((item) => item.part === READING_PART)
      ? 'Reading practice'
      : 'Grammar quiz';
  return dayCrumbs(base.split('/')[2], day, { label: listLabel, href: base }, { label: set.title }); // clean-code-ok: '/day/<slug>/…'
}

'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from '@/features/language/LanguageProvider';
import { useProgress } from '@/features/progress/ProgressProvider';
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
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  const transcript = transcriptText(group.questions.find((q) => q.transcript)?.transcript);
  return (
    <div className="clip-player">
      <AudioPlayer src={group.src} shortcuts autoPlay={autoPlay} loop={loop} onPlayingChange={onPlayingChange}>
        {!hideScript && transcript && (
          <>
            <Button size="sm" variant="ghost" className="player-text-btn" onClick={() => setOpen(true)}>
              {t('Transcript')}
            </Button>
            <IconButton className="player-icon-btn" aria-label={t('Transcript')} onClick={() => setOpen(true)}>
              <Icon name="list" size={ICON_SIZE} />
            </IconButton>
          </>
        )}
        {modeSwitch}
      </AudioPlayer>
      {!hideScript && transcript && (
        <Modal open={open} onClose={() => setOpen(false)} title={t('Transcript')}>
          <p style={{ whiteSpace: 'pre-line' }}>{transcript}</p>
        </Modal>
      )}
    </div>
  );
}

/** TOEIC Part 7: the reading sets of a Day. */
const READING_PART = 7;

/** One practice set, a group of questions at a time. */
export function PracticeSet({ day, set, base, nextSet, letters, modeSwitch, renderResponse }) {
  const t = useTranslation();
  const { progress, ready, answer } = useProgress();
  const [index, setIndex] = useState(0);
  const [retry, setRetry] = useState(null);
  const start = useRef(null);
  const delay = useAutoNext();
  const replay = useAutoReplay();
  const [solvedNow, setSolvedNow] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const single = Boolean(renderResponse);
  const groups = useMemo(() => questionGroups(set.questions, set.part, single), [set, single]);
  const group = groups[index];
  const { questions } = group;
  const saved = (q) => (ready ? progress.listen[q.id] : null);
  const resultOf = (q) => retry?.[q.id] ?? saved(q);
  const graded = questions.filter((q) => q.answer);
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

  // Count down only while audio is stopped; replaying restarts the count.
  useEffect(() => {
    if (!movingNext || playing) return undefined;
    const timer = setTimeout(() => go(index + 1, true), delay * 1000);
    return () => clearTimeout(timer);
  }, [movingNext, delay, playing, index]);

  function go(i, auto = false) {
    setIndex(i);
    setRetry(null);
    setSolvedNow(false);
    setAutoPlay(auto);
    start.current.scrollIntoView({ block: 'start' });
  }

  function pick(q, i, picked) {
    const prev = resultOf(q);
    if (!ready || prev?.correct || prev?.picked === picked) return;
    const correct = q.answer ? q.answer === picked : null;
    // Replaying a solved question must never erase earned progress.
    if (!saved(q)?.correct) answer(q.id, picked, correct);
    if (retry) setRetry({ ...retry, [q.id]: { picked, correct, tries: retry[q.id].tries + 1 } });
    // Only the answer just given triggers it: revisiting a solved question does not advance.
    if (correct && group.src && graded.every((other) => other === q || resultOf(other)?.correct)) setSolvedNow(true);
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
        {set.fullAudio && <p className="caption">{t('A full-length audio track is also available for this set.')}</p>}
      </>
    ) : null;

  const footer = (
    <>
      <Button className="foot-text-btn" disabled={!index} onClick={() => go(index - 1)}>
        {t('Previous')}
      </Button>
      <IconButton
        size="md"
        className="foot-icon-btn"
        aria-label={t('Previous')}
        disabled={!index}
        onClick={() => go(index - 1)}
      >
        <Icon name="chevron" size={ICON_SIZE} style={{ transform: 'rotate(180deg)' }} />
      </IconButton>
      {!renderResponse && graded.length > 0 && <span>{t('{0} correct', [correct + '/' + graded.length])}</span>}
      {!renderResponse && (
        <Button
          variant="quiet"
          onClick={() => {
            setSolvedNow(false);
            setRetry(Object.fromEntries(questions.map((q) => [q.id, { tries: 0 }])));
          }}
        >
          {t('Retry')}
        </Button>
      )}
      {index < groups.length - 1 ? (
        <Button variant="primary" onClick={() => go(index + 1)}>
          {t('Next')}
        </Button>
      ) : (
        <Button
          variant="primary"
          href={nextSet ? base + '/' + setPathFromId(nextSet.id) : base}
          title={nextSet ? t(nextSet.title) : t('All sets complete — back to list →')}
        >
          {nextSet ? t('Next set') : t('Back to list')}
        </Button>
      )}
    </>
  );

  const listLabel = base.endsWith('/listen')
    ? t('Listening practice')
    : day.exercises.some((item) => item.part === READING_PART)
      ? t('Reading practice')
      : t('Grammar quiz');
  const crumbs = dayCrumbs(t, base.split('/')[2], day, { label: listLabel, href: base }, { label: set.title });

  const taskLabel = setTaskLabel(set, {
    listening: base.endsWith('/listen'),
    dictation: base.endsWith('/listen') && single,
  });

  return (
    <ScreenLayout
      className="practice-set"
      rootRef={start}
      footer={footer}
      header={<PageHeader compact crumbs={crumbs} title={set.title} subtitle={taskLabel && t(taskLabel)} />}
      toolbar={
        <>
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
          />
        )}
      </QuestionStage>
    </ScreenLayout>
  );
}

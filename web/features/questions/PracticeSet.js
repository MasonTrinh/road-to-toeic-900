'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from '@/features/language/LanguageProvider';
import { useProgress } from '@/features/progress/ProgressProvider';
import { useAutoNext, useAutoReplay } from '@/features/settings/listeningSettings';
import { Button } from '@/shared/ui/atoms/Button';
import { AudioPlayer } from '@/shared/ui/molecules/AudioPlayer';
import { PageHeader } from '@/shared/ui/molecules/PageHeader';
import { StepList } from '@/shared/ui/molecules/StepList';
import { Modal } from '@/shared/ui/organisms/Modal';
import { ScreenLayout } from '@/shared/ui/templates/ScreenLayout';
import { transcriptText } from '@/features/questions/transcript';
import { questionGroups, questionRange } from './groups';
import { QuestionCards } from './QuestionCards';
import { QuestionStage } from './QuestionStage';
import { setPathFromId } from '@road-to-toeic/shared/setPath.js';

function Player({ group, hideScript, autoPlay, loop, onPlayingChange }) {
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  const transcript = transcriptText(group.questions.find((q) => q.transcript)?.transcript);
  return (
    <div className="clip-player">
      <AudioPlayer src={group.src} shortcuts autoPlay={autoPlay} loop={loop} onPlayingChange={onPlayingChange} />
      {!hideScript && transcript && (
        <>
          <Button size="sm" onClick={() => setOpen(true)}>
            {t('Transcript')}
          </Button>
          <Modal open={open} onClose={() => setOpen(false)} title={t('Transcript')}>
            <p style={{ whiteSpace: 'pre-line' }}>{transcript}</p>
          </Modal>
        </>
      )}
    </div>
  );
}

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

  // Nothing for the left column: drop it (QuestionStage then uses one column).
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
          />
        )}
        {modeSwitch}
        {set.fullAudio && <p className="caption">{t('A full-length audio track is also available for this set.')}</p>}
      </>
    ) : null;

  const footer = (
    <>
      <Button disabled={!index} onClick={() => go(index - 1)}>
        {t('Previous')}
      </Button>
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

  return (
    <ScreenLayout
      className="practice-set"
      rootRef={start}
      footer={footer}
      header={<PageHeader eyebrow={day.title} title={set.title} subtitle={set.subtitle} />}
      toolbar={
        groups.length > 1 && (
          <StepList
            items={groups}
            currentIndex={index}
            onPick={go}
            labelOf={questionRange}
            isDone={(g) => g.questions.every((q) => saved(q)?.correct)}
            isWrong={(g) => g.questions.some((q) => saved(q)?.correct === false)}
          />
        )
      }
    >
      <QuestionStage questions={questions} controls={controls}>
        {renderResponse ? (
          renderResponse(questions[0])
        ) : (
          <QuestionCards
            questions={questions}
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

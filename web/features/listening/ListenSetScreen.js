'use client';

import { useState } from 'react';
import { useTranslation } from '@/features/language/LanguageProvider';
import { useProgress } from '@/features/progress/ProgressProvider';
import { PracticeSet } from '@/features/questions/PracticeSet';
import { Notice } from '@/shared/ui/atoms/Notice';
import { Switch } from '@/shared/ui/atoms/Switch';
import { DictationPanel } from './DictationPanel';
import { choicesOf, isGradable, usesDictation } from './listeningRules';
import { setPathFromId } from '@road-to-toeic/shared/setPath.js';

export function ListenSetScreen({ slug, setId, day }) {
  const t = useTranslation();
  const at = day.listening.findIndex(s => setPathFromId(s.id) === setId);
  const set = day.listening[at];
  const { progress, ready, setDictation } = useProgress();
  const [writing, setWriting] = useState(false);

  if (!set) return <Notice>{t('Listening set not found: “')}{setId}&rdquo;.</Notice>;

  const letters = choicesOf(set);
  const modeSwitch = isGradable(set) && ![3, 4].includes(set.part) && (
    <Switch checked={writing} onChange={() => setWriting(on => !on)}
      title={`${t('Dictation mode — transcribe the audio instead of choosing')} ${letters[0]}–${letters.at(-1)}`}>
      <span className="switch-label">{t('Dictation')}</span>
    </Switch>
  );

  return (
    <PracticeSet key={set.id} day={day} set={set} base={`/day/${slug}/listen`}
      nextSet={day.listening[at + 1]} letters={letters} modeSwitch={modeSwitch}
      renderResponse={usesDictation(set, writing) ? item => (
        <DictationPanel key={item.id} item={item} slug={slug}
          value={(ready && progress.dictation[item.id]?.[0]) || ''}
          onChange={value => setDictation(item.id, [value])} />
      ) : null} />
  );
}

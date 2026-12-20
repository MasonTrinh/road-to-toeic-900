'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { useTranslation } from '@/features/language/LanguageProvider';
import { useProgress } from '@/features/progress/ProgressProvider';
import { GameSkeleton } from './components/GameSkeleton';
import { MODES, practiceWords, selectWords } from './rules/practice';
import { GameArt } from './components/GameArt';
import { Select } from '@/shared/ui/atoms/Select';
import { Icon } from '@/shared/ui/atoms/Icon';
import { PageHeader } from '@/shared/ui/molecules/PageHeader';
import { dayCrumbs } from '@/features/lesson/rules/crumbs';

const loadPractice = () => import('./practice/PracticeSession');
const loadMatch = () => import('./match/MatchGame');
const loadBlocks = () => import('./blocks/BlockPuzzleGame');
const loadBlast = () => import('./blast/WordBlast');
const loading = () => <GameSkeleton session />;
const PracticeSession = dynamic(() => loadPractice().then((module) => module.PracticeSession), { loading });
const MatchGame = dynamic(() => loadMatch().then((module) => module.MatchGame), { loading });
const BlockPuzzle = dynamic(() => loadBlocks().then((module) => module.BlockPuzzle), { loading });
const WordBlast = dynamic(() => loadBlast().then((module) => module.WordBlast), { loading });
// Warm only the game being approached, instead of downloading every game upfront.
function warmGame(id) {
  const load = id === 'match' ? loadMatch : id === 'blocks' ? loadBlocks : id === 'blast' ? loadBlast : loadPractice;
  void load().catch(() => {});
}

/** Games for ONE lesson: progress is looked up in the shared store by word ID. */
export function GameScreen({ slug, day }) {
  const { ready, progress, setVocab, setStar } = useProgress();
  return <VocabularyGames slug={slug} day={day} ready={ready} progress={progress} setVocab={setVocab} setStar={setStar} />;
}

/**
 * The vocabulary games for any word list (`day.vocabulary`): one lesson's, or across
 * lessons (see features/vocabulary/VocabularyBookScreen). The caller passes progress and
 * the two write functions; both modes use the same word IDs. `slug` is set for one lesson
 * (breadcrumb Lessons › Lesson N › …); without it the trail starts at Vocabulary.
 * @param {{slug?: string, day: object, ready: boolean, progress: object, setVocab: Function, setStar: Function, subtitle?: string, onExit?: Function}} props -
 *   Lesson slug, word list, progress and its writers, optional subtitle and exit.
 * @returns {JSX.Element} The games home or the running game.
 */
export function VocabularyGames({ slug, day, ready, progress, setVocab, setStar, subtitle, onExit }) {
  const t = useTranslation();
  const [filter, setFilter] = useState('all');
  const [accent, setAccent] = useState('us');
  const [mode, setMode] = useState(null);
  const [sessionWords, setSessionWords] = useState([]);
  const vocabulary = day.vocabulary;
  const selected = selectWords(vocabulary, progress, filter);
  const available = (id) => practiceWords(selected, id).length;

  function start(nextMode) {
    setSessionWords(selected);
    setMode(nextMode);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function home() {
    setMode(null);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  const exit = onExit ? (
    <button type="button" className="arcade-secondary" onClick={onExit}>
      ← {t('Back to the word list')}
    </button>
  ) : null;

  if (!ready) return <GameSkeleton />;
  if (mode?.id === 'blocks')
    return (
      <div className="arcade">
        <BlockPuzzle
          words={sessionWords}
          accent={accent}
          onHome={home}
          onMiss={(word) => setVocab(word.id, 'unknown')}
        />
      </div>
    );
  if (mode?.id === 'blast')
    return (
      <div className="arcade">
        <WordBlast words={sessionWords} accent={accent} onHome={home} onMiss={(word) => setVocab(word.id, 'unknown')} />
      </div>
    );
  if (mode?.id === 'match')
    return (
      <div className="arcade">
        <MatchGame words={sessionWords} accent={accent} onHome={home} onMiss={(word) => setVocab(word.id, 'unknown')} />
      </div>
    );
  if (mode)
    return (
      <div className="arcade">
        <PracticeSession
          mode={mode}
          words={sessionWords}
          accent={accent}
          onHome={home}
          onMiss={(word, spelling) => {
            setVocab(word.id, 'unknown');
            if (spelling) setStar(word.id, true);
          }}
        />
      </div>
    );

  return (
    <div className="arcade arcade-home">
      {exit}
      <PageHeader
        crumbs={
          slug
            ? dayCrumbs(t, slug, day, { label: t('Vocabulary game') })
            : [{ label: t('Vocabulary'), onClick: onExit }, { label: t('Vocabulary game') }]
        }
        title={t('Vocabulary game')}
        subtitle={subtitle || t('Listen, spell, and match the words in this lesson.')}
      />
      <div className="arcade-settings">
        <div className="arcade-filters" role="group" aria-label={t('Choose your words')}>
          {[
            ['all', 'All words'],
            ['starred', 'Starred'],
            ['review', 'To review'],
          ].map(([id, label]) => (
            <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>
              {t(label)}
            </button>
          ))}
        </div>
        <label className="arcade-accent">
          <Icon name="headphones" size={18} />
          <span>{t('Audio')}</span>
          <Select value={accent} onChange={(event) => setAccent(event.target.value)} aria-label={t('Audio accent')}>
            <option value="us">{t('American audio')}</option>
            <option value="uk">{t('British audio')}</option>
          </Select>
        </label>
      </div>

      {available('spell') === 0 && (
        <div className="arcade-empty" role="status">
          <h3>{t('No words available yet')}</h3>
          <p>
            {t(
              filter === 'all'
                ? 'These words need audio before the games are ready.'
                : 'Try all words, or add words to this list from your flashcards.',
            )}
          </p>
        </div>
      )}
      <div className="arcade-grid">
        {MODES.map((game) => {
          const count = available(game.id);
          const disabled = count < (['meaning', 'match', 'blocks', 'blast'].includes(game.id) ? 2 : 1);
          return (
            <button
              type="button"
              className={`arcade-game-card arcade-tone-${game.tone}`}
              data-mode={game.id}
              key={game.id}
              onClick={() => start(game)}
              onPointerEnter={() => !disabled && warmGame(game.id)}
              onFocus={() => !disabled && warmGame(game.id)}
              onPointerDown={() => !disabled && warmGame(game.id)}
              disabled={disabled}
            >
              <div className="arcade-card-art">
                <span className="arcade-game-tag">{t(game.tag)}</span>
                <GameArt kind={game.id} />
                <span className="arcade-card-arrow" aria-hidden="true">
                  ↗
                </span>
              </div>
              <div className="arcade-card-copy">
                <h3>{t(game.title)}</h3>
                <p>{t(game.description)}</p>
                <span className="arcade-card-meta">
                  {count ? t('{0} words', [count]) : t('No matching words')} <span aria-hidden="true">·</span>{' '}
                  {t(game.id === 'sprint' ? '60 seconds' : 'Your pace')}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

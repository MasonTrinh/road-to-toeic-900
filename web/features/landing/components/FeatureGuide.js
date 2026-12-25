import { useEffect, useRef, useState } from 'react';
import { APP_GUIDE, GUIDE_GROUPS } from '@road-to-toeic/shared/appGuide/index.js';
import { FeatureClip } from '../previews/FeatureClip';
import { wantsLessMotion } from '../state/chickEvents';
import { FeatureDetail } from './FeatureDetail';
import { RevealTitle } from './RevealTitle';

const FEATURE_HASH = /^#feature-(.+)/;
const VISIBLE_SHARE = 0.25;

/** Page tint and the chick's line, per group. */
const GROUP_LOOK = {
  study: { mood: 'lilac', say: 'Choose a card and I’ll show you how it works.' },
  practice: { mood: 'mint', say: 'Train your ears here, then take a timed test.' },
  account: { mood: 'lemon', say: 'Study as a guest, or sign in to keep it on every device.' },
};

/**
 * Every feature. Pressing one opens how to use it, its limits and its questions. All the words
 * come from packages/shared/appGuide.
 * @param {{hasClips?: boolean}} props - Whether each one shows its moving preview; a page of plain lists has none.
 * @returns {JSX.Element} The section.
 */
export function FeatureGuide({ hasClips = true }) {
  const section = useRef(null);
  const visible = useVisibleFeatures(section);
  const [openId, setOpenId] = useOpenFeature();

  return (
    <section id="features" className="lp-features" ref={section}>
      <div className="lp-features-head">
        <div>
          <RevealTitle>Everything you can do here</RevealTitle>
          <p className="visually-hidden">Choose a feature to see how to use it and what it cannot do.</p>
        </div>
      </div>
      {GUIDE_GROUPS.map((group) => {
        const features = APP_GUIDE.filter((feature) => feature.group === group.id);
        const chosen = features.find((feature) => feature.id === openId);
        return (
          <div key={group.id} className="lp-group">
            <h3>{group.label}</h3>
            <div
              className="lp-feature-grid"
              data-say={GROUP_LOOK[group.id].say}
              data-perch=""
              data-mood={GROUP_LOOK[group.id].mood}
              data-reveal="deal"
            >
              {features.map((feature, index) => (
                <button
                  key={feature.id}
                  type="button"
                  className="lp-feature"
                  style={{ '--i': index }}
                  data-id={feature.id}
                  aria-expanded={openId === feature.id}
                  aria-controls={openId === feature.id ? `about-${feature.id}` : undefined}
                  onClick={() => setOpenId(openId === feature.id ? null : feature.id)}
                >
                  {hasClips && <FeatureClip id={feature.id} playing={visible.has(feature.id)} />}
                  <span className="lp-feature-text">
                    <b>{feature.name}</b>
                    <span>{feature.summary}</span>
                  </span>
                </button>
              ))}
            </div>
            {chosen && <FeatureDetail key={chosen.id} feature={chosen} onClose={() => setOpenId(null)} />}
          </div>
        );
      })}
    </section>
  );
}

/**
 * Which previews are on screen: those play, over and over; the others rest. "Reduce motion" plays none.
 * @param {{current: HTMLElement}} section - Ref around the feature cards.
 * @returns {Set<string>} Feature ids.
 */
function useVisibleFeatures(section) {
  const [visible, setVisible] = useState(() => new Set());
  useEffect(() => {
    if (wantsLessMotion()) return undefined;
    const watcher = new IntersectionObserver(
      (entries) =>
        setVisible((before) => {
          const now = new Set(before);
          entries.forEach(({ target, isIntersecting }) => now[isIntersecting ? 'add' : 'delete'](target.dataset.id));
          return now;
        }),
      { threshold: VISIBLE_SHARE },
    );
    section.current.querySelectorAll('[data-id]').forEach((node) => watcher.observe(node));
    return () => watcher.disconnect();
  }, [section]);
  return visible;
}

/**
 * The open feature. A link to #feature-<id> anywhere on the page opens it too.
 * @returns {[string|null, (id: string|null) => void]} Its id and how to change it.
 */
function useOpenFeature() {
  const [openId, setOpenId] = useState(null);
  useEffect(() => {
    /**
     * Opens the feature named in the address.
     * @returns {void}
     */
    function followHash() {
      const id = window.location.hash.match(FEATURE_HASH)?.[1];
      if (APP_GUIDE.some((feature) => feature.id === id)) setOpenId(id);
    }
    followHash();
    window.addEventListener('hashchange', followHash);
    return () => window.removeEventListener('hashchange', followHash);
  }, []);
  useEffect(() => {
    if (openId) document.getElementById(`about-${openId}`).scrollIntoView({ block: 'nearest' });
  }, [openId]);
  return [openId, setOpenId];
}

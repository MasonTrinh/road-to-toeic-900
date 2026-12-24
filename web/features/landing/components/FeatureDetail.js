import { useEffect, useState } from 'react';
import { Button } from '@/shared/ui/atoms/Button';
import { FeatureClip } from '../previews/FeatureClip';
import { wantsLessMotion } from '../state/chickEvents';

const SIGN_IN = {
  no: 'No account needed',
  partly: 'Partly needs Google sign-in',
  google: 'Needs Google sign-in',
};

/**
 * One feature in full: what it does, how to use it, its limits and common questions.
 * @param {{feature: object, onClose: () => void}} props - An entry of packages/shared/appGuide and what "Close" does.
 * @returns {JSX.Element} The panel.
 */
export function FeatureDetail({ feature, onClose }) {
  const [playing, setPlaying] = useState(false);
  useEffect(() => setPlaying(!wantsLessMotion()), []);

  return (
    <article className="lp-detail" id={`about-${feature.id}`}>
      <div className="lp-detail-clip">
        <FeatureClip id={feature.id} playing={playing} captions />
      </div>
      <div className="lp-detail-main">
        <div className="lp-detail-head">
          <h4>{feature.name}</h4>
          <Button size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
        <p>{feature.whatItDoes}</p>
        <h5>How to use it</h5>
        <ol>
          {feature.howToUse.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p className="lp-feature-meta">
          <span>
            <b>Where</b> {feature.where.map((place) => place.label).join(' · ')}
          </span>
          <span>
            <b>Account</b> {[SIGN_IN[feature.signIn.needed], feature.signIn.note].filter(Boolean).join('. ')}
          </span>
        </p>
      </div>
      <div className="lp-detail-side">
        <h5>Good to know</h5>
        <ul>
          {feature.limits.map((limit) => (
            <li key={limit}>{limit}</li>
          ))}
        </ul>
      </div>
      <dl>
        {feature.questions.map(({ q: question, a: answer }) => (
          <div key={question}>
            <dt>{question}</dt>
            <dd>{answer}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

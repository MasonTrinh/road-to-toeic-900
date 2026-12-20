'use client';

import { useTranslation } from '@/features/language/LanguageProvider';
import { Icon } from '@/shared/ui/atoms/Icon';

const CHEVRON_SIZE = 16;

/**
 * Stepper in one block: previous · "label · n / N" · next.
 * @param {{current: number, count: number, onChange: Function, label?: string, className?: string}} props -
 *   0-based index, total, called with the new index, optional label before the count (e.g. "Q101"), extra classes.
 * @returns {JSX.Element} The pager.
 */
export function Pager({ current, count, onChange, label = '', className = '' }) {
  const t = useTranslation();
  return (
    <span className={['pager', className].filter(Boolean).join(' ')}>
      <button
        type="button"
        className="pager-step"
        disabled={current <= 0}
        onClick={() => onChange(current - 1)}
        aria-label={t('Previous question')}
      >
        <Icon name="chevron" size={CHEVRON_SIZE} style={{ transform: 'scaleX(-1)' }} />
      </button>
      <b className="pager-label" aria-live="polite">
        {label && <>{label} </>}
        <small>
          {label && '· '}
          {current + 1} / {count}
        </small>
      </b>
      <button
        type="button"
        className="pager-step"
        disabled={current >= count - 1}
        onClick={() => onChange(current + 1)}
        aria-label={t('Next question')}
      >
        <Icon name="chevron" size={CHEVRON_SIZE} />
      </button>
    </span>
  );
}

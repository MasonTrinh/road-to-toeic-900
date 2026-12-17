'use client';

import { useTranslation } from '@/features/language/LanguageProvider';

/** Progress bar with a percentage and optional `label`. size="sm" is the bar only, for tight spots. */
export function Progress({ percent, label, size }) {
  const t = useTranslation();
  const value = Math.max(0, Math.min(100, Math.round(percent || 0)));
  if (size === 'sm') {
    return (
      <span className="progress-track progress-track-sm">
        <i className="progress-fill" style={{ width: `${value}%` }} />
      </span>
    );
  }
  return (
    <div
      className="progress"
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      {label && <span>{t(label)}</span>}
      <span className="progress-track">
        <i className="progress-fill" style={{ width: `${value}%` }} />
      </span>
      <span>{value}%</span>
    </div>
  );
}

/**
 * Star toggle. It keeps the `icon-btn` class on purpose: a vocabulary card flips when
 * its face is clicked but ignores anything inside `.icon-btn`, so starring does not
 * flip the card.
 */
export function StarToggle({ on, label, className = '', ...props }) {
  return (
    <button
      type="button"
      className={`icon-btn star-toggle ${on ? 'is-on' : ''} ${className}`}
      aria-pressed={Boolean(on)}
      aria-label={label}
      title={label}
      {...props}
    >
      {on ? '★' : '☆'}
    </button>
  );
}

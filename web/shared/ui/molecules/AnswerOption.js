/**
 * One answer choice: a letter badge and content. Same semantics as `.clip-option`
 * (button with `aria-pressed`), so a screen can swap it in without behaviour change.
 * @param {{letter: string, state?: "default" | "selected" | "correct" | "wrong", disabled?: boolean, onClick?: Function, className?: string, children?: any}} props - The rest goes to <button>.
 * @returns {JSX.Element} The button row.
 */
export function AnswerOption({ letter, state = 'default', disabled, onClick, className = '', children, ...props }) {
  const cls = ['answer-option', className].filter(Boolean).join(' ');
  return (
    <button
      type="button"
      className={cls}
      aria-pressed={state !== 'default'}
      data-state={state}
      disabled={disabled}
      onClick={onClick}
      {...props}
    >
      <span className="answer-option-key" aria-hidden="true">
        {letter}
      </span>
      <span className="answer-option-text">{children}</span>
    </button>
  );
}

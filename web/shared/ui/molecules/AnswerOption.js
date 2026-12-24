/**
 * One answer choice: a letter badge and content. Toggle button with `aria-pressed`;
 * `state` drives the selected/correct/wrong look, `selectedLook` how strong the selected one is.
 * @param {{letter: string, state?: "default" | "selected" | "correct" | "wrong", selectedLook?: "filled" | "outlined", disabled?: boolean,
 *   onClick?: Function, className?: string, children?: any}} props - The rest goes to <button>.
 * @returns {JSX.Element} The button row.
 */
export function AnswerOption({
  letter,
  state = 'default',
  selectedLook = 'filled',
  disabled,
  onClick,
  className = '',
  children,
  ...props
}) {
  const cls = ['answer-option', className].filter(Boolean).join(' ');
  return (
    <button
      type="button"
      className={cls}
      aria-pressed={state !== 'default'}
      data-state={state}
      data-selected-look={selectedLook}
      disabled={disabled}
      onClick={onClick}
      {...props}
    >
      <span className="answer-option-key">{letter}</span>
      <span className="answer-option-text">{children}</span>
    </button>
  );
}

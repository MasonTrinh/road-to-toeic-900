/**
 * Icon-only button. `size` "sm" (32px, default) or "md" (40px); the class stays
 * `icon-btn` because flashcards use it to ignore flips.
 * @param {{size?: "sm" | "md", className?: string}} props - Size, extra classes; the rest goes to <button>.
 * @returns {JSX.Element} The button.
 */
export function IconButton({ size = 'sm', className = '', ...props }) {
  const cls = ['icon-btn', size === 'md' && 'icon-btn-md', className].filter(Boolean).join(' ');
  return <button type="button" className={cls} {...props} />;
}

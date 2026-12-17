/**
 * A row of buttons side by side.
 *
 * Deliberately NOT segmented (joined, shared border, outer corners only): that says
 * the buttons are EQUAL choices in one group, like tabs or a multi-state switch.
 * These usually are not (one primary, one secondary), and joining them would make
 * the primary look like half of a switch.
 *
 * `align="end"` pushes them right, the common place for actions.
 * Buttons wrap to a new line when they run out of room.
 */
export function ButtonGroup({ align, className = '', children }) {
  const cls = ['btn-group', align === 'end' && 'btn-group-end', className].filter(Boolean).join(' ');
  return <div className={cls}>{children}</div>;
}

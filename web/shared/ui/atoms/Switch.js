/**
 * On/off switch with a label.
 * @param {{checked: boolean, onChange: Function, title?: string, children?: any}} props - `title` is a longer explanation.
 * @returns {JSX.Element} The switch.
 */
export function Switch({ checked, onChange, title, children }) {
  return (
    <label className="switch" title={title}>
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span className="knob" />
      {children}
    </label>
  );
}

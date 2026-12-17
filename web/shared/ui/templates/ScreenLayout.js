/**
 * Working screen frame: header + toolbar + body + footer.
 * On desktop the page stays still and only the body scrolls (styles/layouts.css).
 *
 * Layout only: it does not know whether the content is a question or anything else.
 */
export function ScreenLayout({ header, toolbar, footer, rootRef, className = '', children }) {
  return (
    <div className={`screen-layout ${className}`} ref={rootRef}>
      {header}
      {toolbar}
      <div className="screen-body">{children}</div>
      {footer && <div className="screen-footer">{footer}</div>}
    </div>
  );
}

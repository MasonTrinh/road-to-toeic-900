const join = (...names) => names.filter(Boolean).join(' ');

/**
 * Two columns: reference on the left (`aside`), the task on the right. Inside ScreenLayout each
 * column scrolls on its own; narrow screens stack them. Without `aside` there is one column.
 *
 * When `contentKey` changes (next question) the right column goes back to the top.
 * @param {{aside?: any, ratio?: string, contentKey?: string, className?: string, asideClassName?: string,
 *   mainClassName?: string, rootRef?: object, children: any}} props - The two columns; `rootRef` reaches the outer element.
 * @returns {JSX.Element} The pane.
 */
export function SplitPane({
  aside,
  ratio = 'narrow',
  contentKey,
  className,
  asideClassName,
  mainClassName,
  rootRef,
  children,
}) {
  return (
    <div ref={rootRef} className={join('split-pane', className)} data-ratio={aside ? ratio : 'single'}>
      {aside && <aside className={join('split-aside', asideClassName)}>{aside}</aside>}
      <div className={join('split-main', mainClassName)} key={contentKey}>
        {children}
      </div>
    </div>
  );
}

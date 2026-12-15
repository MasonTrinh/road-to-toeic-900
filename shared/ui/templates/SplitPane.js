const join = (...names) => names.filter(Boolean).join(' ');

/**
 * Hai cột: tài liệu bên trái (`aside`), việc cần làm bên phải. Trong ScreenLayout mỗi cột lăn
 * riêng; màn hẹp thì xếp dọc. Không có `aside` thì còn một cột.
 *
 * `contentKey` đổi (sang câu khác) thì cột phải quay về đầu.
 */
export function SplitPane({ aside, ratio = 'narrow', contentKey, className, asideClassName, mainClassName, children }) {
  return (
    <div className={join('split-pane', className)} data-ratio={aside ? ratio : 'single'}>
      {aside && <aside className={join('split-aside', asideClassName)}>{aside}</aside>}
      <div className={join('split-main', mainClassName)} key={contentKey}>{children}</div>
    </div>
  );
}

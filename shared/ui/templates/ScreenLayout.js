/**
 * Khung màn làm việc: đầu trang + thanh công cụ + thân + thanh dưới.
 * Trên máy tính cả trang đứng yên, chỉ thân lăn (styles/layouts.css).
 *
 * Thuần bố cục: không biết nội dung là câu hỏi hay gì khác.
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

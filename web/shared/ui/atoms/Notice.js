'use client';

export function Notice({ className = '', children, ...props }) {
  return <div className={`notice ${className}`} {...props}>{children}</div>;
}

/**
 * Grey placeholder shown while data loads.
 *
 * Pass the size from the caller: a skeleton only works when it is as tall as what
 * replaces it, otherwise the whole page jumps when content arrives.
 */
export function Skeleton({ width = '100%', height = 16, radius, className = '', style }) {
  return (
    <span
      className={`skeleton ${className}`}
      aria-hidden="true"
      style={{ width, height, borderRadius: radius, ...style }}
    />
  );
}

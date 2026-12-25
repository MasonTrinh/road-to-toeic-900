/**
 * A bucket of paint in the mascot's drawing style.
 * @param {{color: string}} props - The paint.
 * @returns {JSX.Element} The picture; the name beside it says the colour.
 */
export function PaintBucket({ color }) {
  return (
    <svg className="paint-bucket" viewBox="0 0 72 66" fill="none" aria-hidden="true">
      <g strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
        <path d="M8 16l6 44q22 6 44 0l6-44Z" className="paint-bucket-side" />
        <ellipse cx="36" cy="15" rx="29" ry="10" fill={color} />
        <path d="M13 21v12a4.5 4.5 0 0 0 9 0v-4a4 4 0 0 1 8 0v13a4.5 4.5 0 0 0 9 0V25Q24 26 13 21Z" fill={color} />
      </g>
      <path d="M50 34l-2 18" strokeOpacity=".12" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

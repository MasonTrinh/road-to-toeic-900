/**
 * The flag at the end of the road, as in shared/ui/molecules/RoadArt.
 * @returns {JSX.Element} Decorative drawing.
 */
export function SummitFlag() {
  return (
    <svg className="lp-flag" viewBox="0 0 100 96" fill="none" aria-hidden="true">
      <path d="M50 0C50 30 50 50 50 70" stroke="currentColor" strokeWidth="34" strokeLinecap="round" opacity=".14" />
      <path d="M36 88V24" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <path d="M36 24h58l-12 17 12 17H36Z" fill="var(--brand)" />
      <text x="60" y="48" textAnchor="middle" fontSize="19" fontWeight="700" fill="var(--text-on-brand)">
        {'900'}
      </text>
    </svg>
  );
}

import { SharedScreen } from '@/features/share/SharedScreen';

/** Links are made one by one by learners: search engines have nothing to find here. */
export const metadata = { robots: { index: false } };

/**
 * The page of a share link, '/shared?…'.
 * @param {{searchParams: Promise<object>}} props - what the link carries, see features/share/rules/shareLink.js
 * @returns {Promise<JSX.Element>} The screen.
 */
export default async function Page({ searchParams }) {
  return <SharedScreen query={new URLSearchParams(await searchParams).toString()} />;
}

import { fetchRoomForPreview } from '@/adapters/resources/roomPreview';
import { SharedScreen } from '@/features/share/SharedScreen';
import { linkPreviewOf } from '@/features/share/rules/linkPreview';
import { roomPathOf } from '@/features/share/rules/shareLink';

/** Chat apps need whole addresses. */
const SITE_URL = 'https://road-to-toeic-900.meanhoang.io.vn';
const PICTURE_SIZE = { width: 1200, height: 630 };

/**
 * The page of a shared link, '/shared/<roomId>'.
 * @param {{params: Promise<{roomId: string}>}} props - the room of the address
 * @returns {Promise<JSX.Element>} The screen.
 */
export default async function Page({ params }) {
  const { roomId } = await params;
  // The key starts over when another room is opened in the same tab.
  return <SharedScreen key={roomId} roomId={roomId} />;
}

/**
 * The preview of the link in Messenger, Zalo and Facebook.
 * @param {{params: Promise<{roomId: string}>}} props - the room of the address
 * @returns {Promise<object>} Next metadata; the general preview when the room cannot be read
 */
export async function generateMetadata({ params }) {
  const { roomId } = await params;
  const { title, description, picture } = linkPreviewOf(await fetchRoomForPreview(roomId));
  const image = { url: `/brand/share-links/${picture}.jpg`, type: 'image/jpeg', alt: title, ...PICTURE_SIZE };
  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    // Links are made one by one by learners: search engines have nothing to find here.
    robots: { index: false },
    openGraph: {
      title,
      description,
      type: 'website',
      url: roomPathOf(roomId),
      siteName: 'Road to TOEIC 900',
      locale: 'vi_VN',
      images: [image],
    },
    twitter: { card: 'summary_large_image' },
  };
}

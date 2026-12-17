import { NextResponse } from 'next/server';
import { getExtensionKey } from '@/services/extensionKeyService';
import { signedInUser } from '@/services/wordLookupService';

export const runtime = 'nodejs';

// The signed-in learner's personal key for the browser extension (Settings shows it).
// Body: { reset? }. `reset: true` replaces the key, so the old one stops working. Answers { key }.
export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  try {
    const token = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
    const user = await signedInUser(token);
    if (!user) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });
    return NextResponse.json({ key: await getExtensionKey(user.uid, { reset: body.reset === true }) });
  } catch (e) {
    console.error('[words] extension key lỗi:', e.message);
    return NextResponse.json({ error: 'Could not get the key.' }, { status: e.status || 502 });
  }
}

import { NextResponse } from 'next/server';
import { MAX_SENTENCE, lookupText } from '@/features/words/words';
import { lookupWord, signedInEmail } from '@/services/wordLookupService';

export const runtime = 'nodejs';

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const text = lookupText(body.text);
  try {
    const token = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
    if (!(await signedInEmail(token))) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });
    if (!text) return NextResponse.json({ error: 'Nothing to look up.' }, { status: 400 });

    return NextResponse.json(await lookupWord(text, String(body.sentence || text).slice(0, MAX_SENTENCE)));
  } catch (e) {
    console.error('[words] tra từ lỗi:', text, e.message);
    return NextResponse.json({ error: 'Lookup failed.' }, { status: e.status || 502 });
  }
}

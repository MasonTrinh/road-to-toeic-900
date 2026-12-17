import { NextResponse } from 'next/server';
import { MAX_SENTENCE, lookupText } from '@road-to-toeic/shared/words.js';
import { lookupWord } from '@/services/wordLookupService';
import { allowLookup, identifyCaller } from '@/services/wordCallerService';

export const runtime = 'nodejs';

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const text = lookupText(body.text);
  try {
    // The app sends a sign-in token. The extension may send a key, or nothing: looking up is open, saving is not.
    const caller = await identifyCaller(request);
    if (!caller) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });
    if (!allowLookup(request, caller)) return NextResponse.json({ error: 'Too many lookups. Try again in a minute.' }, { status: 429 });
    if (!text) return NextResponse.json({ error: 'Nothing to look up.' }, { status: 400 });

    return NextResponse.json(await lookupWord(text, String(body.sentence || text).slice(0, MAX_SENTENCE)));
  } catch (e) {
    console.error('[words] tra từ lỗi:', text, e.message);
    return NextResponse.json({ error: 'Lookup failed.' }, { status: e.status || 502 });
  }
}

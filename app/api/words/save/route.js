import { NextResponse } from 'next/server';
import { MAX_SENTENCE, cleanEntry, lookupText, wordId } from '@/features/words/words';
import { lookupWord, signedInUser } from '@/services/wordLookupService';
import { hasSavedWord, writeSavedWord } from '@/services/savedWordService';

export const runtime = 'nodejs';

// Look up AND save one word for the signed-in caller (the browser extension uses this).
// Body: { text, sentence?, entry?, checkOnly? }. `entry` = a word already looked up, so Lưu costs no second Gemini call.
// Answers { saved: true, word }, { saved: false, already: true, id }, or with checkOnly just { already, id }.
export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const text = lookupText(body.text);
  try {
    const token = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
    const user = await signedInUser(token);
    if (!user) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });
    if (!text) return NextResponse.json({ error: 'Nothing to look up.' }, { status: 400 });

    // Same word saved already: answer before calling Gemini, so a repeat costs no quota.
    const sentence = String(body.sentence || text).slice(0, MAX_SENTENCE);
    const id = wordId(text);
    // With `entry` the caller just ran checkOnly for this same word, so Lưu skips this read (one Firestore round trip less).
    const givenEntry = cleanEntry(body.entry);
    if (body.checkOnly || !givenEntry) {
      const already = await hasSavedWord(token, user.uid, id);
      if (body.checkOnly) return NextResponse.json({ already, id });
      if (already) return NextResponse.json({ saved: false, already: true, id });
    }

    const entry = givenEntry || (await lookupWord(text, sentence));
    const finalId = wordId(entry.word);
    // Gemini gives the base form ("reluctantly" → "reluctant"): do not overwrite a word saved under it.
    if (finalId !== id && (await hasSavedWord(token, user.uid, finalId))) return NextResponse.json({ saved: false, already: true, id: finalId });
    const word = await writeSavedWord(token, user.uid, finalId, entry, sentence);
    return NextResponse.json({ saved: true, id: finalId, word });
  } catch (e) {
    console.error('[words] lưu từ lỗi:', text, e.message);
    return NextResponse.json({ error: 'Save failed.' }, { status: e.status || 502 });
  }
}

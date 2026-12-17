import { NextResponse } from 'next/server';
import { identifyCaller } from '@/services/wordCallerService';
import { removeSavedWord } from '@/services/savedWordService';

export const runtime = 'nodejs';

// "Undo" of /api/words/save. Body: { id } with id like `my-reluctant`. Marks the word deleted (a tombstone).
export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const id = String(body.id || '');
  try {
    const caller = await identifyCaller(request);
    if (!caller?.uid) return NextResponse.json({ error: caller?.invalidKey ? 'Invalid key.' : 'Not signed in.' }, { status: 401 });
    if (!/^my-[a-z0-9-]{1,80}$/.test(id)) return NextResponse.json({ error: 'Bad word id.' }, { status: 400 });

    await removeSavedWord(caller.idToken, caller.uid, id);
    return NextResponse.json({ removed: true, id });
  } catch (e) {
    console.error('[words] bỏ lưu lỗi:', id, e.message);
    return NextResponse.json({ error: 'Remove failed.' }, { status: e.status || 502 });
  }
}

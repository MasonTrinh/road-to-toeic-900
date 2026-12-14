'use client';

// Sổ từ vựng XUYÊN BUỔI: từ có sao, từ cần ôn, từ tự lưu, hoặc mọi từ của một Phase.
//
// Không tải nội dung từng buổi. Tiến độ đã nằm sẵn trong kho chung (features/progress), nên chỉ cần:
//   - meta/vocabulary-phase: bảng "từ nào thuộc Phase nào" (một doc nhỏ) → biết phải tải Phase nào;
//   - meta/vocabulary-{phase}: chỉ mục từ cả Phase, một lần đọc mỗi Phase có từ cần.

import { useEffect, useMemo, useRef, useState } from 'react';
import { fetchDayIndex } from '@/features/lesson/api';
import { phaseOf } from '@/features/lesson/phases';
import { useProgress } from '@/features/progress/ProgressProvider';
import { getVocabularyIndex, getVocabularyPhases } from '@/services/vocabularyIndexService';

export const STARRED = 'starred';
export const REVIEW = 'review';
export const MINE = 'mine';

const byDayThenNo = (a, b) => (a.day === b.day ? a.no - b.no : String(a.day).localeCompare(String(b.day), undefined, { numeric: true }));

/** Từ tự lưu, mới lưu đứng trước, theo đúng hình dạng một từ trong bài. */
function ownWords(progress) {
  return Object.entries(progress.word || {})
    .filter(([, entry]) => entry)
    .sort(([, a], [, b]) => b.createdAt.localeCompare(a.createdAt))
    .map(([id, entry], i) => ({ ...entry, id, no: i + 1, day: 'mine', image: null, own: true }));
}

export function useVocabularyBook(source) {
  const { progress, ready, synced, cloud, setStar, setVocab, saveWord } = useProgress();
  const [state, setState] = useState({ ready: false, error: null, words: [], phases: [] });

  // Đã đăng nhập thì chờ kéo xong tiến độ từ cloud (máy mới chưa có gì); khách thì dùng luôn bản ở máy.
  const waiting = !ready || (cloud && !synced);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  // Danh sách chốt lúc chọn nguồn, KHÔNG đổi theo từng cú bấm sao — bỏ sao một từ không làm nó biến mất khỏi màn hình.
  useEffect(() => {
    if (waiting) return undefined;
    let alive = true;
    setState((s) => ({ ...s, ready: false, error: null }));

    (async () => {
      try {
        const days = await fetchDayIndex();
        const phases = [...new Set(days.map(phaseOf))].sort((a, b) => a - b);
        const p = progressRef.current;

        const own = ownWords(p);

        let wanted;
        let keep;
        let extra = [];
        if (source === MINE) {
          wanted = [];
          keep = () => true;
        } else if (source === STARRED || source === REVIEW) {
          const ids = Object.keys(source === STARRED ? p.star : p.vocab).filter((id) => (source === STARRED ? p.star[id] === true : p.vocab[id] === 'unknown'));
          const phaseOfWord = ids.length ? await getVocabularyPhases() : {};
          wanted = [...new Set(ids.map((id) => phaseOfWord[id]).filter(Boolean))];
          const set = new Set(ids);
          keep = (w) => set.has(w.id);
          extra = own.filter((w) => set.has(w.id));
        } else {
          wanted = [source];
          keep = () => true;
        }

        const lists = await Promise.all(wanted.map((phase) => getVocabularyIndex(phase)));
        if (!alive) return;
        setState({ ready: true, error: null, words: [...extra, ...lists.flat().filter(keep).sort(byDayThenNo)], phases });
      } catch (e) {
        if (alive) setState((s) => ({ ...s, ready: true, error: e.message || 'error' }));
      }
    })();

    return () => { alive = false; };
  }, [source, waiting]);

  // Danh sách từ tự lưu đọc thẳng từ tiến độ: xoá, hoàn tác hay lưu thêm là thấy ngay.
  const words = useMemo(
    () => (source === MINE ? ownWords(progress) : state.words.filter((w) => !w.own || progress.word[w.id])),
    [source, state.words, progress],
  );

  return useMemo(() => ({ ...state, words, ready: state.ready && !waiting, progress, setStar, setVocab, saveWord }), [state, words, waiting, progress, setStar, setVocab, saveWord]);
}

'use client';

// Loads the exam room's papers through the API.

import { useResource } from '@/api/hooks/useResource';
import { fetchExamForms } from './examContent';

/** `{ forms, loading, error, reload }`: `forms` is empty while loading and when the read failed (see `error`). */
export function useExamContent() {
  const { data, error, loading, reload } = useResource(fetchExamForms);
  return { forms: data || [], loading, error, reload };
}

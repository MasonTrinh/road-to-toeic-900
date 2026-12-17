'use client';

// Loads the exam room's papers from Firestore.

import { useEffect, useState } from 'react';
import { fetchExamForms } from './examContent';

export function useExamContent() {
  const [forms, setForms] = useState([]);
  const [source, setSource] = useState('loading');

  useEffect(() => {
    let alive = true;
    fetchExamForms()
      .then((f) => {
        if (!alive) return;
        setForms(f);
        setSource('firestore');
      })
      .catch(() => {
        // On a failed read the list stays empty.
      });
    return () => {
      alive = false;
    };
  }, []);

  return { forms, source };
}

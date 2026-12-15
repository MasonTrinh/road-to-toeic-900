// Exercises in the app that are NOT a Part of the TOEIC test. Each kind has its own
// type, named for what it is, so none has to be squeezed into "Part n".
//
// Versus parts.js: a multiple-choice Part 3 set is still Part 3 (even when it comes
// from a class lesson). "Listen and transcribe" is a practice SKILL the real test never
// asks, so it is its own type that only records which Part it trains (`relatedPart`).
//
// No React, no imports: runs directly in node.

export const PRACTICE_TYPES = Object.freeze({
  // Listen and write it down word for word. Uses Part 1–4 style audio but has no options
  // to pick: graded on the text, not on an A–D key.
  'listening-dictation': {
    key: 'listening-dictation',
    family: 'skill-drill',
    label: 'Listening dictation',
    labelVi: 'Nghe chép lại',
    skill: 'listening',
    scoring: 'text-diff',
    hasChoices: false,
    relatesToPart: true, // `relatedPart` records which Part it trains
  },

  // Hear a word or phrase and type it: vocabulary spelling practice, tied to no Part.
  'vocabulary-dictation': {
    key: 'vocabulary-dictation',
    family: 'skill-drill',
    label: 'Vocabulary dictation',
    labelVi: 'Chép chính tả từ vựng',
    skill: 'vocabulary',
    scoring: 'text-diff',
    hasChoices: false,
    relatesToPart: false,
  },

  // Listening set with no recorded Part. Do NOT guess one: it stays in this type until
  // someone assigns the right Part.
  'legacy-listening': {
    key: 'legacy-listening',
    family: 'unclassified',
    label: 'Class listening (Part not recorded)',
    labelVi: 'Nghe trên lớp (chưa ghi Part)',
    skill: 'listening',
    scoring: 'mixed', // depends on the set: multiple choice or dictation
    hasChoices: null,
    relatesToPart: false,
  },

  // Grammar multiple choice by topic (tenses, passive, conditionals…). Looks like Part 5
  // but is grouped by class topic, not by test structure.
  'grammar-drill': {
    key: 'grammar-drill',
    family: 'skill-drill',
    label: 'Grammar drill',
    labelVi: 'Luyện ngữ pháp theo chủ điểm',
    skill: 'grammar',
    scoring: 'choice',
    hasChoices: true,
    relatesToPart: false,
  },

  // Rewrite a sentence (active ↔ passive). TOEIC has no such written task.
  'sentence-rewrite': {
    key: 'sentence-rewrite',
    family: 'skill-drill',
    label: 'Sentence rewrite',
    labelVi: 'Viết lại câu',
    skill: 'grammar',
    scoring: 'self-check',
    hasChoices: false,
    relatesToPart: false,
  },
});

export const PRACTICE_TYPE_KEYS = Object.freeze(Object.keys(PRACTICE_TYPES));

export const getPracticeType = (key) => PRACTICE_TYPES[key] ?? null;

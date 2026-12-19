import { DAY_SLUG_PATTERN, LOCALES, PALETTES } from '../rules/customer.rules.js';

export const updateMeSchema = {
  body: {
    type: 'object',
    additionalProperties: false,
    minProperties: 1,
    properties: {
      lastPhase: { type: 'integer', minimum: 1, maximum: 99 },
      locale: { type: 'string', enum: LOCALES },
      palette: { type: 'string', enum: PALETTES },
      // Percent done per lesson, so the home page needs no lesson content. Only the days sent are changed.
      dayPercent: {
        type: 'object',
        additionalProperties: false,
        minProperties: 1,
        maxProperties: 99,
        patternProperties: { [DAY_SLUG_PATTERN]: { type: 'integer', minimum: 0, maximum: 100 } },
      },
    },
  },
};

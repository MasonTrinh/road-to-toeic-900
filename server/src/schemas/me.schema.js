import { LOCALES, PALETTES } from '../rules/customer.rules.js';

export const updateMeSchema = {
  body: {
    type: 'object',
    additionalProperties: false,
    minProperties: 1,
    properties: {
      lastPhase: { type: 'integer', minimum: 1, maximum: 99 },
      locale: { type: 'string', enum: LOCALES },
      palette: { type: 'string', enum: PALETTES },
    },
  },
};

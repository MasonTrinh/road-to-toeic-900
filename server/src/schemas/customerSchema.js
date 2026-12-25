// Request shape of the preferences change. Fastify rejects anything else with 400 before the controller runs.

import {
  DAY_PERCENT_DAYS_MAX,
  DAY_SLUG_PATTERN,
  DESIGNS,
  PALETTES,
  PERCENT_MAX,
  PERCENT_MIN,
  PHASE_MAX,
  PHASE_MIN,
} from '../rules/customerRules.js';

export const updateCustomerPreferencesSchema = {
  body: {
    type: 'object',
    additionalProperties: false,
    minProperties: 1,
    properties: {
      lastPhase: { type: 'integer', minimum: PHASE_MIN, maximum: PHASE_MAX },
      palette: { type: 'string', enum: PALETTES },
      design: { type: 'string', enum: DESIGNS },
      // Percent done per lesson, so the home page needs no lesson content. Only the days sent are changed.
      dayPercent: {
        type: 'object',
        additionalProperties: false,
        minProperties: 1,
        maxProperties: DAY_PERCENT_DAYS_MAX,
        patternProperties: { [DAY_SLUG_PATTERN]: { type: 'integer', minimum: PERCENT_MIN, maximum: PERCENT_MAX } },
      },
    },
  },
};

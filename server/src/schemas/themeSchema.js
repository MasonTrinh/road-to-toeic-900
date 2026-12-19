// Request shape of the theme change. Fastify rejects anything else with 400 before the controller runs.

import { EVENT_IDS } from '../rules/themeRules.js';

export const changeSiteThemeSchema = {
  body: {
    type: 'object',
    required: ['event'],
    additionalProperties: false,
    properties: { event: { enum: EVENT_IDS } },
  },
};

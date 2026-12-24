// Request shapes of the room routes. Fastify rejects anything else with 400 before the controller runs. Whether
// content and result fit each other is checked in rules/roomRules.js.

import {
  ID,
  LESSON_PLACE,
  LETTER,
  MAX_QUESTION_IDS,
  MAX_RESULTS,
  RESULTS,
} from '../../../packages/shared/shareRoom.js';
import { ROOM_SECTIONS_MAX, SECTION_LABEL_MAX_LENGTH } from '../rules/roomRules.js';

const ID_MAX_LENGTH = 100;
// The name as typed; it is cleaned and cut afterwards.
const SENT_NAME_MAX_LENGTH = 200;
const PART_MAX = 7;
// A Firestore auto id: letters and digits only, so it can never be read as a path.
const ROOM_ID_PATTERN = '^[A-Za-z0-9]{1,40}$';
const UUID_PATTERN = '^[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$';

const id = { type: 'string', maxLength: ID_MAX_LENGTH, pattern: ID.source };
const place = { type: 'string', nullable: true, maxLength: ID_MAX_LENGTH, pattern: LESSON_PLACE.source };
const part = { type: 'integer', nullable: true, minimum: 1, maximum: PART_MAX };
const count = { type: 'integer', minimum: 1, maximum: MAX_RESULTS };

/**
 * An object with exactly these fields.
 * @param {string[]} required - the fields that must be there
 * @param {object} properties - the schema of each field
 * @returns {object} a JSON schema
 */
function exactObject(required, properties) {
  return { type: 'object', required, additionalProperties: false, properties };
}

const content = {
  anyOf: [
    exactObject(['kind', 'place', 'questionId'], { kind: { const: 'question' }, place, questionId: id, part }),
    exactObject(['kind', 'place', 'questionIds', 'count'], {
      kind: { const: 'set' },
      place,
      questionIds: { type: 'array', maxItems: MAX_QUESTION_IDS, items: id },
      count,
      part,
    }),
    exactObject(['kind', 'form', 'sections'], {
      kind: { const: 'exam' },
      form: id,
      part,
      sections: {
        type: 'array',
        minItems: 1,
        maxItems: ROOM_SECTIONS_MAX,
        items: exactObject(['label', 'count'], {
          label: { type: 'string', minLength: 1, maxLength: SECTION_LABEL_MAX_LENGTH },
          count,
        }),
      },
    }),
  ],
};

const result = {
  anyOf: [
    exactObject(['picked'], { picked: { type: 'string', nullable: true, pattern: LETTER.source } }),
    exactObject(['results'], { results: { type: 'string', maxLength: MAX_RESULTS, pattern: RESULTS.source } }),
    exactObject(['scores'], {
      scores: {
        type: 'array',
        minItems: 1,
        maxItems: ROOM_SECTIONS_MAX,
        items: { type: 'integer', minimum: 0, maximum: MAX_RESULTS },
      },
    }),
  ],
};

const guestKey = { type: 'string', pattern: UUID_PATTERN };
const roomParams = exactObject(['roomId'], { roomId: { type: 'string', pattern: ROOM_ID_PATTERN } });

export const createRoomSchema = {
  body: exactObject(['content', 'result', 'guestKey'], { content, result, guestKey }),
};

export const getRoomSchema = { params: roomParams };

export const joinRoomSchema = {
  params: roomParams,
  body: exactObject(['result', 'guestKey'], {
    result,
    guestKey,
    name: { type: 'string', maxLength: SENT_NAME_MAX_LENGTH },
  }),
};

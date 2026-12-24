// /app/v1/rooms — see openapi.app.yaml. Open to guests; a token that is sent must be valid.

import { handleCreateRoom, handleGetRoom, handleJoinRoom } from '../../controllers/roomController.js';
import { identifyLearnerIfSignedIn } from '../../middleware/identifyLearnerIfSignedIn.js';
import { createRoomSchema, getRoomSchema, joinRoomSchema } from '../../schemas/roomSchema.js';

/**
 * Adds the /app/v1 room routes.
 * @param {import('fastify').FastifyInstance} app - the Fastify instance (or plugin scope) to add the routes to
 * @returns {Promise<void>}
 */
export async function registerAppRoomRoutes(app) {
  const preHandler = identifyLearnerIfSignedIn;
  app.post('/rooms', { schema: createRoomSchema, preHandler }, handleCreateRoom);
  app.get('/rooms/:roomId', { schema: getRoomSchema, preHandler }, handleGetRoom);
  app.post('/rooms/:roomId/players', { schema: joinRoomSchema, preHandler }, handleJoinRoom);
}

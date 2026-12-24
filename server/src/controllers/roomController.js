// /app/v1/rooms: a shared question, set or exam and everyone's result. Open to guests.

import { createRoom } from '../services/room/createRoom.js';
import { getRoom } from '../services/room/getRoom.js';
import { joinRoom } from '../services/room/joinRoom.js';

/**
 * POST /app/v1/rooms: makes a room; the caller is its owner.
 * @param {import('fastify').FastifyRequest} request - `body` = `{ content, result, guestKey }`
 * @param {import('fastify').FastifyReply} reply - status 201
 * @returns {Promise<{ room: object, playerId: string }>}
 */
export async function handleCreateRoom(request, reply) {
  const dependencies = request.server.dependencies;
  const { content, result, guestKey } = request.body;
  const sender = callerOf(request);

  const created = await createRoom(dependencies, { content, result, guestKey }, sender);
  reply.code(201);
  return created;
}

/**
 * GET /app/v1/rooms/:roomId: the room and its board, never cached.
 * @param {import('fastify').FastifyRequest} request - `params.roomId`
 * @param {import('fastify').FastifyReply} reply - told not to cache, or new players would not show
 * @returns {Promise<{ room: object }>}
 */
export async function handleGetRoom(request, reply) {
  const dependencies = request.server.dependencies;
  const { roomId } = request.params;

  const room = await getRoom(dependencies, roomId);
  reply.header('Cache-Control', 'no-store');
  return { room };
}

/**
 * POST /app/v1/rooms/:roomId/players: puts the caller's result on the board.
 * @param {import('fastify').FastifyRequest} request - `params.roomId`, `body` = `{ result, guestKey, name? }`
 * @returns {Promise<{ room: object, playerId: string }>}
 */
export async function handleJoinRoom(request) {
  const dependencies = request.server.dependencies;
  const { roomId } = request.params;
  const { result, guestKey, name } = request.body;
  const joiner = callerOf(request);

  return joinRoom(dependencies, { roomId, result, guestKey, name }, joiner);
}

/**
 * Who is calling: the signed-in learner, or a guest.
 * @param {import('fastify').FastifyRequest} request - `caller` is set only for a signed-in learner; `ip`
 * @returns {{ learnerId: string | null, name: string, ip: string }} a guest has learnerId null and name ''
 */
function callerOf({ caller, ip }) {
  return { learnerId: caller?.learnerId ?? null, name: caller?.name ?? '', ip };
}

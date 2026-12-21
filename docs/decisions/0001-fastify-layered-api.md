# 0001 One API server with Fastify, layered folders, plain JavaScript

**Status:** Accepted, December 2026.

**Context.** The web read Firestore directly and the extension called Next routes, so rules were
duplicated and every new client would need its own data code. The owner wanted one API that fits a
small app with few users, fast responses, and code that is easy to read.

**Options.** Next API routes only; Express; Fastify; NestJS; GraphQL; feature/domain modules (DDD).

**Decision.** A separate Fastify server in plain JavaScript. Folders by type
(`routes/ controllers/ services/ repositories/ rules/ schemas/ middleware/ integrations/ utils/`),
small middleware hooks, JSON Schema validation that rejects unknown fields. Two route groups:
`/public/v1` (extension, personal key, stable contract) and `/app/v1` (web, Firebase token).
No GraphQL, no DDD.

**Consequences.** Layer rules and contracts are enforced by `npm run test:server`.
Every new endpoint needs a schema, a contract entry and a service file. See the [API guide](../../server/README.md).

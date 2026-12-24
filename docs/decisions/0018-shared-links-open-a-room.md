# 0018 A shared link opens a room on the server

**Status:** Accepted, 2026-12-24. Supersedes [0017](0017-share-links-carry-their-data.md).

**Context.** The owner wants a shared link to work for many friends: each plays whenever they like, under a typed name or a
Google account, and everyone sees one board. A link that carries its data holds one result only. Firestore gives 20,000
free writes and 50,000 free reads a day.

**Options.** (a) Keep the data in the address: two people at most, no board. (b) One document per share, with all players in it.

**Decision.** (b), `rooms/{id}`, written through the API with optional sign-in. The room is made when Share is pressed; there
is no "create room" step, deadline or live start. A room takes 50 players and writes are limited per day and per caller
([services and limits](../services-and-limits.md)).

**Consequences.** Guests can write, so the limits matter. One read shows a whole board. A room is not deleted by the app, and
a made-up result can be sent; nothing is won with it. Links of 0017 were never released, so none have to keep working.

A copied link names its sender (`?from=<playerId>`, a public id), so the link preview shows that player's result.

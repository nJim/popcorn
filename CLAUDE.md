# Popcorn

A shared checklist for the popcorn question at Web Chef Weekly. Someone answers, picks
the next person, and the room needs to see at a glance who has not gone yet.

Read `SPEC.md` for what it does and what is deliberately left out.

## Non-negotiables

These are decisions, not defaults. Do not quietly revise them.

**It has to stay free.** Runs on the Cloudflare Workers free plan. On that plan,
exceeding a limit makes an operation fail rather than generating a bill. Do not add a
paid service or a database.

**Use the WebSocket Hibernation API, always.** `ctx.acceptWebSocket()`, never
`server.accept()`. Without it, one forgotten open tab pins the Durable Object in memory
all week and can burn through the daily free-tier compute allowance. With hibernation,
an idle tab costs nothing.

**No database.** Almost none of the state is durable. Who has answered, who is away,
this week's question, all of it is garbage by next Tuesday. It lives in the Durable
Object and gets thrown away. The only durable data is the roster.

**The roster is a file in the repo.** `data/roster.json`, with headshots in
`public/faces/`. Adding or removing a person is a pull request. That is the admin
interface. Do not build an admin UI, and do not build an auth layer to protect one.

**One room, one object.** The Durable Object is addressed by a fixed name. No
multi-room support, no plan for any.

## Architecture

```
public/index.html   single page, no build step, no framework
src/index.js         Worker. serves static assets, upgrades /ws to the Durable Object
src/room.js          the Durable Object. holds state, fans out to clients
data/roster.json     the only durable data
```

Every state change broadcasts a full snapshot to every connected client. No diffing, no
partial updates. The payload is small enough that this is simpler and avoids a whole
category of desync bug.

## Commands

```
npm install
npx wrangler dev      # local, hot reloads
npx wrangler deploy
npx wrangler tail     # live logs from production
```

## Conventions

Plain JavaScript, no TypeScript, no build step, no framework. One HTML file with inline
CSS and JS. This is a toy for about twenty people and the constraint is the point. If a
dependency feels necessary, say so and explain why before adding it.

Two space indent. Prefer clarity over cleverness.

## Visual identity

Follows the Four Kitchens brand: deep green as the primary surface, kelly green
reserved for the one action that matters (the pop button and the pop animation, nowhere
else), cream cards, and the uppercase letterspaced treatment on labels and buttons. The
actual values live as CSS custom properties at the top of `public/index.html`.

## UI copy

Sentence case, active voice. A control says exactly what happens when you use it, and
keeps the same name through the whole flow. Name things the way the room talks about
them, not the way the code is built.

Unanswered is a kernel, answered is popped, the reset pops a new batch. Keep that
vocabulary consistent.

## Writing for humans

Keep anything I will read or send, commit messages, PR descriptions, comments, plain and
natural. Write like a person explaining something to a colleague.

## Gotchas

The Durable Object constructor runs again every time it wakes from hibernation.
In-memory state is gone at that point. Anything that has to survive goes through
`ctx.storage`.

`ctx.getWebSockets()` is how you find your connections after waking up. A plain `Set` of
sockets will be empty after a hibernation cycle.

The free plan only supports SQLite-backed Durable Objects, so migrations must use
`new_sqlite_classes`.

Test what happens when a client reconnects mid-meeting. Close a tab, reopen it, confirm
it comes back with the right state instead of an empty board.

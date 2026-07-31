# What it does

One screen. The question of the week across the top, everyone's face in a grid below it,
and a count of how many people are still to go.

Tap a face when that person answers. Their kernel pops, their card recedes, and everyone
else's screen updates. The visual weight is deliberately inverted from a normal
checklist: people who have not gone yet are the bright ones, because the whole job of
the screen is to show who is left.

Tap the popped kernel on a card to put that person back to unanswered. That is the undo,
and it is per person rather than a global undo stack.

The small x in the corner of a card marks someone as sitting this one out. Away people
drop out of the count. This is a correction to the automatic presence signal, not the
way attendance normally gets recorded.

The question is edited in place by whoever is running the meeting. It is not config and
it does not require a deploy.

Pop a new batch clears all the answered flags and puts the cursor in the question field.
Bring everyone back clears the away flags. They are separate on purpose, because the
away flags should survive a reset within the same meeting. Bring everyone back only
shows up when someone is actually away.

## Deliberately not in scope

**The pass chain.** An earlier draft rendered the click history as a visible thread
showing who passed to whom. Cut. The goal is a simple checklist, and adoption comes
first.

**Sequence numbers and a "currently passing" highlight.** Cut for the same reason. They
are process, and process is what kills a ten minute ritual.

**Accounts, roles, permissions.** Anyone with the link can do anything. That is fine.

**Multiple rooms, meeting history, analytics.** No.

**Google Meet integration.** Evaluated and rejected. Getting the participant roster out
of Meet needs a Cloud project, OAuth, and a backend holding an event subscription. Far
more machinery than a weekly icebreaker justifies.

# Protocol

One WebSocket at `/ws`. Every message is JSON.

Client sends:

```
{ "type": "toggleAnswered","id": "dana" }
{ "type": "toggleAway",   "id": "dana" }
{ "type": "setQuestion",  "text": "..." }
{ "type": "newBatch" }
{ "type": "everyoneBack" }
```

Server sends one message type, a full snapshot, on connect and after every change:

```
{
  "type": "state",
  "roster":   [ { "id", "name", "initials", "photo" } ],
  "question": "...",
  "answered": ["dana", "marcus"],
  "away":     ["bea"]
}
```

There is no diffing and no partial update. The payload is small enough that a full push
is simpler and eliminates a whole category of desync bug.

# Shipped

The frontend is wired to the socket: real roster from the server, real messages out,
rerendered from real snapshots.

Real headshots, one per person, cropped square and dropped in `public/faces/`.

Live at https://****popcorn****.jim-vomero.workers.dev, deployed with `npx wrangler deploy`.

# Backlog

Roughly in order.

1. Handle reconnects properly. Reconnect with backoff when the socket drops, and show a
   quiet indicator when disconnected so a stale board is never mistaken for a live one.

2. First-run identity prompt. Ask once who you are, store it, and give your own card a
   subtle marker.

3. Put Cloudflare Access with Google SSO in front of it. Staff names and faces on an open
   URL is more exposure than a hard-to-guess URL really covers. Free at our size.

4. A question history file, one line of JSON appended per meeting, so we stop repeating
   ourselves and can eventually say we have done a hundred of these.

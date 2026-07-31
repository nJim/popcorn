# Popcorn

A shared checklist for the popcorn question at Web Chef Weekly. Everyone opens the same
page, you tap a face when that person answers, and the whole room sees who is left.

It is live at https://****popcorn****.jim-vomero.workers.dev.

Runs on the Cloudflare Workers free plan. One Durable Object holds the state for the
meeting and fans it out over WebSockets, so every open tab stays in sync in real time.

## Running it

    npm install
    npm run dev

Then open the URL it prints. Open it in a second tab to watch the state sync.

## Deploying

    npm run deploy

The first deploy will create the Worker and the Durable Object namespace. You will need
a Cloudflare account with a workers.dev subdomain registered on it, but not a paid plan.

## Adding someone to the roster

Edit `data/roster.json`, drop a square headshot in `public/faces/` (see the README in
that folder for sizing), open a pull request. That is the whole admin interface and it
is deliberate.

## Where to look

`CLAUDE.md` has the architecture and the constraints that are not obvious from the code,
plus the visual identity the app follows.

`SPEC.md` has what it does, what was left out on purpose, the WebSocket protocol, and
the backlog.

Both were written as a spec for an AI coding agent to work from (this app was built with
Claude Code), so together they are also a reasonably compact example of that, if it is
useful to point coworkers at alongside the app itself.

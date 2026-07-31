import { DurableObject } from "cloudflare:workers";
import roster from "../data/roster.json";

const BLANK = { question: "", answered: [], away: [] };

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // The constructor runs again every time we wake from hibernation, so in-memory
    // state has to be rehydrated from storage here before anything else touches it.
    ctx.blockConcurrencyWhile(async () => {
      this.state = (await ctx.storage.get("state")) ?? { ...BLANK };
    });
  }

  async fetch(request) {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("expected a websocket upgrade", { status: 426 });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    // acceptWebSocket rather than server.accept(). This is what lets the object be
    // evicted from memory while clients stay connected. See CLAUDE.md.
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ id: null });

    server.send(JSON.stringify(this.snapshot()));
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, raw) {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    switch (msg.type) {
      case "hello":
        // The attachment survives hibernation, so presence does too. No client sends
        // this yet, there is no identity prompt in the frontend (see SPEC.md
        // backlog), so `present` below is always empty for now. Left in place so
        // presence starts working the moment that backlog item ships, with no
        // protocol change needed.
        ws.serializeAttachment({ id: msg.id });
        break;

      case "toggleAnswered":
        this.state.answered = flip(this.state.answered, msg.id);
        break;

      case "toggleAway":
        this.state.away = flip(this.state.away, msg.id);
        if (this.state.away.includes(msg.id)) {
          this.state.answered = this.state.answered.filter((x) => x !== msg.id);
        }
        break;

      case "setQuestion":
        this.state.question = String(msg.text ?? "").slice(0, 400);
        break;

      case "newBatch":
        this.state.answered = [];
        this.state.question = "";
        break;

      case "everyoneBack":
        this.state.away = [];
        break;

      default:
        return;
    }

    await this.ctx.storage.put("state", this.state);
    this.broadcast();
  }

  async webSocketClose() {
    // Someone leaving changes the presence list, so everyone else needs to know.
    this.broadcast();
  }

  async webSocketError() {
    this.broadcast();
  }

  snapshot() {
    const present = [];
    for (const ws of this.ctx.getWebSockets()) {
      const who = ws.deserializeAttachment();
      if (who?.id && !present.includes(who.id)) present.push(who.id);
    }
    return { type: "state", roster, present, ...this.state };
  }

  broadcast() {
    const payload = JSON.stringify(this.snapshot());
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.send(payload);
      } catch {
        // A socket that has already gone away is not worth handling.
      }
    }
  }
}

function flip(list, id) {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

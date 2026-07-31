export { Room } from "./room.js";

// One meeting, one room, one object. The name is fixed on purpose.
const ROOM = "web-chef-weekly";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/ws") {
      const id = env.ROOM.idFromName(ROOM);
      return env.ROOM.get(id).fetch(request);
    }

    // Everything else is a static asset out of public/.
    return env.ASSETS.fetch(request);
  }
};

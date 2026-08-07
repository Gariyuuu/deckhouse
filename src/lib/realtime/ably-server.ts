import "server-only";
import Ably from "ably";
import { roomChannelName } from "@/lib/realtime/channel-name";

export { roomChannelName };

let restClient: Ably.Rest | null = null;

function getRest(): Ably.Rest {
  if (!restClient) {
    if (!process.env.ABLY_API_KEY) {
      throw new Error("ABLY_API_KEY is not set — realtime updates are disabled");
    }
    restClient = new Ably.Rest(process.env.ABLY_API_KEY);
  }
  return restClient;
}

/**
 * Publishes a lightweight "something changed" ping — never game content.
 * Clients react by re-fetching their own redacted state over the authenticated
 * REST API, so hidden information never travels over the broadcast channel.
 */
export async function publishRoomUpdate(roomCode: string, kind: string) {
  if (!process.env.ABLY_API_KEY) return; // realtime is optional in local dev without a key
  const channel = getRest().channels.get(roomChannelName(roomCode));
  await channel.publish("update", { kind, ts: Date.now() });
}

export function createTokenRequestForRoom(roomCode: string, clientId: string) {
  return getRest().auth.createTokenRequest({
    clientId,
    capability: {
      [roomChannelName(roomCode)]: ["subscribe", "presence"],
    },
    ttl: 60 * 60 * 1000,
  });
}

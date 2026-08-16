"use client";

import { useEffect, useRef, useState } from "react";
import * as Ably from "ably";
import { roomChannelName } from "@/lib/realtime/channel-name";

export type RoomChannelStatus = "idle" | "connecting" | "connected" | "error";

/**
 * Subscribes to realtime "something changed" pings for a room. The payload
 * carries no game content — the caller should re-fetch its own redacted
 * state from the API in response. Silently no-ops if Ably isn't configured
 * (single-player practice tables don't need it) — manual polling/refresh
 * still covers that case.
 *
 * Returns the connection status so callers can surface a "connecting" state
 * instead of leaving realtime setup invisible.
 */
export function useRoomChannel(roomCode: string | null, onUpdate: () => void): RoomChannelStatus {
  const onUpdateRef = useRef(onUpdate);
  const [status, setStatus] = useState<RoomChannelStatus>("idle");
  useEffect(() => {
    onUpdateRef.current = onUpdate;
  });

  useEffect(() => {
    if (!roomCode) {
      setStatus("idle");
      return;
    }
    let client: Ably.Realtime | null = null;
    let cancelled = false;
    setStatus("connecting");

    async function connect() {
      try {
        client = new Ably.Realtime({
          authCallback: async (_params, callback) => {
            try {
              const res = await fetch("/api/realtime/token", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ roomCode }),
              });
              if (!res.ok) throw new Error("Failed to fetch realtime token");
              callback(null, await res.json());
            } catch (err) {
              callback((err as Error).message, null);
            }
          },
        });
        if (cancelled || !client) return;
        client.connection.on("connected", () => {
          if (!cancelled) setStatus("connected");
        });
        client.connection.on(["failed", "suspended", "disconnected"], () => {
          if (!cancelled) setStatus("error");
        });
        const channel = client.channels.get(roomChannelName(roomCode!));
        channel.subscribe("update", () => onUpdateRef.current());
      } catch {
        // Realtime is best-effort — the UI still works via manual polling/refresh.
        if (!cancelled) setStatus("error");
      }
    }

    void connect();
    return () => {
      cancelled = true;
      client?.close();
    };
  }, [roomCode]);

  return status;
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ThinkingOrb } from "thinking-orbs";
import { Button } from "@/components/ui/button";
import { PokerTable } from "@/components/games/poker/poker-table";
import { ActionBar } from "@/components/games/poker/action-bar";
import { GameLog } from "@/components/games/poker/game-log";
import { TurnTimer } from "@/components/games/poker/turn-timer";
import { WaitingRoom, type RoomMemberRow } from "@/components/games/poker/waiting-room";
import { useRoomChannel } from "@/lib/realtime/use-room-channel";
import type { RedactedPokerState } from "@/lib/games/poker/redact";
import type { PokerAction } from "@/lib/games/poker/types";

interface RoomInfo {
  id: string;
  code: string;
  name: string;
  hostUserId: string;
  maxPlayers: number;
  status: string;
  theme: string;
}

export function PokerTableClient({ code, viewerId }: { code: string; viewerId: string }) {
  const router = useRouter();
  const [room, setRoom] = useState<RoomInfo | null>(null);
  const [members, setMembers] = useState<RoomMemberRow[]>([]);
  const [state, setState] = useState<RedactedPokerState | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const res = await fetch(`/api/rooms/${code}`);
    if (!res.ok) {
      if (res.status === 404) router.push("/lobby");
      return;
    }
    const data = await res.json();
    setRoom(data.room);
    setMembers(data.members);

    if (data.room.status === "in_progress" || data.room.status === "finished") {
      const stateRes = await fetch(`/api/rooms/${code}/poker/state`);
      if (stateRes.ok) {
        const stateData = await stateRes.json();
        setState(stateData.state);
      }
    }
    setLoading(false);
  }, [code, router]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const channelStatus = useRoomChannel(room?.status === "in_progress" ? code : null, refresh);

  // Fallback polling in case Ably isn't configured (or between waiting-room updates).
  useEffect(() => {
    const interval = setInterval(() => void refresh(), room?.status === "in_progress" ? 4000 : 2500);
    return () => clearInterval(interval);
  }, [refresh, room?.status]);

  async function handleJoin() {
    setBusy(true);
    const res = await fetch(`/api/rooms/${code}/join`, { method: "POST" });
    setBusy(false);
    if (!res.ok) {
      toast.error((await res.json()).error ?? "Couldn't join");
      return;
    }
    void refresh();
  }

  async function handleFillAi() {
    setBusy(true);
    const res = await fetch(`/api/rooms/${code}/fill-ai`, { method: "POST" });
    setBusy(false);
    if (!res.ok) {
      toast.error((await res.json()).error ?? "Couldn't add AI players");
      return;
    }
    void refresh();
  }

  async function handleStart() {
    setBusy(true);
    const res = await fetch(`/api/rooms/${code}/poker/start`, { method: "POST" });
    setBusy(false);
    if (!res.ok) {
      toast.error((await res.json()).error ?? "Couldn't start game");
      return;
    }
    void refresh();
  }

  async function handleAction(action: PokerAction) {
    setBusy(true);
    const res = await fetch(`/api/rooms/${code}/poker/action`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(action),
    });
    setBusy(false);
    if (!res.ok) {
      toast.error((await res.json()).error ?? "Invalid action");
      return;
    }
    const data = await res.json();
    setState(data.state);
  }

  async function handleTimeout() {
    const res = await fetch(`/api/rooms/${code}/poker/timeout`, { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      if (data.state) setState(data.state);
    }
  }

  async function handleNextHand() {
    setBusy(true);
    const res = await fetch(`/api/rooms/${code}/poker/next-hand`, { method: "POST" });
    setBusy(false);
    if (!res.ok) {
      toast.error((await res.json()).error ?? "Couldn't start next hand");
      return;
    }
    const data = await res.json();
    setState(data.state);
  }

  if (loading || !room) {
    return (
      <div className="flex flex-col items-center gap-3 py-24 text-center text-muted-foreground">
        <ThinkingOrb state="working" size={20} aria-label="Loading table" />
        <span>Loading table…</span>
      </div>
    );
  }

  const isMember = members.some((m) => m.userId === viewerId);

  if (room.status !== "in_progress" || !state) {
    return (
      <WaitingRoom
        code={room.code}
        name={room.name}
        maxPlayers={room.maxPlayers}
        members={members}
        isHost={room.hostUserId === viewerId}
        isMember={isMember}
        onJoin={handleJoin}
        onFillAi={handleFillAi}
        onStart={handleStart}
        busy={busy}
      />
    );
  }

  const viewerSeat = state.viewerSeat;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      {channelStatus === "connecting" && (
        <div className="mb-2 flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <ThinkingOrb state="connecting" size={20} aria-label="Connecting live updates" />
          <span>Connecting live updates…</span>
        </div>
      )}
      <PokerTable state={state} themeId={room.theme} />

      {state.currentSeat !== null && (
        <TurnTimer expiresAt={state.turnExpiresAt} totalSeconds={state.turnTimerSeconds} onExpire={handleTimeout} />
      )}

      {state.phase === "hand-complete" ? (
        <div className="mt-4 flex flex-col items-center gap-3 rounded-xl border border-border bg-card p-6 text-center">
          {state.winners.map((w) => (
            <p key={w.seat} className="font-medium">
              <span className="fx-neon">
                {state.players[w.seat].displayName} wins {w.amount.toLocaleString()}
              </span>
              {w.handName ? ` with ${w.handName}` : ""}
            </p>
          ))}
          <Button className="bg-brand-gradient text-white hover:opacity-90" onClick={handleNextHand} disabled={busy}>
            Next Hand
          </Button>
        </div>
      ) : viewerSeat !== null ? (
        <div className="mt-4">
          <ActionBar state={state} viewerSeat={viewerSeat} onAction={handleAction} disabled={busy} />
        </div>
      ) : (
        <p className="mt-4 text-center text-sm text-muted-foreground">You&apos;re spectating this table.</p>
      )}

      <div className="mt-4">
        <GameLog entries={state.actionLog} />
      </div>
    </div>
  );
}

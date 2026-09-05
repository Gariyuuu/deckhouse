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

      {/* The timer used to be an unattributed bar: it counted down whenever ANY
          seat was on the clock, so a spectator (or a player waiting on someone
          else) saw an urgent red countdown with no idea whose it was. It now
          says whose turn it is, and only your own turn gets the breathing
          badge. */}
      {state.currentSeat !== null && (
        <div className="mt-3 flex flex-col items-center gap-2">
          <span className="gl-turn" data-turn={state.currentSeat === viewerSeat ? "you" : "them"}>
            {state.currentSeat === viewerSeat
              ? "Your turn"
              : `${state.players[state.currentSeat]?.displayName ?? "Opponent"} to act`}
          </span>
          <TurnTimer expiresAt={state.turnExpiresAt} totalSeconds={state.turnTimerSeconds} onExpire={handleTimeout} />
        </div>
      )}

      {state.phase === "hand-complete" ? (
        <HandResult
          state={state}
          viewerSeat={viewerSeat}
          busy={busy}
          onNextHand={handleNextHand}
        />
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


/**
 * Hand result. The previous panel listed winner rows — "Nia wins 480 with Two
 * Pair" — and nothing else, so a player had to find their own display name in
 * the list to learn whether they had won. The outcome is now stated first, in
 * the shared W4 grammar (win rises, lose settles, a split pot converges like a
 * draw), with the winner rows kept below as the detail a spectator needs.
 */
function HandResult({
  state,
  viewerSeat,
  busy,
  onNextHand,
}: {
  state: RedactedPokerState;
  viewerSeat: number | null;
  busy: boolean;
  onNextHand: () => void;
}) {
  const viewerWin = viewerSeat === null ? null : state.winners.find((w) => w.seat === viewerSeat) ?? null;
  const isSpectator = viewerSeat === null;
  const splitPot = state.winners.length > 1;

  // A split pot is this game's draw: nobody lost the hand outright.
  const outcome: "win" | "lose" | "draw" | null = isSpectator
    ? null
    : viewerWin
      ? splitPot
        ? "draw"
        : "win"
      : "lose";

  const headline = isSpectator
    ? "Hand complete"
    : viewerWin
      ? splitPot
        ? "Split pot"
        : "You win the hand"
      : "You lose the hand";

  return (
    <div className="gl-outcome-card relative mt-4 flex flex-col items-center gap-3 overflow-hidden rounded-xl border border-border bg-card p-6 text-center">
      {outcome === "win" && <span aria-hidden className="gl-burst" />}
      <p className="gl-phase">Hand complete</p>
      <h2
        className="gl-outcome text-3xl"
        data-outcome={outcome ?? undefined}
        role="status"
        aria-live="polite"
      >
        {headline}
      </h2>
      {viewerWin && (
        <p className="gl-outcome-detail text-lg font-semibold text-emerald-500 dark:text-emerald-300">
          +<span className="gl-num">{viewerWin.amount.toLocaleString()}</span>
        </p>
      )}
      <div className="gl-outcome-detail flex flex-col gap-1 text-sm text-muted-foreground">
        {state.winners.map((w) => (
          <p key={w.seat}>
            <span className={w.seat === viewerSeat ? "fx-neon font-semibold" : "font-medium text-foreground"}>
              {state.players[w.seat].displayName} wins <span className="gl-num">{w.amount.toLocaleString()}</span>
            </span>
            {w.handName ? ` with ${w.handName}` : ""}
          </p>
        ))}
      </div>
      <Button className="bg-brand-gradient text-white hover:opacity-90" onClick={onNextHand} disabled={busy}>
        Next Hand
      </Button>
    </div>
  );
}

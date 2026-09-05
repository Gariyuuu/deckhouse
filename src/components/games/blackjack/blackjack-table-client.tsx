"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Bot, Loader2 } from "lucide-react";
import { ThinkingOrb } from "thinking-orbs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { PlayingCard } from "@/components/cards/playing-card";
import { HandDisplay } from "@/components/games/blackjack/hand-display";
import { TurnTimer } from "@/components/games/poker/turn-timer";
import { getTableTheme } from "@/lib/themes/table-themes";
import { useRoomChannel } from "@/lib/realtime/use-room-channel";
import { handValue } from "@/lib/games/blackjack/engine";
import type { RedactedBlackjackState } from "@/lib/games/blackjack/redact";
import type { BlackjackAction } from "@/lib/games/blackjack/types";
import { cn } from "@/lib/utils";

export function BlackjackTableClient({ code, theme }: { code: string; viewerId: string; theme: string }) {
  const router = useRouter();
  const [state, setState] = useState<RedactedBlackjackState | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [betInput, setBetInput] = useState("25");
  const tableTheme = getTableTheme(theme);

  const refresh = useCallback(async () => {
    const res = await fetch(`/api/rooms/${code}/blackjack/state`);
    if (res.status === 404) {
      const startRes = await fetch(`/api/rooms/${code}/blackjack/start`, { method: "POST" });
      if (startRes.ok) {
        const data = await startRes.json();
        setState(data.state);
      } else if (startRes.status === 404) {
        router.push("/lobby");
        return;
      }
      setLoading(false);
      return;
    }
    if (res.ok) {
      const data = await res.json();
      setState(data.state);
    }
    setLoading(false);
  }, [code, router]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const channelStatus = useRoomChannel(code, refresh);

  useEffect(() => {
    const interval = setInterval(() => void refresh(), 4000);
    return () => clearInterval(interval);
  }, [refresh]);

  async function placeBet() {
    setBusy(true);
    const res = await fetch(`/api/rooms/${code}/blackjack/bet`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: Number(betInput) }),
    });
    setBusy(false);
    if (!res.ok) {
      toast.error((await res.json()).error ?? "Couldn't place bet");
      return;
    }
    setState((await res.json()).state);
  }

  async function act(action: BlackjackAction) {
    setBusy(true);
    const res = await fetch(`/api/rooms/${code}/blackjack/action`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(action),
    });
    setBusy(false);
    if (!res.ok) {
      toast.error((await res.json()).error ?? "Invalid action");
      return;
    }
    setState((await res.json()).state);
  }

  async function handleTimeout() {
    const res = await fetch(`/api/rooms/${code}/blackjack/timeout`, { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      if (data.state) setState(data.state);
    }
  }

  if (loading || !state) {
    return (
      <div className="flex flex-col items-center gap-3 py-24 text-center text-muted-foreground">
        <ThinkingOrb state="working" size={20} aria-label="Loading table" />
        <span>Loading table…</span>
      </div>
    );
  }

  const viewer = state.viewerSeat !== null ? state.players[state.viewerSeat] : null;
  const myTurn = viewer && state.currentSeat === viewer.seat;
  const activeHand = viewer?.hands[viewer.activeHandIndex];
  const canBet = viewer && (state.phase === "waiting" || state.phase === "round-complete");
  const canDouble = !!(activeHand && activeHand.cards.length === 2 && viewer && viewer.stack >= activeHand.bet);
  const canSplit = !!(
    activeHand &&
    activeHand.cards.length === 2 &&
    activeHand.cards[0].rank === activeHand.cards[1].rank &&
    viewer &&
    viewer.hands.length === 1 &&
    viewer.stack >= activeHand.bet
  );

  const dealerValue = handValue(state.dealerCards);

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      {channelStatus === "connecting" && (
        <div className="mb-2 flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <ThinkingOrb state="connecting" size={20} aria-label="Connecting live updates" />
          <span>Connecting live updates…</span>
        </div>
      )}
      <div className={cn("rounded-3xl bg-gradient-to-br p-6 shadow-2xl", tableTheme.feltGradient)}>
        <div className="mb-8 flex flex-col items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-white/70">Dealer</span>
          <div className="flex gap-1.5">
            {state.dealerCards.map((c) => (
              <PlayingCard key={c.id} suit={c.suit} rank={c.rank} size="md" />
            ))}
            {Array.from({ length: state.dealerHoleCardCount - state.dealerCards.length }).map((_, i) => (
              <PlayingCard key={i} faceDown size="md" />
            ))}
          </div>
          {!state.dealerHoleHidden && state.dealerCards.length > 0 && (
            <span className="text-sm font-semibold text-white">{dealerValue.total}</span>
          )}
        </div>

        <div className="flex flex-wrap justify-center gap-4">
          {state.players
            .filter((p) => p.status !== "empty")
            .map((p) => (
              <div
                key={p.seat}
                /* Same W4 turn distinction as poker: your turn takes the heavy
                   ring, another seat's takes a flat neutral one. Both were the
                   identical ring before. */
                className={cn(
                  "flex flex-col items-center gap-1.5 rounded-xl p-2",
                  p.seat === state.currentSeat && p.seat === viewer?.seat && "gl-live bg-primary/15 ring-2 ring-primary",
                  p.seat === state.currentSeat && p.seat !== viewer?.seat && "bg-white/10 ring-1 ring-white/60"
                )}
              >
                <Avatar className="size-9">
                  <AvatarImage src={p.avatarUrl ?? undefined} />
                  <AvatarFallback>{p.displayName[0]}</AvatarFallback>
                </Avatar>
                <span className="flex items-center gap-1 text-xs font-medium text-white">
                  {p.isAi && <Bot className="size-3" />} {p.displayName}
                </span>
                <span className="gl-num text-xs text-emerald-300">{p.stack.toLocaleString()}</span>
                <div className="flex gap-2">
                  {p.hands.map((h, i) => (
                    <HandDisplay key={i} hand={h} active={p.seat === state.currentSeat && i === p.activeHandIndex} />
                  ))}
                </div>
              </div>
            ))}
        </div>
      </div>

      {state.currentSeat !== null && (
        <div className="mt-3 flex flex-col items-center gap-2">
          <span className="gl-turn" data-turn={state.currentSeat === viewer?.seat ? "you" : "them"}>
            {state.currentSeat === viewer?.seat
              ? "Your turn"
              : `${state.players[state.currentSeat]?.displayName ?? "Player"} to act`}
          </span>
          <TurnTimer expiresAt={state.turnExpiresAt} totalSeconds={state.turnTimerSeconds} onExpire={handleTimeout} />
        </div>
      )}

      <div className="mt-4">
        {canBet && viewer ? (
          <div className="flex items-center justify-center gap-2">
            <Input
              type="number"
              value={betInput}
              onChange={(e) => setBetInput(e.target.value)}
              min={state.minBet}
              max={Math.min(state.maxBet, viewer.stack)}
              className="w-28"
            />
            <Button className="bg-brand-gradient text-white hover:opacity-90" onClick={placeBet} disabled={busy}>
              Deal
            </Button>
          </div>
        ) : myTurn ? (
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="outline" onClick={() => act({ type: "hit" })} disabled={busy}>
              Hit
            </Button>
            <Button variant="secondary" onClick={() => act({ type: "stand" })} disabled={busy}>
              Stand
            </Button>
            {canDouble && (
              <Button onClick={() => act({ type: "double" })} disabled={busy}>
                Double
              </Button>
            )}
            {canSplit && (
              <Button onClick={() => act({ type: "split" })} disabled={busy}>
                Split
              </Button>
            )}
          </div>
        ) : (
          <p className="flex items-center justify-center gap-2 text-center text-sm text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin" aria-hidden />
            {state.phase === "dealer-turn" ? "Dealer is playing…" : "Waiting for the other players…"}
          </p>
        )}
      </div>

      <ScrollArea className="mt-4 h-32 rounded-xl border border-border bg-card p-3">
        <div className="space-y-1 text-xs text-muted-foreground">
          {state.actionLog.slice(-30).map((e, i) => (
            <p key={i}>{e.message}</p>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}

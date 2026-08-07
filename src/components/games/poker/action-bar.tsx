"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import type { RedactedPokerState } from "@/lib/games/poker/redact";
import type { PokerAction } from "@/lib/games/poker/types";

export function ActionBar({
  state,
  viewerSeat,
  onAction,
  disabled,
}: {
  state: RedactedPokerState;
  viewerSeat: number;
  onAction: (action: PokerAction) => void;
  disabled?: boolean;
}) {
  const player = state.players[viewerSeat];
  const isMyTurn = state.currentSeat === viewerSeat && player.status === "active";
  const toCall = state.currentBet - player.currentBet;
  const maxTotal = player.currentBet + player.stack;
  const minRaiseTotal = Math.min(state.currentBet + state.minRaise, maxTotal);
  const potTotal = useMemo(
    () => state.pots.reduce((s, p) => s + p.amount, 0) + state.players.reduce((s, p) => s + p.currentBet, 0),
    [state]
  );

  const [raiseTo, setRaiseTo] = useState(minRaiseTotal);

  if (!isMyTurn) {
    return (
      <div className="flex h-16 items-center justify-center text-sm text-muted-foreground">
        {state.currentSeat === null ? "Waiting for the next hand…" : "Waiting for other players…"}
      </div>
    );
  }

  const quickSizes = [
    { label: "1/2 Pot", value: Math.round(state.currentBet + potTotal * 0.5) },
    { label: "2/3 Pot", value: Math.round(state.currentBet + potTotal * 0.67) },
    { label: "Pot", value: Math.round(state.currentBet + potTotal) },
  ]
    .map((q) => ({ ...q, value: Math.min(Math.max(q.value, minRaiseTotal), maxTotal) }))
    .filter((q) => q.value > state.currentBet && q.value <= maxTotal);

  return (
    <div className="space-y-3 rounded-xl border border-border bg-card p-4">
      {(state.currentBet > 0 ? state.currentBet < maxTotal : player.stack > 0) && (
        <div className="flex items-center gap-3">
          <Slider
            min={state.currentBet > 0 ? minRaiseTotal : Math.min(state.bigBlind, maxTotal)}
            max={maxTotal}
            step={1}
            value={[Math.min(Math.max(raiseTo, minRaiseTotal), maxTotal)]}
            onValueChange={([v]) => setRaiseTo(v)}
            disabled={disabled}
          />
          <span className="w-16 shrink-0 text-right text-sm font-semibold tabular-nums">{raiseTo}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {quickSizes.map((q) => (
          <Button key={q.label} size="sm" variant="outline" disabled={disabled} onClick={() => setRaiseTo(q.value)}>
            {q.label}
          </Button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={disabled} onClick={() => onAction({ type: "fold" })}>
          Fold
        </Button>

        {toCall <= 0 ? (
          <Button variant="secondary" disabled={disabled} onClick={() => onAction({ type: "check" })}>
            Check
          </Button>
        ) : (
          <Button variant="secondary" disabled={disabled} onClick={() => onAction({ type: "call" })}>
            Call {Math.min(toCall, player.stack)}
          </Button>
        )}

        {player.stack > 0 && (
          <Button
            disabled={disabled}
            className="bg-brand-gradient text-white hover:opacity-90"
            onClick={() =>
              onAction(
                state.currentBet > 0
                  ? { type: "raise", amount: Math.min(Math.max(raiseTo, minRaiseTotal), maxTotal) }
                  : { type: "bet", amount: Math.min(Math.max(raiseTo, state.bigBlind), maxTotal) }
              )
            }
          >
            {state.currentBet > 0 ? "Raise to" : "Bet"} {Math.min(Math.max(raiseTo, minRaiseTotal), maxTotal)}
          </Button>
        )}

        <Button variant="destructive" disabled={disabled} onClick={() => onAction({ type: "all-in" })}>
          All-In {maxTotal}
        </Button>
      </div>
    </div>
  );
}

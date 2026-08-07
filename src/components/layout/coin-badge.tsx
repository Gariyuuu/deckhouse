import { Coins } from "lucide-react";
import { cn } from "@/lib/utils";

export function CoinBadge({ tokens, className }: { tokens: number; className?: string }) {
  return (
    <div
      className={cn(
        "flex items-center gap-1.5 rounded-full border border-border bg-secondary/60 px-3 py-1.5 text-sm font-semibold tabular-nums",
        className
      )}
      title="Tokens — fictional currency, cannot be purchased or redeemed for cash"
    >
      <Coins className="size-4 text-amber-400" />
      {tokens.toLocaleString()}
    </div>
  );
}

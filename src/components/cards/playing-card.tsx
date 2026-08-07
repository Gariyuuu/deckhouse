import type { Suit, Rank } from "@/lib/games/shared/cards";
import { suitSymbol, isRedSuit } from "@/lib/games/shared/cards";
import { cn } from "@/lib/utils";

interface PlayingCardProps {
  suit?: Suit;
  rank?: Rank;
  faceDown?: boolean;
  size?: "sm" | "md" | "lg";
  highlighted?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<PlayingCardProps["size"]>, string> = {
  sm: "w-10 h-14 text-xs rounded-md",
  md: "w-14 h-20 text-sm rounded-lg",
  lg: "w-20 h-28 text-base rounded-xl",
};

export function PlayingCard({
  suit,
  rank,
  faceDown = false,
  size = "md",
  highlighted = false,
  className,
}: PlayingCardProps) {
  if (faceDown || !suit || !rank) {
    return (
      <div
        className={cn(
          "relative flex shrink-0 items-center justify-center border border-white/10 bg-gradient-to-br from-violet-600 to-indigo-700 shadow-md",
          SIZE_CLASSES[size],
          className
        )}
      >
        <div className="absolute inset-1 rounded-[inherit] border border-white/20" />
        <div className="size-1/2 rounded-full bg-white/10" />
      </div>
    );
  }

  const red = isRedSuit(suit);

  return (
    <div
      className={cn(
        "relative flex shrink-0 flex-col justify-between border bg-white p-1 font-semibold shadow-md select-none",
        SIZE_CLASSES[size],
        red ? "text-red-600" : "text-neutral-900",
        highlighted ? "border-primary ring-2 ring-primary" : "border-neutral-200",
        className
      )}
    >
      <span className="leading-none">{rank}</span>
      <span className="self-center text-lg leading-none">{suitSymbol(suit)}</span>
      <span className="self-end leading-none rotate-180">{rank}</span>
    </div>
  );
}

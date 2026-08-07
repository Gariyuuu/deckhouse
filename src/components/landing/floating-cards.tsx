"use client";

import { motion } from "framer-motion";
import { PlayingCard } from "@/components/cards/playing-card";
import type { Rank, Suit } from "@/lib/games/shared/cards";

const CARDS: Array<{
  suit: Suit;
  rank: Rank;
  top: string;
  left: string;
  rotate: number;
  delay: number;
  duration: number;
}> = [
  { suit: "spades", rank: "A", top: "10%", left: "8%", rotate: -12, delay: 0, duration: 6 },
  { suit: "hearts", rank: "K", top: "62%", left: "5%", rotate: 10, delay: 0.6, duration: 7 },
  { suit: "diamonds", rank: "Q", top: "18%", left: "88%", rotate: 14, delay: 0.3, duration: 6.5 },
  { suit: "clubs", rank: "J", top: "70%", left: "90%", rotate: -8, delay: 0.9, duration: 7.5 },
  { suit: "spades", rank: "10", top: "40%", left: "78%", rotate: -4, delay: 1.2, duration: 6.2 },
  { suit: "hearts", rank: "A", top: "45%", left: "16%", rotate: 6, delay: 1.5, duration: 6.8 },
];

export function FloatingCards() {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 hidden overflow-hidden opacity-40 sm:block motion-reduce:hidden">
      {CARDS.map((c, i) => (
        <motion.div
          key={i}
          className="absolute"
          style={{ top: c.top, left: c.left }}
          initial={{ opacity: 0, y: 20, rotate: c.rotate }}
          animate={{ opacity: 1, y: [0, -14, 0], rotate: c.rotate }}
          transition={{
            opacity: { duration: 1, delay: c.delay },
            y: { duration: c.duration, repeat: Infinity, ease: "easeInOut", delay: c.delay },
          }}
        >
          <PlayingCard suit={c.suit} rank={c.rank} size="lg" />
        </motion.div>
      ))}
    </div>
  );
}

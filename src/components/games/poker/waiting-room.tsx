"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bot, Check, Copy, Loader2, Play, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export interface RoomMemberRow {
  seat: number;
  isAi: boolean;
  aiPersonaId: string | null;
  isSpectator: boolean;
  userId: string | null;
  username: string | null;
  displayName: string | null;
  avatarUrl: string | null;
}

export function WaitingRoom({
  code,
  name,
  maxPlayers,
  members,
  isHost,
  isMember,
  onJoin,
  onFillAi,
  onStart,
  busy,
}: {
  code: string;
  name: string;
  maxPlayers: number;
  members: RoomMemberRow[];
  isHost: boolean;
  isMember: boolean;
  onJoin: () => void;
  onFillAi: () => void;
  onStart: () => void;
  busy: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const seats = Array.from({ length: maxPlayers }, (_, i) => members.find((m) => m.seat === i) ?? null);
  const seated = members.filter((m) => !m.isSpectator).length;

  function copyLink() {
    const url = `${window.location.origin}/join/${code}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      toast.success("Invite link copied");
      setTimeout(() => setCopied(false), 1500);
    });
  }

  return (
    <div className="mx-auto max-w-lg py-12">
      <div className="mb-6 text-center">
        <h1 className="font-heading text-2xl font-bold">{name}</h1>
        <p className="gl-phase mt-3">Table code</p>
        <div className="mt-1 flex items-center justify-center gap-2">
          <Badge variant="secondary" className="gl-num font-mono text-base tracking-widest">
            {code}
          </Badge>
          <Button size="icon" variant="ghost" onClick={copyLink} aria-label="Copy invite link" className="overflow-hidden">
            <AnimatePresence mode="wait" initial={false}>
              {copied ? (
                <motion.span
                  key="check"
                  initial={{ scale: 0.5, opacity: 0, rotate: -45 }}
                  animate={{ scale: 1, opacity: 1, rotate: 0 }}
                  exit={{ scale: 0.5, opacity: 0, rotate: 45 }}
                  transition={{ type: "spring", stiffness: 260, damping: 26 }}
                  className="flex"
                >
                  <Check className="size-4" />
                </motion.span>
              ) : (
                <motion.span
                  key="copy"
                  initial={{ scale: 0.5, opacity: 0, rotate: 45 }}
                  animate={{ scale: 1, opacity: 1, rotate: 0 }}
                  exit={{ scale: 0.5, opacity: 0, rotate: -45 }}
                  transition={{ type: "spring", stiffness: 260, damping: 26 }}
                  className="flex"
                >
                  <Copy className="size-4" />
                </motion.span>
              )}
            </AnimatePresence>
          </Button>
        </div>
      </div>

      <p className="gl-phase mb-2 text-center">
        Seats · <span className="gl-num">{seated}</span> of <span className="gl-num">{maxPlayers}</span>
      </p>
      <div className="gl-seats">
        {seats.map((member, i) => (
          /* The shared W4 seat: the whole card is dashed when the seat is open,
             not just the avatar placeholder inside it. Dash vs solid is a
             non-colour channel, so "who is missing" survives greyscale. */
          <div key={i} className="gl-seat items-center bg-card p-3 text-center" data-seat={member ? "present" : "empty"}>
            {member ? (
              <>
                <Avatar className="size-10">
                  <AvatarImage src={member.avatarUrl ?? undefined} />
                  <AvatarFallback>{(member.displayName ?? "AI")[0]}</AvatarFallback>
                </Avatar>
                <span className="flex max-w-full items-center gap-1 text-xs font-medium">
                  {member.isAi && <Bot className="size-3 shrink-0" aria-label="AI player" />}
                  <span className="gl-seat-name text-xs">{member.displayName ?? "Bot"}</span>
                </span>
              </>
            ) : (
              <>
                <div className="flex size-10 items-center justify-center rounded-full border-2 border-dashed border-border">
                  <UserPlus className="size-4 text-muted-foreground" aria-hidden strokeWidth={1.75} />
                </div>
                <span className="gl-seat-name text-xs text-muted-foreground">Open</span>
              </>
            )}
          </div>
        ))}
      </div>

      <div className="mt-8 flex flex-col gap-2">
        {!isMember && (
          <Button onClick={onJoin} disabled={busy}>
            Join table
          </Button>
        )}
        {isHost && (
          <>
            <Button variant="outline" onClick={onFillAi} disabled={busy}>
              <Bot className="size-4" /> Fill empty seats with AI
            </Button>
            {/* The button was disabled below two players with no explanation —
                the only clue was that it looked greyed out. It now names the
                condition, which is also the answer to "why can't I start?". */}
            <Button
              className="bg-brand-gradient text-white hover:opacity-90"
              onClick={onStart}
              disabled={busy || seated < 2}
            >
              <Play className="size-4" />
              {seated < 2 ? "Need at least 2 players to start" : "Start game"}
            </Button>
          </>
        )}
        {!isHost && (
          <p className="flex items-center justify-center gap-2 text-center text-sm text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin" aria-hidden />
            Waiting for the host to start…
          </p>
        )}
      </div>
    </div>
  );
}

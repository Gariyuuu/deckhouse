"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bot, Copy, Play, Check } from "lucide-react";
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
        <div className="mt-2 flex items-center justify-center gap-2">
          <Badge variant="secondary" className="font-mono text-base tracking-widest">
            {code}
          </Badge>
          <Button size="icon" variant="ghost" onClick={copyLink} className="overflow-hidden">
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

      <div className="grid grid-cols-3 gap-3">
        {seats.map((member, i) => (
          <div
            key={i}
            className="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-card p-3"
          >
            {member ? (
              <>
                <Avatar className="size-10">
                  <AvatarImage src={member.avatarUrl ?? undefined} />
                  <AvatarFallback>{(member.displayName ?? "AI")[0]}</AvatarFallback>
                </Avatar>
                <span className="flex items-center gap-1 truncate text-xs font-medium">
                  {member.isAi && <Bot className="size-3" />}
                  {member.displayName ?? "Bot"}
                </span>
              </>
            ) : (
              <>
                <div className="size-10 rounded-full border-2 border-dashed border-border" />
                <span className="text-xs text-muted-foreground">Open</span>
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
            <Button
              className="bg-brand-gradient text-white hover:opacity-90"
              onClick={onStart}
              disabled={busy || members.filter((m) => !m.isSpectator).length < 2}
            >
              <Play className="size-4" /> Start game
            </Button>
          </>
        )}
        {!isHost && <p className="text-center text-sm text-muted-foreground">Waiting for the host to start…</p>}
      </div>
    </div>
  );
}

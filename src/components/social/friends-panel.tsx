"use client";

import { useEffect, useState } from "react";
import { Users, UserPlus, Check, X, Loader2 } from "lucide-react";
import { ThinkingOrb } from "thinking-orbs";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";

interface FriendRow {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  level: number;
}

interface IncomingRequest {
  id: string;
  fromUser: { id: string; username: string; displayName: string; avatarUrl: string | null };
}

export function FriendsPanel() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [friends, setFriends] = useState<FriendRow[]>([]);
  const [incoming, setIncoming] = useState<IncomingRequest[]>([]);
  const [username, setUsername] = useState("");
  const [sending, setSending] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/friends");
      if (!res.ok) return;
      const data = await res.json();
      setFriends(data.friends);
      setIncoming(data.incoming);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (open) void load();
  }, [open]);

  async function sendRequest() {
    if (!username.trim()) return;
    setSending(true);
    try {
      const res = await fetch("/api/friends/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Couldn't send request");
      } else {
        toast.success(`Friend request sent to ${username.trim()}`);
        setUsername("");
      }
    } finally {
      setSending(false);
    }
  }

  async function respond(id: string, accept: boolean) {
    const res = await fetch(`/api/friends/requests/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accept }),
    });
    if (res.ok) void load();
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Users className="size-5" />
          {incoming.length > 0 && (
            <span className="absolute right-1 top-1 flex size-2 rounded-full bg-primary" />
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="flex w-full flex-col sm:max-w-sm">
        <SheetHeader>
          <SheetTitle>Friends</SheetTitle>
        </SheetHeader>

        <div className="flex gap-2 px-4">
          <Input
            placeholder="Add by username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendRequest()}
          />
          <Button size="icon" onClick={sendRequest} disabled={sending}>
            {sending ? <Loader2 className="size-4 animate-spin" /> : <UserPlus className="size-4" />}
          </Button>
        </div>

        <ScrollArea className="flex-1 px-4">
          {loading && (
            <div className="flex flex-col items-center gap-2 py-6 text-center text-sm text-muted-foreground">
              <ThinkingOrb state="working" size={20} aria-label="Loading friends" />
              <span>Loading…</span>
            </div>
          )}

          {!loading && incoming.length > 0 && (
            <div className="mb-4">
              <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">
                Requests
              </p>
              <div className="space-y-2">
                {incoming.map((r) => (
                  <div key={r.id} className="flex items-center gap-2 rounded-lg border border-border p-2">
                    <Avatar className="size-8">
                      <AvatarImage src={r.fromUser.avatarUrl ?? undefined} />
                      <AvatarFallback>{r.fromUser.displayName[0]}</AvatarFallback>
                    </Avatar>
                    <span className="flex-1 truncate text-sm">{r.fromUser.displayName}</span>
                    <Button size="icon" variant="ghost" className="size-7" onClick={() => respond(r.id, true)}>
                      <Check className="size-4 text-emerald-500" />
                    </Button>
                    <Button size="icon" variant="ghost" className="size-7" onClick={() => respond(r.id, false)}>
                      <X className="size-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!loading && (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">
                {friends.length > 0 ? `Friends (${friends.length})` : "No friends yet"}
              </p>
              <div className="space-y-2">
                {friends.map((f) => (
                  <div key={f.id} className="flex items-center gap-2 rounded-lg p-2 hover:bg-secondary/60">
                    <Avatar className="size-8">
                      <AvatarImage src={f.avatarUrl ?? undefined} />
                      <AvatarFallback>{f.displayName[0]}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 truncate">
                      <p className="truncate text-sm font-medium">{f.displayName}</p>
                      <p className="truncate text-xs text-muted-foreground">Lv. {f.level}</p>
                    </div>
                  </div>
                ))}
                {friends.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    Add friends by username to invite them to rooms.
                  </p>
                )}
              </div>
            </div>
          )}
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}

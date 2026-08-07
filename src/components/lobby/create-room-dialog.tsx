"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import type { GameId } from "@/lib/db/schema";

export function CreateRoomDialog({ game, trigger }: { game: GameId; trigger: React.ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("My Table");
  const [isPublic, setIsPublic] = useState(true);
  const [maxPlayers, setMaxPlayers] = useState("6");
  const [aiSeatsAllowed, setAiSeatsAllowed] = useState(true);
  const [busy, setBusy] = useState(false);

  async function create() {
    setBusy(true);
    const res = await fetch("/api/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        game,
        isPublic,
        maxPlayers: Number(maxPlayers),
        aiSeatsAllowed,
        spectatorsAllowed: true,
        turnTimerSeconds: 30,
        theme: "classic-green",
      }),
    });
    setBusy(false);
    if (!res.ok) {
      toast.error((await res.json()).error ?? "Couldn't create room");
      return;
    }
    const { room } = await res.json();
    router.push(`/${game}/${room.code}`);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create a room</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label className="mb-1.5 block">Room name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
          </div>

          <div>
            <Label className="mb-1.5 block">Max players</Label>
            <Select value={maxPlayers} onValueChange={setMaxPlayers}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[2, 4, 6, 9].map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n} players
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between">
            <Label>Public (listed in lobby)</Label>
            <Switch checked={isPublic} onCheckedChange={setIsPublic} />
          </div>
          <div className="flex items-center justify-between">
            <Label>Allow AI to fill empty seats</Label>
            <Switch checked={aiSeatsAllowed} onCheckedChange={setAiSeatsAllowed} />
          </div>
        </div>

        <DialogFooter>
          <Button className="w-full bg-brand-gradient text-white hover:opacity-90" onClick={create} disabled={busy}>
            Create room
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

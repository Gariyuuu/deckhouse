"use client";

import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

interface NotificationRow {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  read: boolean;
  createdAt: string;
}

function describe(n: NotificationRow): string {
  switch (n.type) {
    case "friend_request":
      return "New friend request";
    case "room_invite":
      return `Invited to room ${n.payload.roomCode ?? ""}`;
    case "achievement":
      return `Achievement unlocked: ${n.payload.name ?? ""}`;
    case "challenge":
      return `Challenge complete: ${n.payload.title ?? ""}`;
    default:
      return "New notification";
  }
}

export function NotificationsDropdown() {
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    fetch("/api/notifications")
      .then((r) => (r.ok ? r.json() : { notifications: [] }))
      .then((d) => setItems(d.notifications))
      .catch(() => {});
  }, [open]);

  const unread = items.filter((i) => !i.read).length;

  async function markRead(id: string) {
    await fetch(`/api/notifications/${id}/read`, { method: "POST" });
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, read: true } : i)));
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="size-5" />
          {unread > 0 && (
            <span className="absolute right-1 top-1 flex size-2 rounded-full bg-primary" />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel>Notifications</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {items.length === 0 && (
          <p className="px-2 py-4 text-center text-sm text-muted-foreground">You&apos;re all caught up.</p>
        )}
        {items.map((n) => (
          <DropdownMenuItem
            key={n.id}
            className={n.read ? "opacity-60" : ""}
            onClick={() => markRead(n.id)}
          >
            {describe(n)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

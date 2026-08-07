"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bot, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function PracticeButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function start() {
    setBusy(true);
    const res = await fetch("/api/poker/practice", { method: "POST" });
    setBusy(false);
    if (!res.ok) {
      toast.error("Couldn't start a practice table");
      return;
    }
    const { code } = await res.json();
    router.push(`/poker/${code}`);
  }

  return (
    <Button size="lg" className="bg-brand-gradient text-white hover:opacity-90" onClick={start} disabled={busy}>
      {busy ? <Loader2 className="size-4 animate-spin" /> : <Bot className="size-4" />}
      Practice vs. AI
    </Button>
  );
}

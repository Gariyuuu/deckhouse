"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function JoinByCode() {
  const router = useRouter();
  const [code, setCode] = useState("");

  return (
    <div className="flex gap-2">
      <Input
        placeholder="Room code"
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        maxLength={6}
        className="font-mono uppercase tracking-widest"
      />
      <Button variant="outline" onClick={() => code && router.push(`/join/${code}`)}>
        Join
      </Button>
    </div>
  );
}

"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

const MAX_BYTES = 4 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp"];

export function CustomBackground({
  initialUrl,
  initialEnabled,
}: {
  initialUrl: string | null;
  initialEnabled: boolean;
}) {
  const [url, setUrl] = useState(initialUrl);
  const [enabled, setEnabled] = useState(initialEnabled);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  async function handleFile(file: File) {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      toast.error("Only PNG, JPEG, or WebP images are allowed");
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error("Image must be under 4MB");
      return;
    }

    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/user/background", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Upload failed");
        return;
      }
      setUrl(data.url);
      setEnabled(true);
      toast.success("Custom background applied everywhere");
      router.refresh();
    } finally {
      setUploading(false);
    }
  }

  async function toggle(next: boolean) {
    setEnabled(next);
    const res = await fetch("/api/user/background", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ useCustomBackground: next }),
    });
    if (!res.ok) {
      setEnabled(!next);
      toast.error("Couldn't update background");
    } else {
      router.refresh();
    }
  }

  async function remove() {
    const previousUrl = url;
    setUrl(null);
    setEnabled(false);
    const res = await fetch("/api/user/background", { method: "DELETE" });
    if (!res.ok) {
      setUrl(previousUrl);
      toast.error("Couldn't remove background");
    } else {
      toast.success("Custom background removed");
      router.refresh();
    }
  }

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="font-heading text-lg font-semibold">Custom background</h2>
          <p className="text-sm text-muted-foreground">
            Upload your own image to use across the whole app instead of a built-in theme. PNG, JPEG, or WebP, up to 4MB.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div
          className="flex h-24 w-40 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-dashed border-border bg-secondary/40 bg-cover bg-center"
          style={url ? { backgroundImage: `url(${url})`, borderStyle: "solid" } : undefined}
        >
          {!url && <ImagePlus className="size-6 text-muted-foreground" />}
        </div>

        <div className="flex flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPTED_TYPES.join(",")}
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
                e.target.value = "";
              }}
            />
            <Button variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={uploading}>
              {uploading ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}
              {url ? "Replace image" : "Upload image"}
            </Button>
            {url && (
              <Button variant="ghost" size="sm" onClick={remove}>
                <Trash2 className="size-4" /> Remove
              </Button>
            )}
          </div>

          {url && (
            <div className="flex items-center gap-2">
              <Switch checked={enabled} onCheckedChange={toggle} id="use-custom-bg" />
              <Label htmlFor="use-custom-bg" className="text-sm">
                Use my custom background on tables
              </Label>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

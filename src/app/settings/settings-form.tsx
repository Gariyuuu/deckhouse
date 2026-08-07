"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface SettingsValues {
  autoSortCards: boolean;
  pokerActionConfirmation: boolean;
  turnTimerWarning: boolean;
  animationSpeed: "slow" | "normal" | "fast";
  musicVolume: number;
  sfxVolume: number;
  muteAll: boolean;
  backgroundAnimation: boolean;
  reducedMotion: boolean;
  highContrast: boolean;
  largeCards: boolean;
  colorblindMode: boolean;
}

export function SettingsForm({ initial }: { initial: SettingsValues }) {
  const [values, setValues] = useState(initial);
  const [, startTransition] = useTransition();

  function update<K extends keyof SettingsValues>(key: K, value: SettingsValues[K]) {
    const next = { ...values, [key]: value };
    setValues(next);
    startTransition(async () => {
      const res = await fetch("/api/user/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [key]: value }),
      });
      if (!res.ok) toast.error("Couldn't save setting");
    });
  }

  return (
    <div className="space-y-10">
      <Section title="Gameplay">
        <ToggleRow
          label="Auto-sort cards"
          checked={values.autoSortCards}
          onChange={(v) => update("autoSortCards", v)}
        />
        <ToggleRow
          label="Confirm poker actions before submitting"
          checked={values.pokerActionConfirmation}
          onChange={(v) => update("pokerActionConfirmation", v)}
        />
        <ToggleRow
          label="Warn me when the turn timer is running low"
          checked={values.turnTimerWarning}
          onChange={(v) => update("turnTimerWarning", v)}
        />
        <div className="flex items-center justify-between py-2">
          <Label>Animation speed</Label>
          <Select value={values.animationSpeed} onValueChange={(v) => update("animationSpeed", v as SettingsValues["animationSpeed"])}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="slow">Slow</SelectItem>
              <SelectItem value="normal">Normal</SelectItem>
              <SelectItem value="fast">Fast</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Section>

      <Section title="Audio">
        <ToggleRow label="Mute all sound" checked={values.muteAll} onChange={(v) => update("muteAll", v)} />
        <SliderRow
          label="Music volume"
          value={values.musicVolume}
          disabled={values.muteAll}
          onChange={(v) => update("musicVolume", v)}
        />
        <SliderRow
          label="SFX volume"
          value={values.sfxVolume}
          disabled={values.muteAll}
          onChange={(v) => update("sfxVolume", v)}
        />
      </Section>

      <Section title="Graphics">
        <ToggleRow
          label="Animated backgrounds"
          checked={values.backgroundAnimation}
          onChange={(v) => update("backgroundAnimation", v)}
        />
      </Section>

      <Section title="Accessibility">
        <ToggleRow
          label="Reduced motion"
          checked={values.reducedMotion}
          onChange={(v) => update("reducedMotion", v)}
        />
        <ToggleRow
          label="High contrast"
          checked={values.highContrast}
          onChange={(v) => update("highContrast", v)}
        />
        <ToggleRow label="Large cards" checked={values.largeCards} onChange={(v) => update("largeCards", v)} />
        <ToggleRow
          label="Colorblind-friendly indicators"
          checked={values.colorblindMode}
          onChange={(v) => update("colorblindMode", v)}
        />
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-3 font-heading text-lg font-semibold">{title}</h2>
      <Separator className="mb-3" />
      <div className="space-y-1">{children}</div>
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between py-2">
      <Label>{label}</Label>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

function SliderRow({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  disabled?: boolean;
  onChange: (v: number) => void;
}) {
  const [local, setLocal] = useState(value);
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <Label className="shrink-0">{label}</Label>
      <div className="flex w-48 items-center gap-3">
        <Slider
          value={[local]}
          max={100}
          step={5}
          disabled={disabled}
          onValueChange={([v]) => setLocal(v)}
          onValueCommit={([v]) => onChange(v)}
        />
        <span className="w-8 text-right text-xs tabular-nums text-muted-foreground">{local}</span>
      </div>
    </div>
  );
}

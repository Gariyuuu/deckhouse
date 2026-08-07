import { redirect } from "next/navigation";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { getOrCreateProfile } from "@/lib/auth/current-user";

const VENUES = [
  "Neighborhood Game Night",
  "Downtown Card Club",
  "Neon Arcade",
  "Riverside Lounge",
  "Skyline Club",
  "Grand Arena",
  "Masters Hall",
  "World Table",
];

export default async function CareerPage() {
  const profile = await getOrCreateProfile();
  if (!profile) redirect("/sign-in");

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="font-heading text-3xl font-bold">Career</h1>
          <p className="text-muted-foreground">
            {profile.careerDivision} · Level {profile.level}
          </p>
        </div>
        <Badge className="bg-brand-gradient text-white">{profile.xp.toLocaleString()} XP</Badge>
      </div>
      <Progress value={((profile.xp % 1000) / 1000) * 100} className="mb-10" />

      <div className="space-y-3">
        {VENUES.map((venue, i) => (
          <div
            key={venue}
            className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 opacity-70"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary font-semibold">
              {i + 1}
            </span>
            <div className="flex-1">
              <p className="font-semibold">{venue}</p>
              <p className="text-sm text-muted-foreground">Career challenges coming soon</p>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-8 text-center text-sm text-muted-foreground">
        The full career map with boss opponents and per-venue challenges is on the roadmap —
        for now, earn XP by playing Poker and Blackjack matches.
      </p>
    </div>
  );
}

import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { GAMES } from "@/lib/games/registry";
import { TUTORIALS } from "@content/tutorials";

export default function TutorialsPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-12">
      <h1 className="font-heading text-3xl font-bold">Tutorial Center</h1>
      <p className="mb-8 text-muted-foreground">Learn the rules for any table, then jump straight into a game.</p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {GAMES.map((g) => {
          const available = Boolean(TUTORIALS[g.id]);
          return (
            <Link
              key={g.id}
              href={`/tutorials/${g.id}`}
              className="flex items-center gap-4 rounded-xl border border-border bg-card p-5 transition-colors hover:bg-secondary/50"
            >
              <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-gradient text-white">
                <GraduationCap className="size-5" />
              </div>
              <div>
                <p className="font-semibold">{g.shortName}</p>
                <p className="text-sm text-muted-foreground">
                  {available ? g.tagline : "Written tutorial coming soon"}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

import { Badge } from "@/components/ui/badge";
import { PATCH_NOTES } from "@content/patch-notes";
import { cn } from "@/lib/utils";

const CATEGORY_STYLE: Record<string, string> = {
  New: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  Improved: "bg-sky-500/15 text-sky-400 border-sky-500/30",
  Fixed: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  Balance: "bg-violet-500/15 text-violet-400 border-violet-500/30",
  UI: "bg-fuchsia-500/15 text-fuchsia-400 border-fuchsia-500/30",
  "Known Issues": "bg-red-500/15 text-red-400 border-red-500/30",
};

export default function PatchNotesPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12">
      <h1 className="font-heading text-3xl font-bold">Patch Notes</h1>
      <p className="mt-1 text-muted-foreground">Everything that has shipped to Deckhouse, newest first.</p>

      <div className="mt-10 space-y-10">
        {PATCH_NOTES.map((entry) => (
          <article key={entry.version} className="border-l-2 border-border pl-6">
            <div className="flex items-center gap-3">
              <h2 className="font-heading text-xl font-bold">v{entry.version}</h2>
              <time className="text-sm text-muted-foreground">{entry.date}</time>
            </div>
            <div className="mt-4 space-y-4">
              {Object.entries(entry.categories).map(([category, items]) =>
                items && items.length > 0 ? (
                  <div key={category}>
                    <Badge className={cn("mb-2 border", CATEGORY_STYLE[category])} variant="outline">
                      {category}
                    </Badge>
                    <ul className="list-inside list-disc space-y-1 text-sm text-muted-foreground">
                      {items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ) : null
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

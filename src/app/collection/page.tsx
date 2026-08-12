import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getOrCreateProfile } from "@/lib/auth/current-user";
import { db, safeQuery } from "@/lib/db/client";
import { cosmetics, playerCosmetics } from "@/lib/db/schema";
import { Badge } from "@/components/ui/badge";

export default async function CollectionPage() {
  const profile = await getOrCreateProfile();
  if (!profile) redirect("/sign-in");

  const unlocked = await safeQuery(
    () =>
      db
        .select({
          id: cosmetics.id,
          name: cosmetics.name,
          type: cosmetics.type,
          rarity: cosmetics.rarity,
        })
        .from(playerCosmetics)
        .innerJoin(cosmetics, eq(cosmetics.id, playerCosmetics.cosmeticId))
        .where(eq(playerCosmetics.userId, profile.id)),
    [],
  );

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12">
      <h1 className="font-heading text-3xl font-bold">Collection</h1>
      <p className="mb-8 text-muted-foreground">Cosmetics you&apos;ve unlocked — never purchasable with real money.</p>

      {unlocked.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-10 text-center">
          <p className="font-medium">No cosmetics unlocked yet</p>
          <p className="text-sm text-muted-foreground">
            Win matches, complete tutorials, and finish career challenges to earn card backs,
            frames, and table styles.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {unlocked.map((c) => (
            <div key={c.id} className="rounded-xl border border-border bg-card p-4">
              <p className="font-semibold">{c.name}</p>
              <div className="mt-2 flex gap-2">
                <Badge variant="secondary">{c.type}</Badge>
                <Badge variant="outline">{c.rarity}</Badge>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

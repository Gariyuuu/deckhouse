import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { getGame } from "@/lib/games/registry";
import { TUTORIALS } from "@content/tutorials";
import type { GameId } from "@/lib/db/schema";

export default async function GameTutorialPage(props: PageProps<"/tutorials/[game]">) {
  const { game: gameId } = await props.params;
  const game = getGame(gameId);
  if (!game) notFound();

  const tutorial = TUTORIALS[gameId as GameId];

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-12">
      <h1 className="font-heading text-3xl font-bold">{game.name}</h1>

      {tutorial ? (
        <>
          <p className="mt-2 text-muted-foreground">{tutorial.summary}</p>

          <div className="mt-8 space-y-8">
            {tutorial.sections.map((section) => (
              <div key={section.heading}>
                <h2 className="mb-2 font-heading text-lg font-semibold">{section.heading}</h2>
                <ul className="list-inside list-disc space-y-1.5 text-sm text-muted-foreground">
                  {section.body.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-8 rounded-xl border border-border bg-secondary/40 p-5">
            <h2 className="mb-2 font-heading text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Quick reference
            </h2>
            <ul className="list-inside list-disc space-y-1 text-sm">
              {tutorial.quickReference.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>

          {game.status === "live" && (
            <Button className="mt-8 bg-brand-gradient text-white hover:opacity-90" asChild>
              <Link href={game.route}>Practice against AI →</Link>
            </Button>
          )}
        </>
      ) : (
        <div className="mt-10 rounded-xl border border-dashed border-border p-10 text-center">
          <p className="font-medium">Written tutorial coming soon</p>
          <p className="text-sm text-muted-foreground">
            {game.name} isn&apos;t playable yet, so the interactive tutorial hasn&apos;t been built.
          </p>
        </div>
      )}
    </div>
  );
}

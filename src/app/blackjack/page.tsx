import Link from "next/link";
import { redirect } from "next/navigation";
import { Users2, Plus } from "lucide-react";
import { getOrCreateProfile } from "@/lib/auth/current-user";
import { Button } from "@/components/ui/button";
import { CreateRoomDialog } from "@/components/lobby/create-room-dialog";
import { JoinByCode } from "@/components/lobby/join-by-code";
import { PracticeButton } from "./practice-button";

export default async function BlackjackHubPage() {
  const profile = await getOrCreateProfile();
  if (!profile) redirect("/sign-in?redirect_url=/blackjack");

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-6 px-4 py-16 text-center">
      <h1 className="font-heading text-3xl font-bold">Blackjack</h1>
      <p className="text-muted-foreground">
        Beat the dealer — hit, stand, double, or split. Dealer stands on soft 17.
      </p>

      <div className="flex w-full flex-col gap-3">
        <PracticeButton />
        <CreateRoomDialog
          game="blackjack"
          trigger={
            <Button size="lg" variant="outline">
              <Plus className="size-4" /> Create a table
            </Button>
          }
        />
        <Link href="/lobby?game=blackjack">
          <Button size="lg" variant="ghost" className="w-full">
            <Users2 className="size-4" /> Browse public tables
          </Button>
        </Link>
      </div>

      <div className="w-full border-t border-border pt-6">
        <p className="mb-2 text-sm text-muted-foreground">Have a room code?</p>
        <JoinByCode />
      </div>
    </div>
  );
}

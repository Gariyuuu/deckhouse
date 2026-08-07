import { redirect } from "next/navigation";
import { getOrCreateProfile } from "@/lib/auth/current-user";
import { PokerTableClient } from "@/components/games/poker/poker-table-client";
import { GameBackdrop } from "@/components/layout/game-backdrop";
import { resolvePersonalBackdropUrl } from "@/lib/themes/backdrop";

export default async function PokerRoomPage(props: PageProps<"/poker/[code]">) {
  const { code } = await props.params;
  const profile = await getOrCreateProfile();
  if (!profile) redirect(`/sign-in?redirect_url=/poker/${code}`);

  return (
    <GameBackdrop imageUrl={resolvePersonalBackdropUrl(profile)}>
      <PokerTableClient code={code.toUpperCase()} viewerId={profile.id} />
    </GameBackdrop>
  );
}

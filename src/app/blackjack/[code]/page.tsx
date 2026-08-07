import { redirect, notFound } from "next/navigation";
import { getOrCreateProfile } from "@/lib/auth/current-user";
import { getRoomByCode } from "@/lib/rooms/rooms";
import { BlackjackTableClient } from "@/components/games/blackjack/blackjack-table-client";
import { GameBackdrop } from "@/components/layout/game-backdrop";
import { resolvePersonalBackdropUrl } from "@/lib/themes/backdrop";

export default async function BlackjackRoomPage(props: PageProps<"/blackjack/[code]">) {
  const { code } = await props.params;
  const profile = await getOrCreateProfile();
  if (!profile) redirect(`/sign-in?redirect_url=/blackjack/${code}`);

  const room = await getRoomByCode(code);
  if (!room || room.game !== "blackjack") notFound();

  return (
    <GameBackdrop imageUrl={resolvePersonalBackdropUrl(profile)}>
      <BlackjackTableClient code={room.code} viewerId={profile.id} theme={room.theme} />
    </GameBackdrop>
  );
}

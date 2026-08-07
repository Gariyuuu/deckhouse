import { redirect } from "next/navigation";
import { getOrCreateProfile } from "@/lib/auth/current-user";
import { PokerTableClient } from "@/components/games/poker/poker-table-client";

export default async function PokerRoomPage(props: PageProps<"/poker/[code]">) {
  const { code } = await props.params;
  const profile = await getOrCreateProfile();
  if (!profile) redirect(`/sign-in?redirect_url=/poker/${code}`);

  return <PokerTableClient code={code.toUpperCase()} viewerId={profile.id} />;
}

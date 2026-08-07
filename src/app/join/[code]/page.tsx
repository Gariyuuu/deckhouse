import { notFound, redirect } from "next/navigation";
import { getRoomByCode } from "@/lib/rooms/rooms";

export default async function JoinByCodePage(props: PageProps<"/join/[code]">) {
  const { code } = await props.params;
  const room = await getRoomByCode(code);
  if (!room) notFound();
  redirect(`/${room.game}/${room.code}`);
}

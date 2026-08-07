export function roomChannelName(roomCode: string): string {
  return `room:${roomCode.toUpperCase()}`;
}

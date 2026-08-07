export function GameBackdrop({
  imageUrl,
  children,
}: {
  imageUrl: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex flex-1 flex-col">
      <div
        className="fixed inset-0 -z-20 bg-cover bg-center"
        style={{ backgroundImage: `url(${imageUrl})` }}
      />
      {/* Fixed dark tint (not theme-driven) so the artwork stays visible in both light and dark mode while keeping foreground text/cards legible. */}
      <div className="fixed inset-0 -z-10 bg-black/45" />
      {children}
    </div>
  );
}

import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Deckhouse — Your table. Your friends. Every game.";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "radial-gradient(circle at 30% 20%, #1a1e33 0%, #0f1220 60%)",
        }}
      >
        <div
          style={{
            fontSize: 100,
            fontWeight: 800,
            color: "#f5f5f7",
            display: "flex",
          }}
        >
          Deckhouse
        </div>
        <div style={{ marginTop: 24, fontSize: 34, color: "#9ca3af", display: "flex" }}>
          Your table. Your friends. Every game.
        </div>
      </div>
    ),
    { ...size },
  );
}

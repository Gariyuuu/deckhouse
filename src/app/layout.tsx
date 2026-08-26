import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Space_Grotesk } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { shadcn } from "@clerk/ui/themes";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { MotionSettingsProvider } from "@/components/providers/motion-settings-provider";
import { Navbar } from "@/components/layout/navbar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { getOrCreateProfile, getReducedMotionSetting } from "@/lib/auth/current-user";
import { resolvePersonalBackdropUrl } from "@/lib/themes/backdrop";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://deckhouse-three.vercel.app";
const TITLE = "Deckhouse — Your table. Your friends. Every game.";
const DESCRIPTION =
  "A social multiplayer card game hub — Texas Hold'em, Blackjack, Baccarat, Dou Dizhu, and Old Maid. Play with friends or AI, no real money involved.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: TITLE,
    template: "%s · Deckhouse",
  },
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Deckhouse",
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
  icons: {
    icon: "/favicon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0f1220" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1220" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const profile = await getOrCreateProfile();
  const backdropUrl = profile ? resolvePersonalBackdropUrl(profile) : null;
  const reducedMotionSetting = profile ? await getReducedMotionSetting(profile.id) : false;

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body
        className="min-h-full flex flex-col bg-background text-foreground"
        style={
          backdropUrl
            ? {
                backgroundImage: `url(${backdropUrl})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
                backgroundAttachment: "fixed",
              }
            : undefined
        }
      >
        {/* Legibility tint over the personal backdrop — fixed, not theme-driven, so it reads in both light and dark mode. */}
        {backdropUrl && <div className="fixed inset-0 -z-10 bg-black/45" />}
        <ClerkProvider appearance={{ theme: shadcn }}>
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem
            disableTransitionOnChange
          >
            <MotionSettingsProvider reducedMotionSetting={reducedMotionSetting}>
              <TooltipProvider>
                <Navbar />
                <main className="flex flex-1 flex-col pb-16 md:pb-0">{children}</main>
                <MobileNav />
                <Toaster />
              </TooltipProvider>
            </MotionSettingsProvider>
          </ThemeProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}

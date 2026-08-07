import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/layout/logo";
import { NavLinks } from "@/components/layout/nav-links";
import { CoinBadge } from "@/components/layout/coin-badge";
import { FriendsPanel } from "@/components/social/friends-panel";
import { NotificationsDropdown } from "@/components/social/notifications-dropdown";
import { getOrCreateProfile } from "@/lib/auth/current-user";

export async function Navbar() {
  const profile = await getOrCreateProfile();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur supports-backdrop-blur:bg-background/60">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4">
        <div className="flex items-center gap-6">
          <Link href="/" className="shrink-0">
            <Logo />
          </Link>
          <NavLinks className="hidden lg:flex" />
        </div>

        <div className="flex items-center gap-2">
          {profile ? (
            <>
              <FriendsPanel />
              <NotificationsDropdown />
              <CoinBadge tokens={profile.tokens} className="hidden sm:flex" />
              <UserButton userProfileMode="navigation" userProfileUrl={`/profile/${profile.username}`} />
            </>
          ) : (
            <>
              <Button variant="ghost" asChild>
                <Link href="/sign-in">Log in</Link>
              </Button>
              <Button asChild className="bg-brand-gradient text-white hover:opacity-90">
                <Link href="/sign-up">Sign up free</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

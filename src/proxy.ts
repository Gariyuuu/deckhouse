import { clerkMiddleware } from "@clerk/nextjs/server";

// Auth is enforced per-resource, not by path-matching here — every protected
// page calls getOrCreateProfile()+redirect, and every protected API route
// calls requireProfile() (which throws if unauthenticated). This still needs
// to run on every request so auth() has session context available downstream.
export default clerkMiddleware();

export const config = {
  matcher: [
    "/((?!_next|.*\\..*).*)",
    "/(api|trpc)(.*)",
  ],
};

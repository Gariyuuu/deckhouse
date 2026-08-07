import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      className={cn("size-8", className)}
      aria-hidden
    >
      <defs>
        <linearGradient id="dh-grad" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="55%" stopColor="#6D8CF0" />
          <stop offset="100%" stopColor="#42D9E8" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="26" fill="url(#dh-grad)" />
      <path
        d="M50 16 C32 34 14 48 14 66 C14 79 24.5 87 36 87 C42 87 46.5 84.7 49.5 80.8 C47.8 91 42 96 32 98.5 L68 98.5 C58 96 52.2 91 50.5 80.8 C53.5 84.7 58 87 64 87 C75.5 87 86 79 86 66 C86 48 68 34 50 16 Z"
        fill="white"
        fillOpacity={0.96}
      />
    </svg>
  );
}

export function Logo({ className, iconClassName }: { className?: string; iconClassName?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-heading font-semibold tracking-tight", className)}>
      <LogoMark className={iconClassName} />
      <span className="text-lg">Deckhouse</span>
    </span>
  );
}

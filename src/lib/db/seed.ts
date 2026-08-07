import "dotenv/config";
import { db } from "@/lib/db/client";
import { achievements, cosmetics } from "@/lib/db/schema";
import { TABLE_THEMES } from "@/lib/themes/table-themes";

const ACHIEVEMENTS = [
  { id: "first-hand", name: "First Hand", description: "Play your first hand of Poker.", game: "poker" as const, icon: "spade", xpReward: 25 },
  { id: "pocket-rockets", name: "Pocket Rockets", description: "Win a hand with pocket Aces.", game: "poker" as const, icon: "trophy", xpReward: 50 },
  { id: "straight-shooter", name: "Straight Shooter", description: "Win a hand with a Straight.", game: "poker" as const, icon: "target", xpReward: 40 },
  { id: "royal-treatment", name: "Royal Treatment", description: "Win a hand with a Royal Flush.", game: "poker" as const, icon: "crown", xpReward: 200 },
  { id: "blackjack-bang", name: "Blackjack!", description: "Get a natural Blackjack.", game: "blackjack" as const, icon: "zap", xpReward: 30 },
  { id: "landlord-king", name: "Landlord King", description: "Win 10 games as Landlord in Dou Dizhu.", game: "doudizhu" as const, icon: "crown", xpReward: 75 },
  { id: "bomb-squad", name: "Bomb Squad", description: "Win a Dou Dizhu round by playing the Rocket.", game: "doudizhu" as const, icon: "bomb", xpReward: 60 },
  { id: "old-maid-escape-artist", name: "Old Maid Escape Artist", description: "Win an Old Maid game without ever holding the Old Maid.", game: "old-maid" as const, icon: "smile", xpReward: 35 },
  { id: "hundred-games", name: "100 Games Played", description: "Play 100 games across any table.", game: undefined, icon: "trophy", xpReward: 100 },
  { id: "friend-group", name: "Friend Group", description: "Add 5 friends.", game: undefined, icon: "users", xpReward: 20 },
  { id: "comeback-king", name: "Comeback King", description: "Win a Poker hand after being down to your last 10% of chips.", game: "poker" as const, icon: "flame", xpReward: 80 },
];

const COSMETICS = [
  { id: "card-back-classic", name: "Classic Blue", type: "card-back", rarity: "common", unlockMethod: "starter", cost: 0 },
  { id: "card-back-galaxy", name: "Galaxy Foil", type: "card-back", rarity: "rare", unlockMethod: "tokens", cost: 400 },
  { id: "frame-none", name: "No Frame", type: "profile-frame", rarity: "common", unlockMethod: "starter", cost: 0 },
  { id: "frame-gold-leaf", name: "Gold Leaf", type: "profile-frame", rarity: "epic", unlockMethod: "achievement", cost: 0 },
  { id: "chip-style-classic", name: "Classic Chips", type: "chip-style", rarity: "common", unlockMethod: "starter", cost: 0 },
  { id: "victory-confetti", name: "Confetti Burst", type: "victory-animation", rarity: "rare", unlockMethod: "tokens", cost: 250 },
  { id: "reaction-pack-classic", name: "Classic Reactions", type: "reaction-pack", rarity: "common", unlockMethod: "starter", cost: 0 },
  ...TABLE_THEMES.map((t) => ({
    id: `table-theme-${t.id}`,
    name: t.name,
    type: "table-theme",
    rarity: t.id === "classic-green" ? "common" : "rare",
    unlockMethod: t.id === "classic-green" ? "starter" : "tokens",
    cost: t.id === "classic-green" ? 0 : 150,
  })),
];

async function seed() {
  console.log(`Seeding ${ACHIEVEMENTS.length} achievements…`);
  for (const a of ACHIEVEMENTS) {
    await db.insert(achievements).values(a).onConflictDoUpdate({ target: achievements.id, set: a });
  }

  console.log(`Seeding ${COSMETICS.length} cosmetics…`);
  for (const c of COSMETICS) {
    await db.insert(cosmetics).values(c).onConflictDoUpdate({ target: cosmetics.id, set: c });
  }

  console.log("Done.");
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});

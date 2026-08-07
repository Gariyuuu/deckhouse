export interface AiPersona {
  id: string;
  name: string;
  description: string;
  preferredGame: string;
  difficulty: "Easy" | "Normal" | "Hard";
  /** 0 = folds almost everything, 1 = plays nearly every hand. */
  tightness: number;
  /** 0 = calls/checks whenever possible, 1 = bets/raises whenever justified. */
  aggression: number;
  /** 0 = never bluffs, 1 = bluffs often. */
  bluffFrequency: number;
  lines: string[];
}

export const AI_PERSONAS: AiPersona[] = [
  {
    id: "ace",
    name: "Ace",
    description: "A poker specialist who plays it straight and punishes mistakes.",
    preferredGame: "poker",
    difficulty: "Hard",
    tightness: 0.7,
    aggression: 0.65,
    bluffFrequency: 0.12,
    lines: ["Nice move.", "I saw that coming.", "Let's see what you've got."],
  },
  {
    id: "mika",
    name: "Mika",
    description: "Balanced and friendly — plays solid fundamentals at every table.",
    preferredGame: "any",
    difficulty: "Normal",
    tightness: 0.55,
    aggression: 0.5,
    bluffFrequency: 0.15,
    lines: ["Good game!", "This is fun.", "Your turn!"],
  },
  {
    id: "jun",
    name: "Jun",
    description: "Dou Dizhu specialist with a sharp memory for what's left in the deck.",
    preferredGame: "doudizhu",
    difficulty: "Hard",
    tightness: 0.6,
    aggression: 0.55,
    bluffFrequency: 0.1,
    lines: ["Bold.", "Not this time.", "GG."],
  },
  {
    id: "luna",
    name: "Luna",
    description: "A risk-taker who loves to push the action.",
    preferredGame: "poker",
    difficulty: "Normal",
    tightness: 0.3,
    aggression: 0.8,
    bluffFrequency: 0.35,
    lines: ["Let's gamble.", "Ooh, spicy.", "One more?"],
  },
  {
    id: "cipher",
    name: "Cipher",
    description: "Analytical and hard to read — plays close to optimal.",
    preferredGame: "poker",
    difficulty: "Hard",
    tightness: 0.62,
    aggression: 0.58,
    bluffFrequency: 0.2,
    lines: ["Interesting line.", "Calculated.", "As expected."],
  },
  {
    id: "rex",
    name: "Rex",
    description: "Very aggressive — comes out swinging every hand.",
    preferredGame: "poker",
    difficulty: "Normal",
    tightness: 0.25,
    aggression: 0.9,
    bluffFrequency: 0.4,
    lines: ["Bring it.", "All day.", "Too easy."],
  },
  {
    id: "the-rock",
    name: "The Rock",
    description: "Extremely tight — only plays premium hands, but plays them hard.",
    preferredGame: "poker",
    difficulty: "Hard",
    tightness: 0.85,
    aggression: 0.7,
    bluffFrequency: 0.03,
    lines: ["Patience.", "Worth the wait.", "Solid."],
  },
  {
    id: "the-professor",
    name: "The Professor",
    description: "Textbook-balanced strategy across every street.",
    preferredGame: "poker",
    difficulty: "Hard",
    tightness: 0.5,
    aggression: 0.5,
    bluffFrequency: 0.18,
    lines: ["By the numbers.", "Textbook.", "Well played."],
  },
  {
    id: "wildcard",
    name: "Wildcard",
    description: "Unpredictable — nobody knows what Wildcard will do next.",
    preferredGame: "poker",
    difficulty: "Normal",
    tightness: 0.4,
    aggression: 0.6,
    bluffFrequency: 0.45,
    lines: ["Why not?", "Chaos.", "Guess again."],
  },
  {
    id: "penny",
    name: "Penny",
    description: "Casual and cheerful — great for a relaxed first game.",
    preferredGame: "old-maid",
    difficulty: "Easy",
    tightness: 0.5,
    aggression: 0.4,
    bluffFrequency: 0.1,
    lines: ["Haha, oops!", "So close!", "Your move :)"],
  },
];

export function getPersona(id: string): AiPersona {
  return AI_PERSONAS.find((p) => p.id === id) ?? AI_PERSONAS[1];
}

export function randomPersonas(count: number): AiPersona[] {
  const pool = [...AI_PERSONAS];
  const picked: AiPersona[] = [];
  for (let i = 0; i < count && pool.length > 0; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    picked.push(pool.splice(idx, 1)[0]);
  }
  return picked;
}

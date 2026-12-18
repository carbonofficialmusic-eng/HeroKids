export type MinigameId =
  | "was-fehlt"
  | "reihe-weiter"
  | "genau-genug"
  | "sortier-express"
  | "leuchtfolge"
  | "spiegelbild"
  | "helden-memory"
  | "finde-den-fehler"
  | "weg-zum-schatz"
  | "ring-turm"
  | "helden-sudoku"
  | "zahlen-bruecke";

export type MinigameDifficulty = "easy" | "medium" | "hard";

export type MinigameAccent =
  | "sky"
  | "amber"
  | "emerald"
  | "violet"
  | "rose"
  | "indigo"
  | "teal"
  | "orange";

export interface MinigameDefinition {
  id: MinigameId;
  order: number;
  unlockStars: number;
  titleKey: string;
  subtitleKey: string;
  badgeKey: string;
  defaultTitle: string;
  defaultSubtitle: string;
  defaultBadge: string;
  gradient: string;
  accentColor: MinigameAccent;
}

/**
 * Unlock schedule for 12 games alternating every 2 stars with the 12 Legacy Heroes (4, 8, …, 48):
 * 2, 6, 10, 14, 18, 22, 26, 30, 34, 38, 42, 46.
 */
export const MINIGAME_UNLOCK_THRESHOLDS = [2, 6, 10, 14, 18, 22, 26, 30, 34, 38, 42, 46] as const;

export function getMinigameUnlockThreshold(zeroBasedIndex: number): number {
  if (zeroBasedIndex >= 0 && zeroBasedIndex < MINIGAME_UNLOCK_THRESHOLDS.length) {
    return MINIGAME_UNLOCK_THRESHOLDS[zeroBasedIndex];
  }
  return 46;
}

export const MINIGAMES_CATALOG: MinigameDefinition[] = [
  {
    id: "was-fehlt",
    order: 0,
    unlockStars: getMinigameUnlockThreshold(0), // 1 star
    titleKey: "minigames.games.wasFehlt.title",
    subtitleKey: "minigames.games.wasFehlt.subtitle",
    badgeKey: "minigames.games.wasFehlt.badge",
    defaultTitle: "Was fehlt?",
    defaultSubtitle: "Merke dir die Helden und finde heraus, wer verschwunden ist.",
    defaultBadge: "Visuelles Gedächtnis",
    gradient: "from-sky-500 to-cyan-500",
    accentColor: "sky",
  },
  {
    id: "reihe-weiter",
    order: 1,
    unlockStars: getMinigameUnlockThreshold(1), // 4 stars
    titleKey: "minigames.games.reiheWeiter.title",
    subtitleKey: "minigames.games.reiheWeiter.subtitle",
    badgeKey: "minigames.games.reiheWeiter.badge",
    defaultTitle: "Mach die Reihe weiter",
    defaultSubtitle: "Erkenne das Muster aus Farben und Formen und ergänze die Lücke.",
    defaultBadge: "Muster erkennen",
    gradient: "from-amber-400 to-orange-500",
    accentColor: "amber",
  },
  {
    id: "genau-genug",
    order: 2,
    unlockStars: getMinigameUnlockThreshold(2), // 7 stars
    titleKey: "minigames.games.genauGenug.title",
    subtitleKey: "minigames.games.genauGenug.subtitle",
    badgeKey: "minigames.games.genauGenug.badge",
    defaultTitle: "Genau genug",
    defaultSubtitle: "Wähle zwei Karten, die zusammen genau die Zielzahl ergeben.",
    defaultBadge: "Mengen & Rechnen",
    gradient: "from-emerald-500 to-teal-500",
    accentColor: "emerald",
  },
  {
    id: "sortier-express",
    order: 3,
    unlockStars: getMinigameUnlockThreshold(3), // 10 stars
    titleKey: "minigames.games.sortierExpress.title",
    subtitleKey: "minigames.games.sortierExpress.subtitle",
    badgeKey: "minigames.games.sortierExpress.badge",
    defaultTitle: "Sortier-Express",
    defaultSubtitle: "Sortiere jede Karte blitzschnell in den richtigen Korb.",
    defaultBadge: "Kategorisieren",
    gradient: "from-violet-500 to-purple-600",
    accentColor: "violet",
  },
  {
    id: "leuchtfolge",
    order: 4,
    unlockStars: getMinigameUnlockThreshold(4), // 13 stars
    titleKey: "minigames.games.leuchtfolge.title",
    subtitleKey: "minigames.games.leuchtfolge.subtitle",
    badgeKey: "minigames.games.leuchtfolge.badge",
    defaultTitle: "Leuchtfolge merken",
    defaultSubtitle: "Sieh genau hin und tippe die leuchtende Reihenfolge nach.",
    defaultBadge: "Merkfolge",
    gradient: "from-rose-500 to-pink-500",
    accentColor: "rose",
  },
  {
    id: "spiegelbild",
    order: 5,
    unlockStars: getMinigameUnlockThreshold(5), // 16 stars
    titleKey: "minigames.games.spiegelbild.title",
    subtitleKey: "minigames.games.spiegelbild.subtitle",
    badgeKey: "minigames.games.spiegelbild.badge",
    defaultTitle: "Spiegelbild",
    defaultSubtitle: "Spiegele das bunte Kachelmuster exakt auf die andere Seite.",
    defaultBadge: "Symmetrie",
    gradient: "from-indigo-500 to-blue-600",
    accentColor: "indigo",
  },
  {
    id: "helden-memory",
    order: 6,
    unlockStars: getMinigameUnlockThreshold(6), // 19 stars
    titleKey: "minigames.games.heldenMemory.title",
    subtitleKey: "minigames.games.heldenMemory.subtitle",
    badgeKey: "minigames.games.heldenMemory.badge",
    defaultTitle: "Helden-Memory",
    defaultSubtitle: "Decke Karten auf und finde alle passenden Helden-Paare.",
    defaultBadge: "Paare finden",
    gradient: "from-teal-500 to-cyan-600",
    accentColor: "teal",
  },
  {
    id: "finde-den-fehler",
    order: 7,
    unlockStars: getMinigameUnlockThreshold(7), // 22 stars
    titleKey: "minigames.games.findeDenFehler.title",
    subtitleKey: "minigames.games.findeDenFehler.subtitle",
    badgeKey: "minigames.games.findeDenFehler.badge",
    defaultTitle: "Finde den Fehler",
    defaultSubtitle: "Vergleiche beide Felder und tippe alle Unterschiede an.",
    defaultBadge: "Genau hinsehen",
    gradient: "from-orange-500 to-red-500",
    accentColor: "orange",
  },
  {
    id: "weg-zum-schatz",
    order: 8,
    unlockStars: getMinigameUnlockThreshold(8), // 25 stars
    titleKey: "minigames.games.wegZumSchatz.title",
    subtitleKey: "minigames.games.wegZumSchatz.subtitle",
    badgeKey: "minigames.games.wegZumSchatz.badge",
    defaultTitle: "Weg zum Schatz",
    defaultSubtitle: "Plane den Weg mit Pfeilen und führe deinen Helden zum Schatz.",
    defaultBadge: "Vorausdenken",
    gradient: "from-cyan-500 to-blue-600",
    accentColor: "sky",
  },
  {
    id: "ring-turm",
    order: 9,
    unlockStars: getMinigameUnlockThreshold(9), // 38 stars
    titleKey: "minigames.games.ringTurm.title",
    subtitleKey: "minigames.games.ringTurm.subtitle",
    badgeKey: "minigames.games.ringTurm.badge",
    defaultTitle: "Ring-Turm",
    defaultSubtitle: "Stapele alle bunten Ringe auf den Ziel-Stab – nur Klein auf Groß!",
    defaultBadge: "Logik-Turm",
    gradient: "from-amber-500 to-yellow-500",
    accentColor: "amber",
  },
  {
    id: "helden-sudoku",
    order: 10,
    unlockStars: getMinigameUnlockThreshold(10), // 43 stars
    titleKey: "minigames.games.heldenSudoku.title",
    subtitleKey: "minigames.games.heldenSudoku.subtitle",
    badgeKey: "minigames.games.heldenSudoku.badge",
    defaultTitle: "Helden-Sudoku",
    defaultSubtitle: "Setze jedes Symbol genau einmal in jede Reihe, Spalte und Box.",
    defaultBadge: "Logik-Rätsel",
    gradient: "from-indigo-500 to-violet-600",
    accentColor: "indigo",
  },
  {
    id: "zahlen-bruecke",
    order: 11,
    unlockStars: getMinigameUnlockThreshold(11), // 48 stars (Finale)
    titleKey: "minigames.games.zahlenBruecke.title",
    subtitleKey: "minigames.games.zahlenBruecke.subtitle",
    badgeKey: "minigames.games.zahlenBruecke.badge",
    defaultTitle: "Zahlen-Brücke",
    defaultSubtitle: "Kombiniere Zahlensteine und baue die Brücke exakt bis zur Zielzahl.",
    defaultBadge: "Rechen-Finale",
    gradient: "from-emerald-500 to-cyan-500",
    accentColor: "emerald",
  },
];

export function isMinigameUnlocked(starsFound: number, unlockStars: number): boolean {
  return Math.max(0, starsFound) >= unlockStars;
}

/**
 * Progressive mystery-card reveal tiers (4 balanced tiers of 3 games):
 * - Games 1-3 (order 0..2): always revealed (0 stars).
 * - Games 4-6 (order 3..5): revealed once Games 1-3 are unlocked (8 stars).
 * - Games 7-9 (order 6..8): revealed once Games 4-6 are unlocked (20 stars).
 * - Games 10-12 (order 9..11): revealed once Games 7-9 are unlocked (33 stars).
 */
export function getMinigameRevealStars(order: number): number {
  if (order < 3) return 0;
  if (order < 6) return getMinigameUnlockThreshold(2); // 10 stars
  if (order < 9) return getMinigameUnlockThreshold(5); // 22 stars
  return getMinigameUnlockThreshold(8); // 34 stars
}

export function isMinigameRevealed(order: number, starsFound: number): boolean {
  return Math.max(0, starsFound) >= getMinigameRevealStars(order);
}

export function getUnlockedMinigames<T extends { unlockStars: number }>(
  games: readonly T[],
  starsFound: number,
): T[] {
  return games.filter((g) => isMinigameUnlocked(starsFound, g.unlockStars));
}

export function getNextLockedMinigame<T extends { unlockStars: number }>(
  games: readonly T[],
  starsFound: number,
): { game: T; starsRemaining: number } | null {
  const locked = games.find((g) => !isMinigameUnlocked(starsFound, g.unlockStars));
  if (!locked) return null;
  return {
    game: locked,
    starsRemaining: Math.max(1, locked.unlockStars - Math.max(0, starsFound)),
  };
}

/**
 * Adaptive 3-slot Kinderboard preview rule:
 * - Always returns at most 3 games so the dashboard stays compact even with 10 games.
 * - While locked games exist: shows the 2 most recently unlocked games + the next locked game
 *   (or if fewer than 2 are unlocked, all unlocked + next locked games up to 3).
 * - When all available games are unlocked: shows all 3 in MVP (<= 3 games) or the 3 most
 *   recently played games once more than 3 games exist.
 */
export function getDashboardMinigamePreviewSlots<T extends { id: string; unlockStars: number }>(
  games: readonly T[],
  starsFound: number,
  recentlyPlayedIds: readonly string[] = [],
): T[] {
  if (games.length <= 3) return [...games];

  const unlocked = games.filter((g) => isMinigameUnlocked(starsFound, g.unlockStars));
  const locked = games.filter((g) => !isMinigameUnlocked(starsFound, g.unlockStars));

  if (locked.length > 0) {
    if (unlocked.length >= 2) {
      return [...unlocked.slice(-2), locked[0]];
    }
    return [...unlocked, ...locked.slice(0, 3 - unlocked.length)];
  }

  // All available games unlocked (> 3 games): prioritize 3 most recently played
  const byId = new Map(games.map((g) => [g.id, g]));
  const picked: T[] = [];
  for (const id of recentlyPlayedIds) {
    const match = byId.get(id);
    if (match && !picked.some((p) => p.id === match.id)) {
      picked.push(match);
    }
    if (picked.length === 3) return picked;
  }
  for (let i = unlocked.length - 1; i >= 0 && picked.length < 3; i--) {
    if (!picked.some((p) => p.id === unlocked[i].id)) {
      picked.push(unlocked[i]);
    }
  }
  return picked;
}

const RECENT_KEY_PREFIX = "lc_minigames_recent_";
const SEEN_KEY_PREFIX = "lc_minigames_seen_count_";

export function getRecentlyPlayedMinigames(memberId?: string | null): string[] {
  if (!memberId) return [];
  try {
    const raw = localStorage.getItem(`${RECENT_KEY_PREFIX}${memberId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function recordRecentlyPlayedMinigame(memberId: string | null | undefined, gameId: string): void {
  if (!memberId) return;
  try {
    const prev = getRecentlyPlayedMinigames(memberId).filter((id) => id !== gameId);
    localStorage.setItem(`${RECENT_KEY_PREFIX}${memberId}`, JSON.stringify([gameId, ...prev].slice(0, 10)));
  } catch {
    // ignore storage errors
  }
}

export function getSeenUnlockedMinigameCount(memberId?: string | null): number {
  if (!memberId) return 0;
  try {
    const raw = localStorage.getItem(`${SEEN_KEY_PREFIX}${memberId}`);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

export function markMinigamesSeen(memberId: string | null | undefined, unlockedCount: number): void {
  if (!memberId) return;
  try {
    localStorage.setItem(`${SEEN_KEY_PREFIX}${memberId}`, String(Math.max(0, unlockedCount)));
  } catch {
    // ignore storage errors
  }
}

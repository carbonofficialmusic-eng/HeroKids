// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  MINIGAMES_CATALOG,
  getDashboardMinigamePreviewSlots,
  getMinigameRevealStars,
  getMinigameUnlockThreshold,
  getNextLockedMinigame,
  getUnlockedMinigames,
  isMinigameRevealed,
  isMinigameUnlocked,
} from "../lib/minigames-config";
import { MinigamesDashboardBox, MinigamesHeaderPill } from "../components/minigames/MinigamesDashboardBox";
import { GameGenauGenug } from "../components/minigames/GameGenauGenug";
import { generateWasFehltRounds } from "../components/minigames/GameWasFehlt";
import { generatePatternRounds } from "../components/minigames/GameMachDieReiheWeiter";
import { GameSortierExpress } from "../components/minigames/GameSortierExpress";
import { GameLeuchtfolge } from "../components/minigames/GameLeuchtfolge";
import { GameSpiegelbild } from "../components/minigames/GameSpiegelbild";
import { GameHeldenMemory, buildMemoryDeck } from "../components/minigames/GameHeldenMemory";
import { GameFindeDenFehler } from "../components/minigames/GameFindeDenFehler";
import { GameWegZumSchatz } from "../components/minigames/GameWegZumSchatz";
import { GameFarbVerbindung, buildFlowPuzzles } from "../components/minigames/GameFarbVerbindung";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (_key: string, opts?: string | { defaultValue?: string }) =>
      typeof opts === "string" ? opts : opts?.defaultValue ?? _key,
  }),
}));

vi.mock("canvas-confetti", () => ({
  default: vi.fn(),
}));

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("minigames full 10-game catalog & adaptive 3-slot dashboard box", () => {
  it("contains all 10 games with unlock thresholds 1, 4, 7, ..., 28", () => {
    expect(MINIGAMES_CATALOG).toHaveLength(10);
    expect(MINIGAMES_CATALOG.map((g) => g.unlockStars)).toEqual([
      1, 4, 7, 10, 13, 16, 19, 22, 25, 28,
    ]);
    expect(Array.from({ length: 10 }, (_, i) => getMinigameUnlockThreshold(i))).toEqual([
      1, 4, 7, 10, 13, 16, 19, 22, 25, 28,
    ]);
    expect(isMinigameUnlocked(0, 1)).toBe(false);
    expect(isMinigameUnlocked(1, 1)).toBe(true);
    expect(getUnlockedMinigames(MINIGAMES_CATALOG, 13).map((g) => g.id)).toEqual([
      "was-fehlt",
      "reihe-weiter",
      "genau-genug",
      "sortier-express",
      "leuchtfolge",
    ]);
    expect(getNextLockedMinigame(MINIGAMES_CATALOG, 13)).toEqual({
      game: MINIGAMES_CATALOG[5],
      starsRemaining: 3,
    });
  });

  it("reveals games progressively in 3 tiers: 1-3 always, 4-6 at 7 stars, 7-10 at 16 stars", () => {
    // Games 1-3 (order 0..2) always revealed
    expect([0, 1, 2].map((o) => getMinigameRevealStars(o))).toEqual([0, 0, 0]);
    expect([0, 1, 2].every((o) => isMinigameRevealed(o, 0))).toBe(true);

    // Games 4-6 (order 3..5) hidden until 7 stars (Games 1-3 unlocked)
    expect([3, 4, 5].map((o) => getMinigameRevealStars(o))).toEqual([7, 7, 7]);
    expect([3, 4, 5].every((o) => !isMinigameRevealed(o, 6))).toBe(true);
    expect([3, 4, 5].every((o) => isMinigameRevealed(o, 7))).toBe(true);

    // Games 7-10 (order 6..9) hidden until 16 stars (Games 4-6 unlocked)
    expect([6, 7, 8, 9].map((o) => getMinigameRevealStars(o))).toEqual([16, 16, 16, 16]);
    expect([6, 7, 8, 9].every((o) => !isMinigameRevealed(o, 15))).toBe(true);
    expect([6, 7, 8, 9].every((o) => isMinigameRevealed(o, 16))).toBe(true);
  });

  it("keeps the Kinderboard box at 3 slots and shifts forward as 10 games unlock", () => {
    // 0 stars -> games 1, 2, 3
    expect(getDashboardMinigamePreviewSlots(MINIGAMES_CATALOG, 0).map((g) => g.id)).toEqual([
      "was-fehlt",
      "reihe-weiter",
      "genau-genug",
    ]);

    // 10 stars (4 unlocked) -> last 2 unlocked (genau-genug, sortier-express) + next locked (leuchtfolge)
    expect(getDashboardMinigamePreviewSlots(MINIGAMES_CATALOG, 10).map((g) => g.id)).toEqual([
      "genau-genug",
      "sortier-express",
      "leuchtfolge",
    ]);

    // 28 stars (all 10 unlocked) -> 3 most recently played games
    expect(
      getDashboardMinigamePreviewSlots(MINIGAMES_CATALOG, 28, [
        "weg-zum-schatz",
        "spiegelbild",
        "farb-verbindung",
        "was-fehlt",
      ]).map((g) => g.id),
    ).toEqual(["weg-zum-schatz", "spiegelbild", "farb-verbindung"]);
  });

  it("renders the Kinderboard header pill and 3-slot box with 10-game progress", () => {
    render(
      <>
        <MinigamesHeaderPill memberId="kid-1" starsFound={10} />
        <MinigamesDashboardBox memberId="kid-1" starsFound={10} />
      </>,
    );

    expect(screen.getByTestId("link-minigames-header-pill").textContent).toContain("4/10");
    expect(screen.getByTestId("link-minigames-header-pill").textContent).not.toContain("Spiele");
    expect(screen.getByTestId("badge-minigames-new")).toBeTruthy();
    expect(screen.getByTestId("card-minigames-dashboard-box").textContent).toContain("4 von 10 Spielen frei");
    expect(screen.getByTestId("minigame-preview-slot-genau-genug")).toBeTruthy();
    expect(screen.getByTestId("minigame-preview-slot-sortier-express")).toBeTruthy();
    expect(screen.getByTestId("minigame-preview-slot-leuchtfolge")).toBeTruthy();
  });

  it("renders GameGenauGenug and all 7 Phase 2 & 3 games with 3 difficulty levels", () => {
    const games = [
      GameGenauGenug,
      GameSortierExpress,
      GameLeuchtfolge,
      GameSpiegelbild,
      GameHeldenMemory,
      GameFindeDenFehler,
      GameWegZumSchatz,
      GameFarbVerbindung,
    ];

    for (const GameComp of games) {
      const onBack = vi.fn();
      render(<GameComp onBack={onBack} />);
      expect(screen.getByTestId("button-minigame-level-easy")).toBeTruthy();
      expect(screen.getByTestId("button-minigame-level-medium")).toBeTruthy();
      expect(screen.getByTestId("button-minigame-level-hard")).toBeTruthy();
      fireEvent.click(screen.getByTestId("button-minigame-back"));
      expect(onBack).toHaveBeenCalledTimes(1);
      cleanup();
    }
  });

  it("builds valid decks for GameHeldenMemory and 5 puzzles per level for GameFarbVerbindung", () => {
    expect(buildMemoryDeck("easy")).toHaveLength(6);
    expect(buildMemoryDeck("medium")).toHaveLength(12);
    expect(buildMemoryDeck("hard")).toHaveLength(16);

    for (const lvl of ["easy", "medium", "hard"] as const) {
      const puzzles = buildFlowPuzzles(lvl);
      expect(puzzles).toHaveLength(5);
      for (const p of puzzles) {
        const seen = new Set<string>();
        for (const pair of p.pairs) {
          seen.add(`${pair.start.r}-${pair.start.c}`);
          seen.add(`${pair.end.r}-${pair.end.c}`);
        }
        // All endpoints must occupy distinct cells
        expect(seen.size).toBe(p.pairs.length * 2);
      }
    }
  });

  it("prevents pure elimination in GameWasFehlt across easy, medium, and hard", () => {
    const easy = generateWasFehltRounds("easy", 5);
    for (const r of easy) {
      const remainingIds = new Set(r.remaining.map((h) => h.id));
      const shownIds = new Set(r.shown.map((h) => h.id));
      expect(r.options).toHaveLength(3);
      expect(r.options.filter((o) => !shownIds.has(o.id))).toHaveLength(1);
      expect(r.options.filter((o) => remainingIds.has(o.id))).toHaveLength(1);
    }

    const medium = generateWasFehltRounds("medium", 5);
    for (const r of medium) {
      const remainingIds = new Set(r.remaining.map((h) => h.id));
      const shownIds = new Set(r.shown.map((h) => h.id));
      expect(r.options).toHaveLength(4);
      expect(r.options.filter((o) => !shownIds.has(o.id))).toHaveLength(2);
      expect(r.options.filter((o) => remainingIds.has(o.id))).toHaveLength(1);
    }

    const hard = generateWasFehltRounds("hard", 5);
    for (const r of hard) {
      const remainingIds = new Set(r.remaining.map((h) => h.id));
      const shownIds = new Set(r.shown.map((h) => h.id));
      expect(r.options).toHaveLength(4);
      // Hard: ONLY the missing hero + 3 completely unseen heroes (0 overlap with remaining!)
      expect(r.options.filter((o) => !shownIds.has(o.id))).toHaveLength(3);
      expect(r.options.filter((o) => remainingIds.has(o.id))).toHaveLength(0);
    }
  });

  it("scales GameMachDieReiheWeiter: medium uses shape+color and hard adds size with 4 options", () => {
    const medium = generatePatternRounds("medium", 5);
    for (const r of medium) {
      expect(r.seq).toHaveLength(5);
      expect(r.options).toHaveLength(3);
      expect(r.seq[0].shape).toBe(r.seq[2].shape);
      expect(r.seq[0].color).toBe(r.seq[3].color);
    }

    const hard = generatePatternRounds("hard", 5);
    for (const r of hard) {
      expect(r.seq).toHaveLength(5);
      expect(r.options).toHaveLength(4);
      expect(r.answer.scale).toBeTruthy();
      expect(new Set(r.options.map((o) => o.scale)).size).toBe(2);
    }
  });
});

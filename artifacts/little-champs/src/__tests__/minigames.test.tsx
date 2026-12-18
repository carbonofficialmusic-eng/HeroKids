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
import { MinigameCoverCard } from "../components/minigames/MinigameCoverCard";
import { GameGenauGenug } from "../components/minigames/GameGenauGenug";
import { generateWasFehltRounds } from "../components/minigames/GameWasFehlt";
import { generatePatternRounds } from "../components/minigames/GameMachDieReiheWeiter";
import { GameSortierExpress } from "../components/minigames/GameSortierExpress";
import { GameLeuchtfolge } from "../components/minigames/GameLeuchtfolge";
import { GameSpiegelbild } from "../components/minigames/GameSpiegelbild";
import { GameHeldenMemory, buildMemoryDeck } from "../components/minigames/GameHeldenMemory";
import { GameFindeDenFehler } from "../components/minigames/GameFindeDenFehler";
import { GameWegZumSchatz } from "../components/minigames/GameWegZumSchatz";
import {
  GameRingTurm,
  canPlaceRing,
  createInitialPegs,
  isTowerSolved,
} from "../components/minigames/GameRingTurm";
import {
  GameHeldenSudoku,
  buildSudokuPuzzle,
  isSudokuComplete,
  isSudokuMoveValid,
} from "../components/minigames/GameHeldenSudoku";
import {
  GameZahlenBruecke,
  evaluateBridgeStones,
  generateBridgeRounds,
} from "../components/minigames/GameZahlenBruecke";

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

describe("minigames full 12-game catalog (2..46 stars) & adaptive 3-slot dashboard box", () => {
  it("contains all 12 games spanning 2 to 46 stars alternating with Legacy heroes", () => {
    expect(MINIGAMES_CATALOG).toHaveLength(12);
    expect(MINIGAMES_CATALOG.map((g) => g.unlockStars)).toEqual([
      2, 6, 10, 14, 18, 22, 26, 30, 34, 38, 42, 46,
    ]);
    expect(Array.from({ length: 12 }, (_, i) => getMinigameUnlockThreshold(i))).toEqual([
      2, 6, 10, 14, 18, 22, 26, 30, 34, 38, 42, 46,
    ]);
    expect(isMinigameUnlocked(1, 2)).toBe(false);
    expect(isMinigameUnlocked(2, 2)).toBe(true);
    expect(getUnlockedMinigames(MINIGAMES_CATALOG, 18).map((g) => g.id)).toEqual([
      "was-fehlt",
      "reihe-weiter",
      "genau-genug",
      "sortier-express",
      "leuchtfolge",
    ]);
    expect(getNextLockedMinigame(MINIGAMES_CATALOG, 18)).toEqual({
      game: MINIGAMES_CATALOG[5],
      starsRemaining: 4,
    });
  });

  it("reveals games progressively in 4 tiers of 3: 0, 10, 22, and 34 stars", () => {
    expect([0, 1, 2].map((o) => getMinigameRevealStars(o))).toEqual([0, 0, 0]);
    expect([0, 1, 2].every((o) => isMinigameRevealed(o, 0))).toBe(true);

    expect([3, 4, 5].map((o) => getMinigameRevealStars(o))).toEqual([10, 10, 10]);
    expect([3, 4, 5].every((o) => !isMinigameRevealed(o, 9))).toBe(true);
    expect([3, 4, 5].every((o) => isMinigameRevealed(o, 10))).toBe(true);

    expect([6, 7, 8].map((o) => getMinigameRevealStars(o))).toEqual([22, 22, 22]);
    expect([6, 7, 8].every((o) => !isMinigameRevealed(o, 21))).toBe(true);
    expect([6, 7, 8].every((o) => isMinigameRevealed(o, 22))).toBe(true);

    expect([9, 10, 11].map((o) => getMinigameRevealStars(o))).toEqual([34, 34, 34]);
    expect([9, 10, 11].every((o) => !isMinigameRevealed(o, 33))).toBe(true);
    expect([9, 10, 11].every((o) => isMinigameRevealed(o, 34))).toBe(true);
  });

  it("keeps the dashboard box at 3 slots and shifts forward as 12 games unlock", () => {
    // 0 stars -> games 1, 2, 3
    expect(getDashboardMinigamePreviewSlots(MINIGAMES_CATALOG, 0).map((g) => g.id)).toEqual([
      "was-fehlt",
      "reihe-weiter",
      "genau-genug",
    ]);

    // 14 stars (4 unlocked) -> last 2 unlocked (genau-genug, sortier-express) + next locked (leuchtfolge)
    expect(getDashboardMinigamePreviewSlots(MINIGAMES_CATALOG, 14).map((g) => g.id)).toEqual([
      "genau-genug",
      "sortier-express",
      "leuchtfolge",
    ]);

    // 48 stars (all 12 unlocked) -> 3 most recently played games
    expect(
      getDashboardMinigamePreviewSlots(MINIGAMES_CATALOG, 48, [
        "zahlen-bruecke",
        "helden-sudoku",
        "ring-turm",
        "was-fehlt",
      ]).map((g) => g.id),
    ).toEqual(["zahlen-bruecke", "helden-sudoku", "ring-turm"]);
  });

  it("renders the header pill and 3-slot box only from 2+ stars with 12-game progress", () => {
    const { rerender } = render(
      <>
        <MinigamesHeaderPill memberId="kid-1" starsFound={1} />
        <MinigamesDashboardBox memberId="kid-1" starsFound={1} />
      </>,
    );
    expect(screen.queryByTestId("link-minigames-header-pill")).toBeNull();
    expect(screen.queryByTestId("card-minigames-dashboard-box")).toBeNull();

    rerender(
      <>
        <MinigamesHeaderPill memberId="kid-1" starsFound={14} />
        <MinigamesDashboardBox memberId="kid-1" starsFound={14} />
      </>,
    );

    expect(screen.getByTestId("link-minigames-header-pill").textContent).toContain("4/12");
    expect(screen.getByTestId("link-minigames-header-pill").textContent).not.toContain("Spiele");
    expect(screen.getByTestId("badge-minigames-new")).toBeTruthy();
    expect(screen.getByTestId("card-minigames-dashboard-box").textContent).toContain("4 von 12 Spielen frei");
    expect(screen.getByTestId("minigame-preview-slot-genau-genug")).toBeTruthy();
    expect(screen.getByTestId("minigame-preview-slot-sortier-express")).toBeTruthy();
    expect(screen.getByTestId("minigame-preview-slot-leuchtfolge")).toBeTruthy();
  });

  it("renders GameGenauGenug and all Phase 2, 3 & Finale games with 3 difficulty levels", () => {
    const games = [
      GameGenauGenug,
      GameSortierExpress,
      GameLeuchtfolge,
      GameSpiegelbild,
      GameHeldenMemory,
      GameFindeDenFehler,
      GameWegZumSchatz,
      GameRingTurm,
      GameHeldenSudoku,
      GameZahlenBruecke,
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

  it("generates valid Hero Sudoku puzzles across 4x4 and 6x6 and validates bridge math", () => {
    for (const lvl of ["easy", "medium", "hard"] as const) {
      const puzzle = buildSudokuPuzzle(lvl);
      expect(puzzle.size).toBe(lvl === "hard" ? 6 : 4);
      expect(isSudokuComplete(puzzle.solution, puzzle.boxRows, puzzle.boxCols)).toBe(true);
      expect(isSudokuComplete(puzzle.initial, puzzle.boxRows, puzzle.boxCols)).toBe(false);
      // Every non-empty clue in initial is valid
      for (let r = 0; r < puzzle.size; r++) {
        for (let c = 0; c < puzzle.size; c++) {
          const v = puzzle.initial[r][c];
          if (v !== null) {
            expect(isSudokuMoveValid(puzzle.initial, r, c, v, puzzle.boxRows, puzzle.boxCols)).toBe(true);
          }
        }
      }
    }

    // Zahlen-Brücke evaluation & round generation
    expect(
      evaluateBridgeStones([
        { id: "a", op: "+", value: 5 },
        { id: "b", op: "*", value: 3 },
        { id: "c", op: "-", value: 2 },
      ]),
    ).toBe(13);

    for (const lvl of ["easy", "medium", "hard"] as const) {
      const rounds = generateBridgeRounds(lvl, 5);
      expect(rounds).toHaveLength(5);
      for (const r of rounds) {
        expect(r.target).toBeGreaterThan(0);
        expect(r.stones.length).toBeGreaterThanOrEqual(5);
      }
    }
  });

  it("renders MinigameCoverCard cleanly for unlocked, locked, and mystery states", () => {
    const onSelect = vi.fn();
    const { rerender } = render(
      <MinigameCoverCard
        game={MINIGAMES_CATALOG[0]}
        indexOnPage={0}
        unlocked={true}
        revealed={true}
        revealStars={0}
        shouldCelebrateUnlock={false}
        onSelect={onSelect}
      />,
    );
    expect(screen.getByTestId("card-minigame-was-fehlt")).toBeTruthy();
    expect(screen.getByTestId("button-play-minigame-was-fehlt")).toBeTruthy();
    fireEvent.click(screen.getByTestId("card-minigame-was-fehlt"));
    expect(onSelect).toHaveBeenCalledTimes(1);

    rerender(
      <MinigameCoverCard
        game={MINIGAMES_CATALOG[1]}
        indexOnPage={1}
        unlocked={false}
        revealed={true}
        revealStars={0}
        shouldCelebrateUnlock={false}
        onSelect={onSelect}
      />,
    );
    expect(screen.getByTestId("card-minigame-reihe-weiter")).toBeTruthy();
    expect(screen.queryByTestId("button-play-minigame-reihe-weiter")).toBeNull();

    rerender(
      <MinigameCoverCard
        game={MINIGAMES_CATALOG[9]}
        indexOnPage={3}
        unlocked={false}
        revealed={false}
        revealStars={33}
        shouldCelebrateUnlock={false}
        onSelect={onSelect}
      />,
    );
    expect(screen.getByTestId("card-minigame-mystery-ring-turm")).toBeTruthy();
    expect(screen.queryByTestId("button-play-minigame-ring-turm")).toBeNull();
  });

  it("builds valid decks for GameHeldenMemory and enforces Tower of Hanoi rules in GameRingTurm", () => {
    expect(buildMemoryDeck("easy")).toHaveLength(6);
    expect(buildMemoryDeck("medium")).toHaveLength(12);
    expect(buildMemoryDeck("hard")).toHaveLength(16);

    const start = createInitialPegs(3);
    expect(start).toEqual([[3, 2, 1], [], []]);
    expect(canPlaceRing(start, 0, 2)).toBe(true);
    expect(canPlaceRing([[3, 2], [], [1]], 0, 2)).toBe(false); // cannot place 2 onto 1
    expect(canPlaceRing([[3], [2], [1]], 2, 1)).toBe(true); // can place 1 onto 2
    expect(isTowerSolved([[], [], [3, 2, 1]], 3)).toBe(true);
    expect(isTowerSolved([[3], [2], [1]], 3)).toBe(false);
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

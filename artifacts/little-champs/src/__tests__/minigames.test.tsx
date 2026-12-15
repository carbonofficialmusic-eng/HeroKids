// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  MINIGAMES_CATALOG,
  getDashboardMinigamePreviewSlots,
  getMinigameUnlockThreshold,
  getNextLockedMinigame,
  getUnlockedMinigames,
  isMinigameUnlocked,
} from "../lib/minigames-config";
import { MinigamesDashboardBox, MinigamesHeaderPill } from "../components/minigames/MinigamesDashboardBox";
import { GameGenauGenug } from "../components/minigames/GameGenauGenug";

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

describe("minigames unlock schedule & adaptive 3-slot dashboard box", () => {
  it("unlocks game 1 at 1 star and then every 3 stars up to 28", () => {
    const thresholds = Array.from({ length: 10 }, (_, i) => getMinigameUnlockThreshold(i));
    expect(thresholds).toEqual([1, 4, 7, 10, 13, 16, 19, 22, 25, 28]);
    expect(isMinigameUnlocked(0, 1)).toBe(false);
    expect(isMinigameUnlocked(1, 1)).toBe(true);
    expect(getUnlockedMinigames(MINIGAMES_CATALOG, 5).map((g) => g.id)).toEqual([
      "was-fehlt",
      "reihe-weiter",
    ]);
    expect(getNextLockedMinigame(MINIGAMES_CATALOG, 5)).toEqual({
      game: MINIGAMES_CATALOG[2],
      starsRemaining: 2,
    });
  });

  it("keeps the Kinderboard box at 3 slots and shifts forward as 10 games unlock", () => {
    const tenGames = Array.from({ length: 10 }, (_, i) => ({
      id: `game-${i + 1}`,
      unlockStars: getMinigameUnlockThreshold(i),
    }));

    // 0 stars -> games 1, 2, 3
    expect(getDashboardMinigamePreviewSlots(tenGames, 0).map((g) => g.id)).toEqual([
      "game-1",
      "game-2",
      "game-3",
    ]);

    // 7 stars (games 1-3 unlocked) -> last 2 unlocked (2, 3) + next locked (4)
    expect(getDashboardMinigamePreviewSlots(tenGames, 7).map((g) => g.id)).toEqual([
      "game-2",
      "game-3",
      "game-4",
    ]);

    // 28 stars (all 10 unlocked) -> 3 most recently played games
    expect(
      getDashboardMinigamePreviewSlots(tenGames, 28, ["game-9", "game-2", "game-6", "game-1"]).map(
        (g) => g.id,
      ),
    ).toEqual(["game-9", "game-2", "game-6"]);
  });

  it("renders the Kinderboard header pill and 3-slot box with accurate progress", () => {
    render(
      <>
        <MinigamesHeaderPill memberId="kid-1" starsFound={5} />
        <MinigamesDashboardBox memberId="kid-1" starsFound={5} />
      </>,
    );

    expect(screen.getByTestId("link-minigames-header-pill").textContent).toContain("Spiele 2/3");
    expect(screen.getByTestId("badge-minigames-new")).toBeTruthy();
    expect(screen.getByTestId("card-minigames-dashboard-box").textContent).toContain("2 von 3 Spielen frei");
    expect(screen.getByTestId("minigame-preview-slot-was-fehlt")).toBeTruthy();
    expect(screen.getByTestId("minigame-preview-slot-reihe-weiter")).toBeTruthy();
    expect(screen.getByTestId("minigame-preview-slot-genau-genug")).toBeTruthy();
  });

  it("renders GameGenauGenug with 3 difficulty levels and interactive cards", () => {
    const onBack = vi.fn();
    render(<GameGenauGenug onBack={onBack} />);

    expect(screen.getByTestId("button-minigame-level-easy")).toBeTruthy();
    expect(screen.getByTestId("button-minigame-level-medium")).toBeTruthy();
    expect(screen.getByTestId("button-minigame-level-hard")).toBeTruthy();
    expect(screen.getByTestId("minigame-genau-card-0")).toBeTruthy();

    fireEvent.click(screen.getByTestId("button-minigame-back"));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

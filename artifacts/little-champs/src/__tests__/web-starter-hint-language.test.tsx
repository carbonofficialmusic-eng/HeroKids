// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import i18n from "../i18n";
import { WebStarterArtwork } from "../components/web-starter-artwork";

afterEach(async () => {
  cleanup();
  document.getElementById("root")?.remove();
  vi.restoreAllMocks();
  await i18n.changeLanguage("de");
});

it("updates the visible scroll hint with all nine actual app languages", async () => {
  const root = document.createElement("div");
  root.id = "root";
  document.body.append(root);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    top: 2000, bottom: 2100, left: 0, right: 400, width: 400, height: 100, x: 0, y: 2000, toJSON() {},
  });
  render(<><WebStarterArtwork surface="parent" /><div>Controls below the fold</div></>, { container: root });
  const labels = {
    de: "Weiter nach unten", en: "Scroll down", fr: "Défiler vers le bas",
    es: "Desplázate hacia abajo", pt: "Rola para baixo", ja: "下にスクロール",
    zh: "向下滚动", ko: "아래로 스크롤", sv: "Rulla nedåt",
  };
  for (const [language, label] of Object.entries(labels)) {
    await act(async () => { await i18n.changeLanguage(language); });
    expect(screen.getByRole("button", { name: label })).toBeTruthy();
  }
});

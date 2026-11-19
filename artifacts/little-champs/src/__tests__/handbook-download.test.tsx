// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import i18n from "@/i18n";
import { HandbookDownload, handbookLanguage } from "@/components/settings/handbook-download";

const mocks = vi.hoisted(() => ({ native: false, open: vi.fn(), toast: vi.fn() }));
vi.mock("@/lib/platform", () => ({ isNativePlatform: () => mocks.native }));
vi.mock("@capacitor/browser", () => ({ Browser: { open: mocks.open } }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: mocks.toast }) }));

afterEach(async () => {
  cleanup();
  mocks.native = false;
  vi.resetAllMocks();
  await i18n.changeLanguage("en");
});

it("updates the download link and visible texts when switching between all nine languages", async () => {
  render(<HandbookDownload />);
  for (const language of ["de", "en", "es", "fr", "ja", "ko", "pt", "sv", "zh"]) {
    await act(async () => { await i18n.changeLanguage(language); });
    const copy = i18n.getResourceBundle(language, "translation").settings.handbook;
    const link = screen.getByTestId("link-handbook-download");
    expect(link.getAttribute("href")).toBe(`/api/handbooks/${language}/download`);
    expect(link.hasAttribute("download")).toBe(true);
    expect(link.textContent).toContain(copy.download);
    expect(screen.getByText(copy.description)).toBeTruthy();
    for (const value of Object.values(copy)) expect((value as string).trim()).not.toBe("");
  }
});

it.each([
  ["pt-PT", "pt"], ["zh-CN", "zh"], ["zh_Hans", "zh"],
  ["en-AU", "en"], ["de-DE", "de"], ["JA-jp", "ja"], ["it", "en"],
])("maps regional language %s to handbook %s", (language, expected) => {
  expect(handbookLanguage(language)).toBe(expected);
});

it("opens the original PDF in the native browser rather than navigating the app's WebView", async () => {
  mocks.native = true;
  await i18n.changeLanguage("de");
  render(<HandbookDownload />);
  fireEvent.click(screen.getByTestId("link-handbook-download"));
  await waitFor(() => expect(mocks.open).toHaveBeenCalledWith({
    url: new URL("/api/handbooks/de", window.location.origin).href,
  }));
});

it("shows a translated error when the native PDF viewer cannot open", async () => {
  mocks.native = true;
  mocks.open.mockRejectedValueOnce(new Error("Cannot open"));
  await i18n.changeLanguage("fr");
  render(<HandbookDownload />);
  fireEvent.click(screen.getByTestId("link-handbook-download"));
  await waitFor(() => expect(mocks.toast).toHaveBeenCalledWith(expect.objectContaining({
    description: i18n.getResourceBundle("fr", "translation").settings.handbook.error,
    variant: "destructive",
  })));
});

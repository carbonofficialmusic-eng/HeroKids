import { describe, expect, it } from "vitest";
import { fokusChatHeight } from "../components/fokus/use-fokus-chat-height";

describe("Fokus chat viewport", () => {
  it("reserves the mobile header, navigation and bottom spacing", () => {
    expect(fokusChatHeight(844, 210, 66)).toBe(548);
  });
  it("does not reserve hidden desktop navigation", () => {
    expect(fokusChatHeight(900, 120, 0)).toBe(760);
  });
  it("keeps the conversation usable in a small keyboard viewport", () => {
    expect(fokusChatHeight(360, 200, 0)).toBe(220);
  });
  it("does not grow beyond the visible viewport after scrolling upward", () => {
    expect(fokusChatHeight(500, -100, 0)).toBe(480);
  });
});

import { useEffect } from "react";

/** Reveal the existing fixed artwork instead of moving global stacking layers. */
export function updateParentStartOcclusion(artwork: HTMLElement, sections: HTMLElement[]) {
  const { bottom, height } = artwork.getBoundingClientRect();
  for (const section of sections) {
    // Match the artwork's existing 22% fade into the dashboard background.
    const end = bottom - section.getBoundingClientRect().top;
    section.style.setProperty("--lc-start-cover-end", `${end}px`);
    section.style.setProperty("--lc-start-cover-start", `${end - height * .22}px`);
  }
}

export function useParentStartOcclusion(enabled: boolean, surface: "parent" | "child" = "parent") {
  useEffect(() => {
    if (!enabled) return;
    let frame = 0;
    const touched = new Set<HTMLElement>();
    const observed = new Set<HTMLElement>();
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    const update = () => {
      frame = 0;
      const artwork = document.querySelector<HTMLElement>(surface === "child" ? ".lc-kh-hero__art" : ".lc-start__artwork");
      if (!artwork) return;
      const sections = Array.from(document.querySelectorAll<HTMLElement>(
        surface === "child"
          ? ".lc-kid-start .lc-start-content--locked"
          : ".lc-dashboard-start .lc-start-actions--locked, .lc-dashboard-start .lc-start-content--locked",
      ));
      updateParentStartOcclusion(artwork, sections);
      for (const element of [artwork, ...sections]) {
        if (!observed.has(element)) {
          observer?.observe(element);
          observed.add(element);
        }
      }
      sections.forEach(section => touched.add(section));
    };
    // Capture also sees #root / nested scroll containers used by the iOS app.
    window.addEventListener("scroll", schedule, { capture: true, passive: true });
    window.addEventListener("resize", schedule);
    window.visualViewport?.addEventListener("resize", schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("scroll", schedule, true);
      window.removeEventListener("resize", schedule);
      window.visualViewport?.removeEventListener("resize", schedule);
      touched.forEach(section => {
        section.style.removeProperty("--lc-start-cover-start");
        section.style.removeProperty("--lc-start-cover-end");
      });
    };
  }, [enabled, surface]);
}

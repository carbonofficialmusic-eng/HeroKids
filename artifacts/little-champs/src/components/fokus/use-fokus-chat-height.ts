import { useLayoutEffect, useRef } from "react";

export function fokusChatHeight(viewport: number, top: number, navigation: number) {
  return Math.max(220, viewport - Math.max(0, top) - navigation - 20);
}

/** Fit the conversation, including its composer, above the Fokus navigation. */
export function useFokusChatHeight(enabled: boolean, ready: boolean, keyboardOpen: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const card = ref.current;
    if (!enabled || !ready || !card) return;
    const frame = card.closest(".fk-mshell, .fk-shell, .fki-shell");
    const header = frame?.querySelector(".fk-mhead, .fk-head, .fki-top");
    let scheduled = 0;
    const measure = () => {
      const viewport = window.visualViewport;
      const nav = frame?.querySelector(".fk-mtabbar, .fki-tabbar");
      const navHeight = nav?.getBoundingClientRect().height ?? 0;
      const top = card.getBoundingClientRect().top - (viewport?.offsetTop ?? 0);
      const height = fokusChatHeight(viewport?.height ?? window.innerHeight, top, navHeight);
      card.style.setProperty("--fk-chat-height", `${Math.floor(height)}px`);
    };
    const update = () => {
      cancelAnimationFrame(scheduled);
      scheduled = requestAnimationFrame(measure);
    };
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    if (header) observer?.observe(header);
    window.addEventListener("resize", update);
    window.visualViewport?.addEventListener("resize", update);
    window.visualViewport?.addEventListener("scroll", update);
    return () => {
      cancelAnimationFrame(scheduled);
      observer?.disconnect();
      window.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("scroll", update);
      card.style.removeProperty("--fk-chat-height");
    };
  }, [enabled, ready, keyboardOpen]);
  return ref;
}

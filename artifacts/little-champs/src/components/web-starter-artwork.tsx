import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { ChevronDown } from "lucide-react";
import { isNativePlatform } from "@/lib/platform";
import { getParentStartArtworkUrl } from "@/lib/start-artwork";
import { getKidStarterBannerUrl } from "@/lib/kid-starter-media";
import "./web-starter-artwork.css";

const scrollLabels: Record<string, string> = {
  de: "Weiter nach unten", en: "Scroll down", fr: "Faire défiler vers le bas",
  es: "Desliza hacia abajo", it: "Scorri verso il basso", nl: "Scroll omlaag",
  pt: "Deslize para baixo", pl: "Przewiń w dół", tr: "Aşağı kaydır",
};

/** Browser-only artwork in the same scroll flow as the real starter controls. */
export function WebStarterArtwork({ surface }: { surface: "parent" | "child" }) {
  const { i18n } = useTranslation();
  const language = i18n?.resolvedLanguage || i18n?.language || "en";
  const native = isNativePlatform();
  const artwork = useRef<HTMLDivElement>(null);
  const [showHint, setShowHint] = useState(false);
  const root = document.getElementById("root");

  useEffect(() => {
    if (native || !root || !artwork.current) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const controls = artwork.current?.nextElementSibling;
      setShowHint(!!controls && controls.getBoundingClientRect().top > window.innerHeight - 140);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    root.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.visualViewport?.addEventListener("resize", schedule);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    observer?.observe(artwork.current);
    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.visualViewport?.removeEventListener("resize", schedule);
      observer?.disconnect();
    };
  }, [native, root]);

  if (native) return null;
  const scrollToSelection = () => {
    const controls = artwork.current?.nextElementSibling;
    if (!root || !controls) return;
    const headerBottom = document.querySelector("[data-app-header]")?.getBoundingClientRect().bottom ?? 64;
    root.scrollTo({
      top: Math.max(0, root.scrollTop + controls.getBoundingClientRect().top - headerBottom - 20),
      behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  };
  return (
    <>
      <div ref={artwork} className="lc-web-start-artwork" aria-hidden="true" data-testid={`web-starter-artwork-${surface}`}>
        <div className="lc-web-start-artwork__image">
          <img
            src={surface === "parent" ? getParentStartArtworkUrl(language) : getKidStarterBannerUrl(language)}
            alt=""
          />
        </div>
      </div>
      {showHint && root && createPortal(
        <button type="button" className="lc-web-start-scroll-hint" onClick={scrollToSelection} data-testid="button-starter-scroll-down">
          <span>{scrollLabels[language.split("-")[0]] || scrollLabels.en}</span>
          <ChevronDown size={18} aria-hidden="true" />
        </button>, root,
      )}
    </>
  );
}

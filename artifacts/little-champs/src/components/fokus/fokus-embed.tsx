import "./fokus-embed.css";
import { createContext, useContext, type ReactNode } from "react";

const EmbedCtx = createContext(false);

/** Marks an existing page as rendered content-only inside a Fokus frame. */
export function FokusEmbedProvider({ children }: { children: ReactNode }) {
  return <EmbedCtx.Provider value>{children}</EmbedCtx.Provider>;
}

/** True when the page is inside a Fokus frame (its own header/back/hero must not render). */
export function useFokusEmbedded() {
  return useContext(EmbedCtx);
}

/**
 * Legacy page chrome (back buttons, game heroes, page titles that the Fokus
 * frame already shows). Renders unchanged outside Fokus.
 */
export function LegacyChrome({ children }: { children: ReactNode }) {
  return useFokusEmbedded() ? null : <>{children}</>;
}

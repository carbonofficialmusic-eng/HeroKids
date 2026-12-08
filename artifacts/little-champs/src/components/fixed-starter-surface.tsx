import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useScrollableStarterLayout } from "@/hooks/useScrollableStarterLayout";
import "./fixed-starter-surface.css";

/** Reserve the original layout space, but keep starter controls above scrolling content. */
export function FixedStarterSurface({ children, className = "", surfaceClassName = "" }: { children: ReactNode; className?: string; surfaceClassName?: string }) {
  const anchor = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const [bounds, setBounds] = useState<{ top: number; left: number; width: number }>();
  const root = document.getElementById("root");
  const scrollable = useScrollableStarterLayout();

  useLayoutEffect(() => {
    if (scrollable || !root || !anchor.current) return;
    const measure = () => {
      const rect = anchor.current!.getBoundingClientRect();
      // Anchor position in the unscrolled board, not its current scroll position.
      setBounds({ top: rect.top + root.scrollTop, left: rect.left, width: rect.width });
      if (surface.current) anchor.current!.style.height = `${surface.current.getBoundingClientRect().height}px`;
    };
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(anchor.current);
    if (surface.current) observer?.observe(surface.current);
    window.addEventListener("resize", measure);
    window.visualViewport?.addEventListener("resize", measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
      window.visualViewport?.removeEventListener("resize", measure);
    };
  }, [root, scrollable]);

  if (scrollable) return <div className={`lc-web-starter ${className} ${surfaceClassName}`}>{children}</div>;
  // Standalone component renders have no application scroll root to pin to.
  if (!root) return <div className={className}>{children}</div>;

  return (
    <>
      <div ref={anchor} className={className} data-testid="fixed-starter-placeholder" />
      {root && createPortal(
        <div
          ref={surface}
          className={`lc-fixed-starter ${surfaceClassName}`}
          style={{ ...bounds, visibility: bounds ? "visible" : "hidden" }}
          data-testid="fixed-starter-surface"
        >{children}</div>,
        root,
      )}
    </>
  );
}

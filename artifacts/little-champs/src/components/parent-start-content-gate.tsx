import { useCallback, type HTMLAttributes } from "react";
import "./start-content-gate.css";

type Props = HTMLAttributes<HTMLDivElement> & { locked: boolean };

/** Keep dashboard content scrollable and visible, but inactive during setup. */
export function ParentStartContentGate({ locked, className = "", children, ...props }: Props) {
  const setElement = useCallback((element: HTMLDivElement | null) => {
    // React 18 does not yet expose inert as a JSX prop.
    element?.toggleAttribute("inert", locked);
  }, [locked]);

  return (
    <div
      {...props}
      ref={setElement}
      className={`${className}${locked ? " lc-start-content--locked" : ""}`}
      aria-disabled={locked || undefined}
      onClickCapture={locked ? (event) => { event.preventDefault(); event.stopPropagation(); } : undefined}
      onKeyDownCapture={locked ? (event) => { event.preventDefault(); event.stopPropagation(); } : undefined}
    >
      {children}
    </div>
  );
}

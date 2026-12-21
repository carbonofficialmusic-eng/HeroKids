import { useEffect, useState } from "react";

const DUO_UNFOLDED_MQ = "(min-width: 600px) and (min-height: 600px)";

function readIsDuoUnfolded(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  if (document.documentElement.dataset.lcDevice !== "iphone-duo") return false;
  if (typeof window.matchMedia !== "function") return false;
  return window.matchMedia(DUO_UNFOLDED_MQ).matches;
}

/**
 * True ONLY on an unfolded iPhone Duo (inner display >= 600x600 CSS px),
 * identified by the native DuoChatLayout user script setting
 * `html[data-lc-device="iphone-duo"]`. Always false on all other devices.
 */
export function useDuoUnfolded(): boolean {
  const [unfolded, setUnfolded] = useState<boolean>(readIsDuoUnfolded);

  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    const sync = () => setUnfolded(readIsDuoUnfolded());
    sync();

    const mq = typeof window.matchMedia === "function" ? window.matchMedia(DUO_UNFOLDED_MQ) : null;
    mq?.addEventListener?.("change", sync);

    const observer =
      typeof MutationObserver !== "undefined"
        ? new MutationObserver(sync)
        : null;
    observer?.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-lc-device"],
    });

    return () => {
      mq?.removeEventListener?.("change", sync);
      observer?.disconnect();
    };
  }, []);

  return unfolded;
}

import Darwin
import Foundation
import WebKit

/// A native-only adjustment: other devices never receive this user script.
enum DuoChatLayout {
    // Hardware mapping: DeviceKit's iPhoneDuo case (Device.generated.swift).
    // Unknown identifiers intentionally retain the existing layout.
    private static let duoModelIdentifier = "iPhone19,4"

    private static var isDuo: Bool {
        #if targetEnvironment(simulator)
        return ProcessInfo.processInfo.environment["SIMULATOR_MODEL_IDENTIFIER"] == duoModelIdentifier
        #else
        var info = utsname()
        guard uname(&info) == 0 else { return false }
        let identifier = withUnsafeBytes(of: info.machine) { bytes in
            String(decoding: bytes.prefix { $0 != 0 }, as: UTF8.self)
        }
        return identifier == duoModelIdentifier
        #endif
    }

    static func install(in configuration: WKWebViewConfiguration) {
        guard isDuo else { return }
        configuration.userContentController.addUserScript(WKUserScript(
            source: script,
            injectionTime: .atDocumentStart,
            forMainFrameOnly: true
        ))
        configuration.userContentController.addUserScript(WKUserScript(
            source: unfoldedScript,
            injectionTime: .atDocumentStart,
            forMainFrameOnly: true
        ))
    }

    // The remote web UI is unchanged. :has() targets the existing parent/child
    // chat wrappers; no viewport-size heuristics or global safe-area overrides.
    static let script = """
    (() => {
      const host = location.hostname;
      if (location.protocol !== "https:" || (host !== "littlechamps.net" && !host.endsWith(".replit.dev"))) return;
      const install = () => {
        if (!document.documentElement || document.getElementById("lc-duo-chat-layout")) return;
        document.documentElement.dataset.lcDevice = "iphone-duo";
        const style = document.createElement("style");
        style.id = "lc-duo-chat-layout";
        style.textContent = `
          html[data-lc-device="iphone-duo"] .fixed:has(> div > div > .lc-collapsible-chatbar.is-collapsed) {
            left: auto !important;
            right: 0 !important;
            width: 56px !important;
            padding-left: 0 !important;
            padding-right: 0 !important;
            overflow: visible !important;
          }
          html[data-lc-device="iphone-duo"] .fixed > div:has(> div > .lc-collapsible-chatbar.is-collapsed) {
            transform: none !important;
          }
          html[data-lc-device="iphone-duo"] .lc-collapsible-chatbar.is-collapsed {
            width: 56px !important;
            min-width: 0 !important;
            padding-left: 4px !important;
            padding-right: 4px !important;
            border-top-right-radius: 0 !important;
            border-bottom-right-radius: 0 !important;
          }
          html[data-lc-device="iphone-duo"] .lc-collapsible-chatbar.is-collapsed > .flex {
            gap: 0 !important;
          }
          html[data-lc-device="iphone-duo"] .lc-collapsible-chatbar.is-collapsed > .flex > :not(.lc-collapsible-chatbar-toggle) {
            display: none !important;
          }
          html[data-lc-device="iphone-duo"] .lc-collapsible-chatbar.is-collapsed .lc-collapsible-chatbar-toggle {
            width: 44px !important;
            min-width: 44px !important;
            min-height: 44px !important;
          }
        `;
        (document.head || document.documentElement).appendChild(style);
      };
      if (document.documentElement) install();
      else document.addEventListener("DOMContentLoaded", install, { once: true });
    })();
    """

    // Unfolded inner display only. Both axes must be >= 600 CSS px, so the
    // inner display matches in portrait and landscape while the outer display
    // (narrow portrait, short landscape) never does. Folding re-evaluates the
    // media query; nothing is persisted and no viewport/global rules change.
    // Starter/onboarding screens (.lc-dashboard-start / .lc-kid-start) are excluded.
    //
    // Column contract (existing markup, no DOM moves):
    // Parent: .lc-dashboard-responsive-layout grid; the main wrapper that has a
    //   direct fieldset[data-testid="dashboard-action-buttons"] becomes
    //   display:contents. Hero div + fieldset span both columns, then
    //   [data-testid="parent-start-main-content"] = column 1 and
    //   [data-testid="parent-start-sidebar-content"] = column 2.
    // Child: the outer grid becomes one full-width column; inside
    //   [data-testid="kid-start-lower-content"] the tasks section
    //   (:has(.lc-kid-filter-row)) = column 1, all other sections = column 2.
    //   Max 7 column-2 sections today: joinable shared rewards, rewards,
    //   purchased rewards, family goals, pinboard, bonus rewards, leaderboard.
    //   Their lg:hidden copies are shown and the desktop sidebar duplicate hidden.
    static let unfoldedScript = """
    (() => {
      const host = location.hostname;
      if (location.protocol !== "https:" || (host !== "littlechamps.net" && !host.endsWith(".replit.dev"))) return;
      const install = () => {
        if (!document.documentElement || document.getElementById("lc-duo-unfolded-layout")) return;
        document.documentElement.dataset.lcDevice = "iphone-duo";
        const D = 'html[data-lc-device="iphone-duo"]';
        const P = D + ' .lc-dashboard:not(.lc-dashboard-start):not(.lc-duo-v2-split) .lc-dashboard-responsive-layout';
        const M = P + ' > div:has(> fieldset[data-testid="dashboard-action-buttons"])';
        const K = D + ' .lc-kid-dashboard:not(.lc-kid-start):not(.lc-dashboard-start):not(.lc-duo-v2-split)';
        const L = K + ' [data-testid="kid-start-lower-content"]';
        const B = D + ' :is(.lc-dashboard:not(.lc-dashboard-start), .lc-kid-dashboard:not(.lc-kid-start):not(.lc-dashboard-start))';
        const style = document.createElement("style");
        style.id = "lc-duo-unfolded-layout";
        style.textContent = `
          @media (min-width: 600px) and (min-height: 600px) {
            /* Open Duo: keep one header row in both rotations. Reserve the
               upper-right status area horizontally, never hide system UI.
               Local inheritance also keeps the matching content offsets in sync;
               App.tsx retains its real inset cache for folding and other pages. */
            ${B} { --sat: 0px; }
            ${B} > [data-app-header] > .container {
              padding-right: max(10rem, env(safe-area-inset-right)) !important;
            }
            /* Podium sizes follow the card's column, not the whole display.
               Remove desktop minimum widths rather than hiding the overflow. */
            ${B} .lc-leaderboard-card {
              container-type: inline-size;
              display: block !important;
              min-width: 0;
              padding: 1rem !important;
            }
            ${B} .lc-leaderboard-card .lc-leaderboard-heading h2 {
              font-size: clamp(1.15rem, 8cqi, 1.6rem) !important;
              line-height: 1.25;
              overflow-wrap: anywhere;
            }
            ${B} .lc-leaderboard-card .lc-podium {
              display: flex !important;
              width: 100%;
              min-width: 0;
              min-height: 0 !important;
              gap: .5rem !important;
              margin: 1rem 0 !important;
              padding: .5rem .25rem 0 !important;
            }
            ${B} .lc-leaderboard-card .lc-podium-place {
              flex: 1 1 0;
              min-width: 0 !important;
              max-width: 7rem;
            }
            ${B} .lc-leaderboard-card .lc-podium .lc-podium-avatar {
              width: clamp(1.75rem, 16cqi, 4rem) !important;
              height: clamp(1.75rem, 16cqi, 4rem) !important;
            }
            ${B} .lc-leaderboard-card .lc-podium-place-1 .lc-podium-avatar {
              width: clamp(2rem, 20cqi, 4.75rem) !important;
              height: clamp(2rem, 20cqi, 4.75rem) !important;
            }
            ${B} .lc-leaderboard-card .lc-podium-name {
              min-width: 0;
              max-width: 100%;
              font-size: .8rem;
            }
            ${B} .lc-leaderboard-card .lc-podium-points {
              max-width: 100%;
              font-size: 1.125rem;
              line-height: 1.3;
              overflow-wrap: anywhere;
            }
            ${B} .lc-leaderboard-card .lc-podium-block {
              width: 100% !important;
              max-width: 100%;
            }
            ${B} .lc-leaderboard-card .lc-rank-row { min-width: 0; gap: .375rem; padding: .5rem; }
            ${B} .lc-leaderboard-card .lc-rank-points { min-width: 0; max-width: 40%; overflow-wrap: anywhere; }
            ${B} .lc-leaderboard-card .lc-prize > span { min-width: 0; overflow-wrap: anywhere; }
            /* Parent: full-width summary, then actions/tasks left and sidebar right. */
            ${P}.grid {
              grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr) !important;
              grid-template-rows: auto min-content minmax(0, 1fr);
              grid-auto-flow: row dense !important;
              column-gap: 1.25rem !important;
              row-gap: 1rem !important;
              align-items: start !important;
            }
            ${P}.grid:has([data-testid="banner-trial"], [data-testid="banner-over-limit"]) {
              grid-template-rows: auto auto min-content minmax(0, 1fr);
            }
            ${P}.grid:has([data-testid="banner-trial"]):has([data-testid="banner-over-limit"]) {
              grid-template-rows: auto auto auto min-content minmax(0, 1fr);
            }
            ${P} > * { min-width: 0; margin-top: 0 !important; margin-bottom: 0 !important; }
            ${P} > :has([data-testid="banner-trial"]),
            ${P} > :has([data-testid="banner-over-limit"]) {
              grid-column: 1 / -1 !important;
              position: relative !important;
              inset: auto !important;
              z-index: auto !important;
            }
            ${M} { display: contents !important; }
            ${M} > * { min-width: 0; margin-top: 0 !important; margin-bottom: 0 !important; }
            ${M} > div:not([data-testid]) {
              grid-column: 1 / -1 !important;
              display: flex !important;
              align-items: center;
              gap: 1rem;
            }
            ${M} > div:not([data-testid]) > div:has(> [data-testid="img-dashboard-logo"]) {
              margin: 0 !important; flex-shrink: 0;
            }
            ${M} > div:not([data-testid]) > div:not(:has([data-testid="img-dashboard-logo"])) {
              flex: 1 1 auto; min-width: 0;
            }
            ${P} [data-testid="img-dashboard-logo"] { width: 5rem !important; height: 5rem !important; }
            ${P} .lc-points-card { padding: .5rem .75rem !important; min-width: 170px !important; }
            ${P} .lc-points-card [data-testid="text-parent-total-earned"] { font-size: 1.5rem !important; line-height: 2rem !important; }
            ${M} > fieldset[data-testid="dashboard-action-buttons"] {
              grid-column: 1 !important;
              grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
              gap: .5rem !important;
            }
            ${M} > fieldset .lc-action-button {
              min-height: 2.75rem !important; padding-top: .5rem !important; padding-bottom: .5rem !important;
            }
            ${M} > [data-testid="parent-start-main-content"] { grid-column: 1 !important; grid-row: auto; }
            ${P} > [data-testid="parent-start-sidebar-content"] { grid-column: 2 !important; grid-row: span 2 !important; position: static !important; }
            /* List mode: viewport md:grid-cols-2 would halve a half-width column. */
            ${P} .grid.gap-4[class~="md:grid-cols-2"]:not(.grid-cols-2) { grid-template-columns: minmax(0, 1fr) !important; }
            ${P} :is(.lc-segmented, .lc-segmented *) { min-width: 0; }
            ${P} .lc-segmented { flex-wrap: wrap !important; max-width: 100%; height: auto !important; }

            /* Child: outer grid uses the full width (sidebar duplicates hidden below). */
            ${K} .lc-dashboard-responsive-layout.grid { grid-template-columns: minmax(0, 1fr) !important; }
            ${K} .lc-dashboard-responsive-layout > :first-child {
              grid-column: 1 / -1 !important;
              display: grid !important;
              grid-template-columns: 5rem minmax(0, 1fr);
              gap: 1rem !important;
              align-items: center;
            }
            ${K} .lc-dashboard-responsive-layout > [data-testid="kid-start-sidebar-content"] { display: none !important; }
            ${K} .lc-dashboard-responsive-layout > :first-child > * { margin-top: 0 !important; }
            ${K} .lc-dashboard-responsive-layout > :first-child > div:has(> [data-testid="img-kid-dashboard-logo"]) { grid-column: 1; }
            ${K} .lc-dashboard-responsive-layout > :first-child > div:has(.lc-kid-points-card) { grid-column: 2; }
            ${K} .lc-dashboard-responsive-layout > :first-child > div:has(.lc-kid-points-card) > .py-4 { padding-block: 0 !important; }
            ${K} .lc-kid-points-card { flex-shrink: 0; }
            ${K} .flex:has(> .lc-kid-points-card) > .w-full { width: auto !important; flex: 1 1 16rem; }
            ${K} [data-testid="img-kid-dashboard-logo"] { height: 5rem !important; }
            ${K} .lc-kid-points-card { padding: .5rem .75rem !important; min-width: 170px !important; }
            ${K} .lc-kid-points-card .text-3xl { font-size: 1.5rem !important; line-height: 2rem !important; }
            ${L} {
              grid-column: 1 / -1 !important;
              display: grid !important;
              grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
              /* 7 auto rows = max column-2 sections; empty rows collapse to 0 (row-gap 0). */
              grid-template-rows: repeat(7, auto) minmax(0, 1fr);
              column-gap: 1.25rem;
              row-gap: 0;
              align-items: start;
            }
            ${L} > * { grid-column: 2; min-width: 0; margin: 0 0 1.5rem !important; }
            ${L} > :has(.lc-kid-filter-row) { grid-column: 1; grid-row: 1 / -1; }
            ${L} > [class~="lg:hidden"] { display: block !important; }
            ${L} .lc-kid-filter-row, ${L} .lc-kid-filter-rail { flex-wrap: wrap !important; min-width: 0; max-width: 100%; }
            ${L} > :has(.lc-kid-filter-row) .grid.gap-4[class~="sm:grid-cols-2"]:not(.grid-cols-2) {
              grid-template-columns: minmax(0, 1fr) !important;
            }
          }
        `;
        (document.head || document.documentElement).appendChild(style);
      };
      if (document.documentElement) install();
      else document.addEventListener("DOMContentLoaded", install, { once: true });
    })();
    """
}

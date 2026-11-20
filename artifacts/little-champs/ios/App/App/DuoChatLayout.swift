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
    }

    // The remote web UI is unchanged. :has() targets the existing parent/child
    // chat wrappers; no viewport-size heuristics or global safe-area overrides.
    static let script = """
    (() => {
      if (location.protocol !== "https:" || location.hostname !== "littlechamps.net") return;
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
}

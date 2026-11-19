import React from "react";
import { createRoot } from "react-dom/client";
import i18n from "i18next";
import { I18nextProvider, initReactI18next } from "react-i18next";
import de from "../../../artifacts/little-champs/src/locales/de/translation.json";
import "../../../artifacts/little-champs/src/index.css";
import { LegacyFinaleIntro } from "../../../artifacts/little-champs/src/components/legacy-finale/legacy-finale-intro";
import { LegacyFinaleSettings } from "../../../artifacts/little-champs/src/components/legacy-finale/legacy-finale-settings";
import { LegacyWinnerCelebration } from "../../../artifacts/little-champs/src/components/legacy-finale/legacy-winner-celebration";
import { WinnerAvatar } from "../../../artifacts/little-champs/src/components/legacy-finale/legacy-winner-medal";
import { winner } from "./legacy-finale";

await i18n.use(initReactI18next).init({
  lng: "de", fallbackLng: "de", resources: { de: { translation: de } },
  interpolation: { escapeValue: false },
});
const mode = location.hash.slice(1);
const noop = () => {};
document.body.style.background = "#edf5f5";
createRoot(document.getElementById("root")!).render(
  <I18nextProvider i18n={i18n}>
    <main style={{ maxWidth: 600, margin: "32px auto", padding: 16 }}>
      {mode === "intro" ? <LegacyFinaleIntro open onDone={noop} onLater={noop} />
        : mode === "winner" ? <LegacyWinnerCelebration open winner={winner} pending={false} error={null} onAcknowledge={noop} />
        : mode === "medal" ? (
          <div style={{ textAlign: "center", padding: 40 }}>
            <WinnerAvatar memberId={winner.memberId}>
              <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 128, height: 128, borderRadius: "50%", background: "#c5eae5", fontSize: 56, color: "#174b55" }}>M</span>
            </WinnerAvatar>
            <p style={{ marginTop: 24, fontSize: 22, fontWeight: 700 }}>Mila</p>
          </div>
        ) : <LegacyFinaleSettings />}
    </main>
  </I18nextProvider>,
);

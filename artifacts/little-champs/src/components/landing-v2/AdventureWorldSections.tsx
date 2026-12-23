import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight, Sparkles, Star } from "lucide-react";
import { LEGACY_SKIN_ORDER } from "@shared/skin-config";
import { getKidHubV2HeroUrl } from "@/lib/kid-starter-media";
import { MINIGAMES_CATALOG } from "@/lib/minigames-config";
import {
  SHOWCASE_SKINS,
  getLandingV2BackgroundUrl,
  type LandingV2Copy,
} from "./landing-v2-copy";
import { V2PhoneMockup } from "./V2PhoneMockup";

/** Playful signature 3-ray spark burst matching the Little Champs design reference */
export function SparkAccent({
  color = "#ff7b1c",
  flip = false,
}: {
  color?: string;
  flip?: boolean;
}) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      style={{
        display: "inline-block",
        verticalAlign: "middle",
        transform: flip ? "scaleX(-1)" : undefined,
        flexShrink: 0,
      }}
    >
      <path d="M5 17L11 11" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
      <path d="M3 10L9 8" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M12 19L15 14" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

interface Props {
  copy: LandingV2Copy;
}

export function AdventureWorldSections({ copy }: Props) {
  const { t } = useTranslation();
  const [selectedSkinId, setSelectedSkinId] = useState<string>(SHOWCASE_SKINS[0].id);
  const selectedSkin =
    SHOWCASE_SKINS.find((s) => s.id === selectedSkinId) ?? SHOWCASE_SKINS[0];

  const getSkinName = (id: string) =>
    t(`skinNames.${id}`, {
      defaultValue: id
        .split("-")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" "),
    });

  const selectedHeroUrl =
    getKidHubV2HeroUrl(selectedSkin.id) || `/skins/minigames/${selectedSkin.id}.webp`;
  const selectedBgUrl = getLandingV2BackgroundUrl(selectedSkin.id);

  // Warm browser cache with the tiny landing-v2 WebP backgrounds (~44-84 KB each)
  // so switching heroes in "Dein Held. Deine Welt. Dein Abenteuer." is instantaneous.
  useEffect(() => {
    const imgs: HTMLImageElement[] = [];
    const timer = window.setTimeout(() => {
      for (const skin of SHOWCASE_SKINS) {
        const img = new Image();
        img.decoding = "async";
        img.src = getLandingV2BackgroundUrl(skin.id);
        imgs.push(img);
      }
    }, 600);
    return () => {
      window.clearTimeout(timer);
      imgs.length = 0;
    };
  }, []);

  // 3 luminous visual cards ("Magische Welten", "Neue Helden", "Individuelle Designs") — each hero paired with its own exact skin background
  const worldCards = [
    {
      ...copy.integratedRewards.cards[0],
      bg: getLandingV2BackgroundUrl("galaxy-scout"),
      hero: getKidHubV2HeroUrl("galaxy-scout") || "/skins/minigames/fox-girl.webp",
      accent: "#38bdf8",
    },
    {
      ...copy.integratedRewards.cards[1],
      bg: getLandingV2BackgroundUrl("magical-girl"),
      hero: getKidHubV2HeroUrl("magical-girl") || "/skins/minigames/magical-girl.webp",
      accent: "#c084fc",
    },
    {
      ...copy.integratedRewards.cards[2],
      bg: getLandingV2BackgroundUrl("neon-droid"),
      hero: getKidHubV2HeroUrl("neon-droid") || "/skins/minigames/panda-girl.webp",
      accent: "#34d399",
    },
  ];

  return (
    <div
      id="adventure-world"
      style={{
        position: "relative",
        background: "linear-gradient(180deg, #07152e 0%, #0b1e42 42%, #081734 100%)",
        color: "#ffffff",
        scrollMarginTop: "4rem",
      }}
    >
      {/* ── 7. Adventure Hero — the panorama starts behind the wave, so the wave forms its top edge ── */}
      {/* Phones: artwork above, text below — so the headline never covers the heroes */}
      <style>{`
        @media (max-width: 640px) {
          .lc2-adv-hero { min-height: 0 !important; padding-top: 44px !important; }
          .lc2-adv-art {
            position: relative !important; flex: none; height: auto !important;
            width: calc(100% + 2rem) !important; max-width: none; margin: 0 -1rem;
            aspect-ratio: 1.1; object-position: 90% top !important;
            -webkit-mask-image: linear-gradient(180deg, transparent, #000 14%, #000 82%, transparent);
            mask-image: linear-gradient(180deg, transparent, #000 14%, #000 82%, transparent);
          }
          .lc2-adv-shade, .lc2-adv-spacer { display: none; }
          .lc2-adventure-hero-grid { min-height: 0 !important; margin-top: -8px !important; }
        }
      `}</style>
      <section
        className="lc2-adv-hero"
        style={{
          position: "relative",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          // Follow the panorama's 1600×708 ratio on wide screens so the dragon is not cropped
          minHeight: "min(44.25vw, 1000px)",
          marginTop: -2,
          padding: "calc(clamp(72px, 9vw, 138px) + clamp(3.25rem, 6vw, 5.5rem)) 1rem clamp(4.25rem, 7vw, 6.5rem)",
        }}
      >
        <svg
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "clamp(72px, 9vw, 138px)", display: "block", zIndex: 1, pointerEvents: "none" }}
        >
          <defs>
            <clipPath id="lc2-adventure-wave">
              <path d="M0,0 L1440,0 L1440,26 C1170,128 930,-16 690,66 C450,148 220,150 0,44 Z" />
            </clipPath>
          </defs>
          <path d="M0,0 L1440,0 L1440,26 C1170,128 930,-16 690,66 C450,148 220,150 0,44 Z" fill="#FFF3E6" />
          <path
            d="M0,62 C230,158 470,136 720,56 C970,-24 1210,118 1440,18 L1440,162 L0,162 Z"
            fill="rgba(7, 21, 46, 0.14)"
            clipPath="url(#lc2-adventure-wave)"
          />
        </svg>

        {/* Full-bleed Adventure World panorama (left sky open for headline, vivid castle & heroes on right) */}
        <img
          className="lc2-adv-art"
          src="/images/landing-adventure-hero.webp"
          alt="Little Champs Abenteuerwelt"
          loading="lazy"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: "72% top",
            pointerEvents: "none",
          }}
        />
        <div
          className="lc2-adv-shade"
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(90deg, rgba(7, 21, 46, 0.86) 0%, rgba(7, 21, 46, 0.56) 38%, rgba(7, 21, 46, 0.08) 66%, rgba(7, 21, 46, 0) 100%), linear-gradient(180deg, rgba(7, 21, 46, 0.2) 0%, rgba(7, 21, 46, 0) 14%, rgba(7, 21, 46, 0) 76%, #07152e 100%)",
            pointerEvents: "none",
          }}
        />

        <div
          className="lc2-adventure-hero-grid"
          style={{
            position: "relative",
            zIndex: 2,
            width: "100%",
            maxWidth: 1180,
            margin: "0 auto",
            minHeight: "clamp(260px, 34vw, 380px)",
          }}
        >
          {/* Left headline — strictly constrained to the open left sky so text never overlaps the characters */}
          <div style={{ maxWidth: "min(400px, 100%)" }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
              <SparkAccent color="#ff8a1f" />
              <span
                style={{
                  fontSize: "0.82rem",
                  fontWeight: 800,
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  color: "#7dd3fc",
                }}
              >
                Little Champs World
              </span>
            </div>

            <h2
              className="lc2-display"
              style={{
                fontSize: "clamp(2rem, 4.2vw, 3.6rem)",
                fontWeight: 800,
                lineHeight: 1.07,
                color: "#ffffff",
                marginBottom: "0.9rem",
                textShadow: "0 6px 28px rgba(0, 0, 0, 0.55)",
              }}
            >
              {copy.adventureHero.titleLine1}
              <br />
              <span style={{ color: "#7dd3fc" }}>{copy.adventureHero.titleLine2}</span>
            </h2>

            <p
              style={{
                fontSize: "clamp(0.98rem, 1.8vw, 1.14rem)",
                fontWeight: 700,
                color: "rgba(255, 255, 255, 0.96)",
                marginBottom: "0.65rem",
                lineHeight: 1.48,
                maxWidth: 360,
                textShadow: "0 2px 12px rgba(0, 0, 0, 0.55)",
              }}
            >
              {copy.adventureHero.subtitle}
            </p>
            <p
              style={{
                fontSize: "clamp(0.88rem, 1.5vw, 0.98rem)",
                color: "rgba(226, 232, 240, 0.92)",
                lineHeight: 1.6,
                maxWidth: 350,
                textShadow: "0 2px 10px rgba(0, 0, 0, 0.5)",
              }}
            >
              {copy.adventureHero.body}
            </p>
          </div>

          {/* Right column stays open so the Adventure World panorama & heroes shine unobstructed */}
          <div className="lc2-adv-spacer" style={{ minHeight: "clamp(140px, 22vw, 220px)" }} aria-hidden="true" />
        </div>
      </section>

      {/* ── 8. Integrated Rewards ("Jede Aufgabe öffnet eine neue Welt.") ── */}
      <section style={{ position: "relative", padding: "3.5rem 1rem 4.25rem", zIndex: 2 }}>
        <div style={{ maxWidth: 1160, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
            <h2
              className="lc2-display"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                flexWrap: "wrap",
                gap: 10,
                fontSize: "clamp(1.85rem, 4.2vw, 3rem)",
                fontWeight: 800,
                color: "#ffffff",
                marginBottom: "0.6rem",
              }}
            >
              <SparkAccent color="#ff8a1f" />
              <span>
                {copy.integratedRewards.title.replace(copy.integratedRewards.titleAccent, "")}
                <span style={{ color: "#7dd3fc" }}>{copy.integratedRewards.titleAccent}</span>
              </span>
              <SparkAccent color="#ff8a1f" flip />
            </h2>
            <p style={{ color: "rgba(219, 234, 254, 0.88)", fontSize: "1.08rem" }}>
              {copy.integratedRewards.subtitle}
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: "1.35rem",
            }}
          >
            {worldCards.map((card) => (
              <div
                key={card.title}
                className="lc2-world-card"
                style={{
                  position: "relative",
                  borderRadius: 24,
                  overflow: "hidden",
                  minHeight: 270,
                  border: `1.5px solid ${card.accent}66`,
                  boxShadow: "0 20px 44px -18px rgba(0, 0, 0, 0.6)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "flex-end",
                  padding: "1.4rem",
                }}
              >
                <img
                  src={card.bg}
                  alt=""
                  loading="lazy"
                  style={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background:
                      "linear-gradient(180deg, rgba(7, 21, 46, 0.12) 0%, rgba(7, 21, 46, 0.42) 55%, rgba(7, 21, 46, 0.92) 100%)",
                  }}
                />
                <img
                  src={card.hero}
                  alt={card.title}
                  loading="lazy"
                  style={{
                    position: "relative",
                    zIndex: 2,
                    height: 152,
                    width: "auto",
                    margin: "0 auto 8px",
                    objectFit: "contain",
                    filter: "drop-shadow(0 12px 22px rgba(0, 0, 0, 0.55))",
                  }}
                />
                <div style={{ position: "relative", zIndex: 2, textAlign: "center" }}>
                  <h3
                    className="lc2-fredoka"
                    style={{ fontSize: "1.35rem", fontWeight: 700, color: "#ffffff", marginBottom: 4 }}
                  >
                    {card.title}
                  </h3>
                  <p style={{ fontSize: "0.88rem", color: "rgba(226, 232, 240, 0.88)", lineHeight: 1.45 }}>
                    {card.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Subtle closing note with cyan spark accents */}
          <div style={{ textAlign: "center", marginTop: "2rem" }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                flexWrap: "wrap",
                gap: 8,
                fontSize: "clamp(0.9rem, 1.3vw, 0.98rem)",
                fontWeight: 600,
                color: "rgba(219, 234, 254, 0.9)",
              }}
            >
              <SparkAccent color="#22d3ee" />
              <span>{copy.integratedRewards.counter}</span>
              <SparkAccent color="#22d3ee" flip />
            </div>
          </div>
        </div>
      </section>

      {/* ── 9. Interactive Skin Preview ("Dein Held. Deine Welt. Dein Abenteuer.") ── */}
      <section
        id="skin-preview"
        style={{
          position: "relative",
          padding: "4.5rem 1rem",
          overflow: "hidden",
          borderTop: "1px solid rgba(56, 189, 248, 0.16)",
          borderBottom: "1px solid rgba(56, 189, 248, 0.16)",
        }}
      >
        {/* Crossfading full-bleed original landscape background */}
        <img
          key={selectedBgUrl}
          src={selectedBgUrl}
          alt=""
          loading="lazy"
          className="lc2-crossfade lc2-skin-section-bg"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            opacity: 0.34,
            pointerEvents: "none",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(circle at 50% 45%, rgba(9, 26, 56, 0.45) 0%, rgba(7, 21, 46, 0.92) 78%)",
            pointerEvents: "none",
          }}
        />

        <div style={{ position: "relative", zIndex: 2, maxWidth: 1180, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
            <h2
              className="lc2-display"
              style={{
                fontSize: "clamp(1.75rem, 3.6vw, 2.55rem)",
                fontWeight: 800,
                color: "#ffffff",
                maxWidth: 780,
                margin: "0 auto",
                lineHeight: 1.18,
              }}
            >
              {copy.skinPreview.title}
            </h2>
            {copy.skinPreview.subtitle && (
              <p style={{ color: "rgba(219, 234, 254, 0.9)", fontSize: "1.08rem", marginTop: "0.5rem" }}>
                {copy.skinPreview.subtitle}
              </p>
            )}
          </div>

          <div className="lc2-skin-preview-grid">
            {/* Left (Desktop) / Bottom (Mobile): 8-Skin Gallery Picker */}
            <div className="lc2-skin-picker-col">
              <div
                style={{
                  fontSize: "0.84rem",
                  fontWeight: 800,
                  color: "#7dd3fc",
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  marginBottom: 12,
                }}
              >
                {copy.skinPreview.chooseHero}
              </div>

              <div className="lc2-skin-picker-list" role="listbox" aria-label={copy.skinPreview.chooseHero}>
                {SHOWCASE_SKINS.map((skin) => {
                  const active = skin.id === selectedSkin.id;
                  const url = getKidHubV2HeroUrl(skin.id) || `/skins/minigames/${skin.id}.webp`;
                  const label = getSkinName(skin.id);
                  return (
                    <button
                      key={skin.id}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => setSelectedSkinId(skin.id)}
                      data-testid={`button-preview-skin-${skin.id}`}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: 6,
                        padding: "10px 8px",
                        borderRadius: 18,
                        cursor: "pointer",
                        minWidth: 88,
                        background: active
                          ? "rgba(255, 255, 255, 0.18)"
                          : "rgba(10, 25, 54, 0.65)",
                        backdropFilter: "blur(10px)",
                        border: active
                          ? `2px solid ${skin.accent}`
                          : "1px solid rgba(255, 255, 255, 0.16)",
                        boxShadow: active ? `0 0 22px -6px ${skin.accent}` : "none",
                        transition: "all 0.2s ease",
                      }}
                    >
                      <img
                        src={url}
                        alt={label}
                        loading="lazy"
                        style={{ width: 52, height: 52, objectFit: "contain" }}
                      />
                      <span
                        style={{
                          fontSize: "0.72rem",
                          fontWeight: 800,
                          color: "#ffffff",
                          maxWidth: 84,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <p style={{ marginTop: 12, fontSize: "0.8rem", color: "rgba(203, 213, 225, 0.8)" }}>
                {copy.skinPreview.demoNote}
              </p>
            </div>

            {/* Center: Live V2 Kid Board Smartphone Mockup */}
            <div className="lc2-skin-phone-col">
              <V2PhoneMockup
                mode="kid"
                skin={selectedSkin}
                skinName={getSkinName(selectedSkin.id)}
                copy={copy.phone}
                theme="dark"
              />
            </div>

            {/* Right: Large transparent original hero matching selected world */}
            <div className="lc2-skin-hero-col" style={{ textAlign: "center" }}>
              <div
                className="lc2-skin-hero-stage"
                style={{
                  position: "relative",
                  flexDirection: "column",
                  alignItems: "center",
                }}
              >
                <img
                  key={selectedBgUrl}
                  src={selectedBgUrl}
                  alt=""
                  loading="lazy"
                  className="lc2-skin-stage-bg"
                />
                <div
                  style={{
                    position: "absolute",
                    inset: "12%",
                    borderRadius: "50%",
                    background: `radial-gradient(circle, ${selectedSkin.accent}55 0%, transparent 70%)`,
                    filter: "blur(26px)",
                    pointerEvents: "none",
                  }}
                />
                <img
                  key={selectedHeroUrl}
                  src={selectedHeroUrl}
                  alt={getSkinName(selectedSkin.id)}
                  className="lc2-crossfade lc2-float-gentle"
                  style={{
                    position: "relative",
                    zIndex: 2,
                    height: "clamp(200px, 28vw, 310px)",
                    width: "auto",
                    objectFit: "contain",
                    filter: "drop-shadow(0 24px 36px rgba(0, 0, 0, 0.6))",
                  }}
                />
                <div
                  style={{
                    marginTop: 12,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "7px 18px",
                    borderRadius: 999,
                    background: "rgba(10, 25, 54, 0.78)",
                    backdropFilter: "blur(10px)",
                    border: `1.5px solid ${selectedSkin.border}`,
                    color: "#ffffff",
                    fontWeight: 800,
                    fontSize: "0.95rem",
                  }}
                >
                  <Sparkles style={{ width: 15, height: 15, color: selectedSkin.accent }} />
                  {getSkinName(selectedSkin.id)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 10 & 11. Warm Cream Double-Card Panel: Legacy (48★ / 12 Heroes) + Minigames Carousel ── */}
      <section style={{ position: "relative", padding: "4rem 1rem 5rem", zIndex: 2 }}>
        <div
          style={{
            maxWidth: 1180,
            margin: "0 auto",
            borderRadius: 32,
            background: "#FFFAF5",
            color: "#10223E",
            padding: "clamp(1.5rem, 3.5vw, 2.75rem)",
            boxShadow: "0 28px 70px -24px rgba(0, 0, 0, 0.65)",
            border: "1px solid rgba(255, 255, 255, 0.85)",
          }}
        >
          <div className="lc2-double-panel-grid">
            {/* 10. Left: 48 Stars · 12 Legacy Heroes */}
            <div>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                <SparkAccent color="#ff7b1c" />
                <span style={{ fontSize: "0.78rem", fontWeight: 800, color: "#d24500", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                  Little Champs Legacy
                </span>
              </div>
              <h2 className="lc2-display" style={{ fontSize: "clamp(1.65rem, 3vw, 2.25rem)", fontWeight: 800, lineHeight: 1.15, marginBottom: 8 }}>
                {copy.legacy.title.replace(copy.legacy.titleAccent, "")}
                <span style={{ color: "#FF6106" }}>{copy.legacy.titleAccent}</span>
              </h2>
              <p style={{ color: "#526074", fontSize: "0.98rem", lineHeight: 1.6, marginBottom: 20 }}>
                {copy.legacy.subtitle}
              </p>

              {/* Visual 4-stars -> 1 Legacy Hero unlock progression */}
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: 10,
                  padding: "12px 16px",
                  borderRadius: 18,
                  background: "linear-gradient(135deg, #fff6e0 0%, #fffbf0 100%)",
                  border: "1px solid #f5d89a",
                  marginBottom: 18,
                }}
              >
                <Star style={{ width: 22, height: 22, color: "#f59e0b", fill: "#fbbf24" }} />
                <ArrowRight style={{ width: 16, height: 16, color: "#0daae5" }} />
                <div style={{ display: "inline-flex", gap: 2 }}>
                  {[1, 2, 3, 4].map((n) => (
                    <Star key={n} style={{ width: 20, height: 20, color: "#f59e0b", fill: "#fbbf24" }} />
                  ))}
                </div>
                <ArrowRight style={{ width: 16, height: 16, color: "#0daae5" }} />
                <span style={{ fontSize: "0.84rem", fontWeight: 800, color: "#92400e" }}>
                  {copy.legacy.perHero}
                </span>
                <span
                  style={{
                    marginLeft: "auto",
                    padding: "3px 10px",
                    borderRadius: 999,
                    background: "#ffffff",
                    border: "1px solid #f5d89a",
                    fontSize: "0.75rem",
                    fontWeight: 800,
                    color: "#10223E",
                  }}
                >
                  {copy.legacy.allTwelve}
                </span>
              </div>

              {/* Scrollable showcase: first 3 Legacy Heroes revealed, remaining 9 as mystery ? cards */}
              <div
                className="lc2-scroll-strip"
                style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 8 }}
              >
                {LEGACY_SKIN_ORDER.map((legacyId, index) => {
                  const revealed = index < 3;
                  const url = getKidHubV2HeroUrl(legacyId) || "";
                  const name = getSkinName(legacyId);
                  return (
                    <div
                      key={legacyId}
                      style={{
                        flex: "0 0 auto",
                        width: 96,
                        borderRadius: 18,
                        padding: "10px 6px 8px",
                        background: revealed
                          ? "linear-gradient(180deg, #ffffff 0%, #fff8e8 100%)"
                          : "linear-gradient(180deg, #fffdf7 0%, #fef3d4 100%)",
                        border: revealed
                          ? "1px solid #f2dfb8"
                          : "1.5px dashed #e6be6a",
                        textAlign: "center",
                        boxShadow: revealed
                          ? "0 8px 18px -12px rgba(180, 120, 20, 0.35)"
                          : "0 8px 16px -14px rgba(180, 120, 20, 0.28)",
                      }}
                    >
                      {revealed ? (
                        <img
                          src={url}
                          alt={name}
                          loading="lazy"
                          style={{ width: 66, height: 66, objectFit: "contain", margin: "0 auto 4px" }}
                        />
                      ) : (
                        <div
                          aria-hidden="true"
                          className="lc2-fredoka"
                          style={{
                            width: 66,
                            height: 66,
                            margin: "0 auto 4px",
                            borderRadius: 16,
                            background: "linear-gradient(145deg, #fde68a 0%, #f59e0b 100%)",
                            boxShadow: "inset 0 2px 6px rgba(255,255,255,0.55), 0 6px 14px -8px rgba(217, 119, 6, 0.55)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "2rem",
                            fontWeight: 700,
                            color: "#ffffff",
                            textShadow: "0 2px 6px rgba(146, 64, 14, 0.45)",
                          }}
                        >
                          ?
                        </div>
                      )}
                      <div
                        style={{
                          fontSize: "0.7rem",
                          fontWeight: 800,
                          color: revealed ? "#10223E" : "#92400e",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {revealed ? name : "???"}
                      </div>
                      <div style={{ fontSize: "0.64rem", fontWeight: 800, color: "#d97706", marginTop: 2 }}>
                        {(index + 1) * 4} ★
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 11. Right: 12 Learning & Minigames Gaming Carousel */}
            <div>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                <SparkAccent color="#0daae5" />
                <span style={{ fontSize: "0.78rem", fontWeight: 800, color: "#0369a1", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                  12 Minispiele
                </span>
              </div>
              <h2 className="lc2-display" style={{ fontSize: "clamp(1.65rem, 3vw, 2.25rem)", fontWeight: 800, lineHeight: 1.15, marginBottom: 8 }}>
                {copy.minigames.title}
              </h2>
              <p style={{ color: "#526074", fontSize: "0.98rem", lineHeight: 1.6, marginBottom: 20 }}>
                {copy.minigames.subtitle}
              </p>

              {/* Horizontal scrollable carousel: first 3 revealed, remaining 9 as mystery ? cards */}
              <div
                className="lc2-scroll-strip"
                style={{ display: "flex", gap: 12, overflowX: "auto", paddingBottom: 10 }}
              >
                {MINIGAMES_CATALOG.map((game, index) => {
                  const revealed = index < 3;
                  const title = t(game.titleKey, { defaultValue: game.defaultTitle });
                  const badge = t(game.badgeKey, { defaultValue: game.defaultBadge });
                  return (
                    <div
                      key={game.id}
                      className="lc2-game-card"
                      style={{
                        flex: "0 0 auto",
                        width: 158,
                        borderRadius: 20,
                        overflow: "hidden",
                        background: revealed ? "#ffffff" : "#f8fafc",
                        border: revealed ? "1px solid #ecd9c6" : "1.5px dashed #cbd5e1",
                        boxShadow: "0 12px 24px -16px rgba(16, 34, 62, 0.28)",
                      }}
                    >
                      <div
                        style={{
                          position: "relative",
                          aspectRatio: "4 / 3",
                          overflow: "hidden",
                          background: revealed
                            ? "#0d1f3c"
                            : "radial-gradient(circle at 50% 42%, #1d4685 0%, #0d1f3c 78%)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {revealed ? (
                          <img
                            src={`/minigame-covers/${game.id}.webp`}
                            alt={title}
                            loading="lazy"
                            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                          />
                        ) : (
                          <div
                            aria-hidden="true"
                            className="lc2-fredoka"
                            style={{
                              width: 56,
                              height: 56,
                              borderRadius: 18,
                              background: "rgba(56, 189, 248, 0.16)",
                              border: "1.5px solid rgba(125, 211, 252, 0.45)",
                              boxShadow: "0 0 24px rgba(56, 189, 248, 0.24)",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: "2rem",
                              fontWeight: 700,
                              color: "#7dd3fc",
                            }}
                          >
                            ?
                          </div>
                        )}
                        <span
                          style={{
                            position: "absolute",
                            top: 8,
                            right: 8,
                            padding: "2px 8px",
                            borderRadius: 999,
                            background: "rgba(16, 34, 62, 0.84)",
                            color: "#fde68a",
                            fontSize: "0.66rem",
                            fontWeight: 800,
                          }}
                        >
                          {copy.minigames.starsBadge.replace("{{count}}", String(game.unlockStars))}
                        </span>
                      </div>
                      <div style={{ padding: "10px 10px 12px" }}>
                        <div
                          className="lc2-fredoka"
                          style={{
                            fontSize: "0.9rem",
                            fontWeight: 700,
                            color: revealed ? "#10223E" : "#475569",
                            lineHeight: 1.2,
                            marginBottom: 3,
                          }}
                        >
                          {revealed ? title : "???"}
                        </div>
                        <div style={{ fontSize: "0.7rem", fontWeight: 700, color: revealed ? "#0369a1" : "#94a3b8" }}>
                          {revealed ? badge : "• • •"}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom pronounced wavy S-curve transitioning back to warm #FFFAF5 */}
      <div style={{ lineHeight: 0, overflow: "hidden", marginTop: -2, marginBottom: -2, position: "relative", zIndex: 1 }} aria-hidden="true">
        <svg
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
          style={{ width: "100%", height: "clamp(72px, 9vw, 138px)", display: "block" }}
        >
          <path
            d="M0,48 C240,148 480,140 720,62 C960,-16 1200,124 1440,28 L1440,162 L0,162 Z"
            fill="#FFFAF5"
          />
        </svg>
      </div>
    </div>
  );
}

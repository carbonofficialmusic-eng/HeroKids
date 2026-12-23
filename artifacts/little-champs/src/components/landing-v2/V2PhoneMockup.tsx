import {
  ChevronRight,
  Coins,
  Gamepad2,
  Star,
  Target,
  Trophy,
  MessageSquare,
} from "lucide-react";
import { getKidHubV2HeroUrl } from "@/lib/kid-starter-media";
import logoUrl from "@assets/littlechamps_logo_opt.webp";
import familyGoalsIcon from "@assets/family-goals-icon.png";
import {
  getLandingV2BackgroundUrl,
  type LandingV2Copy,
  type ShowcaseSkin,
} from "./landing-v2-copy";

interface PhoneMockupProps {
  mode: "kid" | "parent";
  skin: ShowcaseSkin;
  skinName: string;
  copy: LandingV2Copy["phone"];
  theme?: "light" | "dark";
  compact?: boolean;
}

/**
 * Authentic V2 Smartphone Mockup faithfully mirroring KidHubV2Home
 * (real translucent glass cards, original /nav-icons/ artwork, progress strips,
 * free-standing transparent hero cutout, and "Little Champs" in the header).
 */
export function V2PhoneMockup({
  skin,
  skinName,
  copy,
  theme = "light",
  compact = false,
}: PhoneMockupProps) {
  const bgUrl = getLandingV2BackgroundUrl(skin.id);
  const heroUrl = getKidHubV2HeroUrl(skin.id) || `/skins/minigames/${skin.id}.webp`;
  const isDark = theme === "dark";

  const starPct = Math.min(100, Math.max(8, Math.round((skin.stars / 48) * 100)));
  const gamesPct = Math.min(100, Math.max(10, Math.round((skin.games / 12) * 100)));

  const glassStyle = {
    background: isDark ? "rgba(18, 28, 44, 0.66)" : "rgba(24, 36, 54, 0.54)",
    border: isDark
      ? "1px solid rgba(255, 255, 255, 0.28)"
      : "1px solid rgba(255, 255, 255, 0.44)",
    boxShadow: isDark
      ? "0 8px 20px rgba(6, 12, 24, 0.36), inset 0 1px 0 rgba(255, 255, 255, 0.22)"
      : "0 8px 20px rgba(15, 28, 46, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.34)",
    backdropFilter: "blur(10px)",
    WebkitBackdropFilter: "blur(10px)",
  } as const;

  const textShadow = "0 1px 4px rgba(0, 0, 0, 0.68)";
  const heroNameShadow =
    "0 2px 6px rgba(0, 0, 0, 0.82), 0 0 2px rgba(0, 0, 0, 0.92), 0 4px 14px rgba(0, 0, 0, 0.45)";

  return (
    <div
      className="lc2-phone-bezel"
      style={{
        width: "100%",
        maxWidth: compact ? 286 : 326,
        margin: "0 auto",
        borderRadius: compact ? "2.25rem" : "2.55rem",
        padding: compact ? 8 : 10,
        background: "linear-gradient(155deg, #273751 0%, #0d1629 100%)",
        boxShadow: isDark
          ? "0 28px 64px -18px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(255,255,255,0.16) inset"
          : "0 28px 60px -20px rgba(16, 34, 62, 0.42), 0 0 0 1px rgba(255,255,255,0.16) inset",
      }}
    >
      <div
        style={{
          position: "relative",
          overflow: "hidden",
          borderRadius: compact ? "1.75rem" : "2rem",
          background: "#0a1730",
          minHeight: compact ? 488 : 548,
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Full-bleed original app skin background shining through glass cards */}
        <img
          key={bgUrl}
          src={bgUrl}
          alt=""
          loading="lazy"
          className="lc2-crossfade"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            opacity: isDark ? 0.82 : 0.88,
            pointerEvents: "none",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: isDark
              ? "linear-gradient(180deg, rgba(8, 18, 38, 0.34) 0%, rgba(8, 18, 38, 0.24) 48%, rgba(8, 18, 38, 0.56) 100%)"
              : "linear-gradient(180deg, rgba(12, 24, 44, 0.22) 0%, rgba(12, 24, 44, 0.14) 50%, rgba(12, 24, 44, 0.44) 100%)",
            pointerEvents: "none",
          }}
        />

        {/* Top Dynamic Island + Authentic App Header Bar */}
        <div
          style={{
            position: "relative",
            zIndex: 3,
            background: "rgba(12, 22, 40, 0.52)",
            backdropFilter: "blur(10px)",
            WebkitBackdropFilter: "blur(10px)",
            borderBottom: "1px solid rgba(255, 255, 255, 0.16)",
            padding: compact ? "7px 11px 7px" : "8px 13px 8px",
          }}
        >
          <div
            style={{
              width: compact ? 64 : 74,
              height: compact ? 15 : 17,
              borderRadius: 999,
              background: "#070c18",
              margin: "0 auto 6px",
            }}
          />
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 6,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
              <img
                src={logoUrl}
                alt="Little Champs"
                style={{ width: 20, height: 20, borderRadius: 6, objectFit: "contain", flexShrink: 0 }}
              />
              <span
                className="lc2-fredoka"
                style={{
                  fontSize: compact ? "0.74rem" : "0.8rem",
                  fontWeight: 700,
                  color: "#ffffff",
                  textShadow,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                Little Champs
              </span>
            </div>

            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                padding: "2px 8px",
                borderRadius: 999,
                background: "rgba(15, 28, 48, 0.65)",
                border: "1px solid rgba(255, 255, 255, 0.24)",
                fontSize: "0.62rem",
                fontWeight: 800,
                color: "#fde68a",
                whiteSpace: "nowrap",
              }}
            >
              <Coins style={{ width: 11, height: 11, color: "#fbbf24" }} />
              <span>{skin.points}</span>
            </div>
          </div>
        </div>

        {/* Authentic KidHubV2Home Content */}
        <div
          style={{
            position: "relative",
            zIndex: 2,
            padding: compact ? "4px 10px 12px" : "6px 12px 14px",
            display: "flex",
            flexDirection: "column",
            gap: compact ? 7 : 8,
            flex: 1,
          }}
        >
          {/* 1. Free-standing transparent Hero Cutout on left + centered User Name ("Little Champs") */}
          <div
            style={{
              position: "relative",
              display: "flex",
              alignItems: "center",
              minHeight: compact ? 74 : 84,
            }}
          >
            <div
              style={{
                position: "relative",
                zIndex: 3,
                marginBottom: -12,
                width: compact ? 74 : 84,
                height: compact ? 84 : 96,
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <img
                key={heroUrl}
                src={heroUrl}
                alt={skinName}
                className="lc2-crossfade"
                style={{
                  maxHeight: "100%",
                  maxWidth: "100%",
                  width: "auto",
                  height: "auto",
                  objectFit: "contain",
                  objectPosition: "bottom",
                  filter: "drop-shadow(0 6px 12px rgba(0,0,0,0.45))",
                }}
              />
            </div>

            <div
              style={{
                flex: 1,
                minWidth: 0,
                textAlign: "center",
                paddingRight: compact ? 10 : 14,
              }}
            >
              <div
                className="lc2-fredoka"
                style={{
                  fontSize: compact ? "1.22rem" : "1.38rem",
                  fontWeight: 700,
                  color: "#ffffff",
                  lineHeight: 1.08,
                  textShadow: heroNameShadow,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                Little Champs
              </div>
              <div
                style={{
                  marginTop: 3,
                  display: "inline-block",
                  padding: "1px 8px",
                  borderRadius: 999,
                  background: "rgba(12, 22, 40, 0.56)",
                  border: `1px solid ${skin.border}`,
                  color: "#f8fafc",
                  fontSize: "0.6rem",
                  fontWeight: 700,
                  maxWidth: "100%",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {skinName}
              </div>
            </div>
          </div>

          {/* 2. Top 3-Card Counter Strip: Legacy-Sterne | Minispiele | Deine Punkte */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 6 }}>
            {/* Stars */}
            <div
              style={{
                ...glassStyle,
                borderRadius: 14,
                padding: compact ? "7px 5px" : "8px 6px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 3,
                textAlign: "center",
              }}
            >
              <Star
                style={{
                  width: compact ? 17 : 19,
                  height: compact ? 17 : 19,
                  color: "#fcd34d",
                  fill: "#fbbf24",
                  filter: "drop-shadow(0 2px 6px rgba(251,191,36,0.55))",
                }}
              />
              <div style={{ lineHeight: 1.08 }}>
                <div
                  className="lc2-fredoka"
                  style={{
                    fontSize: compact ? "0.86rem" : "0.94rem",
                    fontWeight: 700,
                    color: "#fde68a",
                    textShadow,
                  }}
                >
                  {skin.stars}/48
                </div>
                <div style={{ fontSize: "0.56rem", fontWeight: 700, color: "rgba(255,255,255,0.92)", textShadow }}>
                  {copy.stars}
                </div>
              </div>
              <div
                style={{
                  height: 3.5,
                  width: "100%",
                  borderRadius: 999,
                  background: "rgba(255,255,255,0.22)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${starPct}%`,
                    borderRadius: 999,
                    background: "linear-gradient(90deg, #fcd34d, #facc15)",
                  }}
                />
              </div>
            </div>

            {/* Minigames */}
            <div
              style={{
                ...glassStyle,
                borderRadius: 14,
                padding: compact ? "7px 5px" : "8px 6px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 3,
                textAlign: "center",
              }}
            >
              <Gamepad2
                style={{
                  width: compact ? 17 : 19,
                  height: compact ? 17 : 19,
                  color: "#67e8f9",
                  filter: "drop-shadow(0 2px 6px rgba(34,211,238,0.55))",
                }}
              />
              <div style={{ lineHeight: 1.08 }}>
                <div
                  className="lc2-fredoka"
                  style={{
                    fontSize: compact ? "0.86rem" : "0.94rem",
                    fontWeight: 700,
                    color: "#67e8f9",
                    textShadow,
                  }}
                >
                  {skin.games}/12
                </div>
                <div style={{ fontSize: "0.56rem", fontWeight: 700, color: "rgba(255,255,255,0.92)", textShadow }}>
                  {copy.games}
                </div>
              </div>
              <div
                style={{
                  height: 3.5,
                  width: "100%",
                  borderRadius: 999,
                  background: "rgba(255,255,255,0.22)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${gamesPct}%`,
                    borderRadius: 999,
                    background: "linear-gradient(90deg, #67e8f9, #38bdf8)",
                  }}
                />
              </div>
            </div>

            {/* Points */}
            <div
              style={{
                ...glassStyle,
                borderRadius: 14,
                padding: compact ? "7px 5px" : "8px 6px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 3,
                textAlign: "center",
              }}
            >
              <Coins
                style={{
                  width: compact ? 17 : 19,
                  height: compact ? 17 : 19,
                  color: "#fcd34d",
                  filter: "drop-shadow(0 2px 6px rgba(251,191,36,0.55))",
                }}
              />
              <div style={{ lineHeight: 1.08 }}>
                <div
                  className="lc2-fredoka"
                  style={{
                    fontSize: compact ? "0.86rem" : "0.94rem",
                    fontWeight: 700,
                    color: "#fde68a",
                    textShadow,
                  }}
                >
                  {skin.points}
                </div>
                <div style={{ fontSize: "0.56rem", fontWeight: 700, color: "rgba(255,255,255,0.92)", textShadow }}>
                  {copy.points}
                </div>
              </div>
              <div style={{ fontSize: "0.5rem", fontWeight: 600, color: "rgba(255,255,255,0.8)", textShadow }}>
                {skin.points + 560} ★
              </div>
            </div>
          </div>

          {/* 3. Authentic Primary Hero Tiles: Aufgaben & Belohnungen (real /nav-icons/ artwork + exact V2 gradients) */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {/* Aufgaben tile */}
            <div
              style={{
                borderRadius: 18,
                padding: compact ? "10px 7px 9px" : "12px 8px 10px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 5,
                textAlign: "center",
                background:
                  "radial-gradient(circle at 50% 26%, rgba(56, 189, 248, 0.54) 0%, rgba(16, 76, 108, 0.72) 54%, rgba(12, 46, 72, 0.84) 100%)",
                border: "1.5px solid rgba(103, 232, 249, 0.62)",
                boxShadow:
                  "0 10px 22px rgba(6, 18, 34, 0.38), 0 0 16px rgba(34, 211, 238, 0.16), inset 0 1px 0 rgba(207, 250, 254, 0.44)",
                backdropFilter: "blur(10px)",
                WebkitBackdropFilter: "blur(10px)",
              }}
            >
              <img
                src="/nav-icons/clipboard.png"
                alt=""
                style={{
                  width: compact ? 54 : 64,
                  height: compact ? 54 : 64,
                  objectFit: "contain",
                  filter: "drop-shadow(0 6px 14px rgba(0, 0, 0, 0.42))",
                }}
              />
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, width: "100%" }}>
                <span
                  className="lc2-fredoka"
                  style={{
                    fontSize: compact ? "0.96rem" : "1.06rem",
                    fontWeight: 700,
                    color: "#ffffff",
                    lineHeight: 1,
                    textShadow,
                  }}
                >
                  {copy.tasks}
                </span>
                <span
                  style={{
                    maxWidth: "100%",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    borderRadius: 999,
                    background: "rgba(2, 6, 23, 0.48)",
                    border: "1px solid rgba(103, 232, 249, 0.78)",
                    padding: "2px 8px",
                    fontSize: "0.58rem",
                    fontWeight: 800,
                    color: "#a5f3fc",
                  }}
                >
                  {copy.tasksOpen}
                </span>
              </div>
            </div>

            {/* Belohnungen tile */}
            <div
              style={{
                borderRadius: 18,
                padding: compact ? "10px 7px 9px" : "12px 8px 10px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 5,
                textAlign: "center",
                background: isDark
                  ? "radial-gradient(circle at 50% 26%, rgba(251, 191, 36, 0.56) 0%, rgba(138, 86, 26, 0.70) 54%, rgba(78, 46, 18, 0.82) 100%)"
                  : "radial-gradient(circle at 50% 26%, rgba(255, 138, 36, 0.54) 0%, rgba(176, 94, 22, 0.66) 56%, rgba(104, 52, 16, 0.76) 100%)",
                border: isDark
                  ? "1.5px solid rgba(253, 224, 71, 0.62)"
                  : "1.5px solid rgba(255, 186, 92, 0.74)",
                boxShadow:
                  "0 10px 22px rgba(6, 18, 34, 0.38), 0 0 16px rgba(251, 191, 36, 0.16), inset 0 1px 0 rgba(254, 249, 195, 0.44)",
                backdropFilter: "blur(10px)",
                WebkitBackdropFilter: "blur(10px)",
              }}
            >
              <img
                src="/nav-icons/shop.png"
                alt=""
                style={{
                  width: compact ? 54 : 64,
                  height: compact ? 54 : 64,
                  objectFit: "contain",
                  filter: "drop-shadow(0 6px 14px rgba(0, 0, 0, 0.42))",
                }}
              />
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, width: "100%" }}>
                <span
                  className="lc2-fredoka"
                  style={{
                    fontSize: compact ? "0.96rem" : "1.06rem",
                    fontWeight: 700,
                    color: "#ffffff",
                    lineHeight: 1,
                    textShadow,
                  }}
                >
                  {copy.rewards}
                </span>
                <span
                  style={{
                    maxWidth: "100%",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    borderRadius: 999,
                    background: "rgba(2, 6, 23, 0.48)",
                    border: "1px solid rgba(252, 211, 77, 0.78)",
                    padding: "2px 8px",
                    fontSize: "0.58rem",
                    fontWeight: 800,
                    color: "#fde68a",
                  }}
                >
                  {copy.rewardsReady}
                </span>
              </div>
            </div>
          </div>

          {/* 4. Full-Width Authentic Schatztruhe Bar with real /nav-icons/chest-closed.png + Golden Badge */}
          <div
            style={{
              ...glassStyle,
              borderRadius: 15,
              padding: compact ? "7px 10px" : "8px 11px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
              <img
                src="/nav-icons/chest-closed.png"
                alt=""
                style={{
                  width: compact ? 34 : 38,
                  height: compact ? 34 : 38,
                  objectFit: "contain",
                  flexShrink: 0,
                  filter: "drop-shadow(0 3px 8px rgba(251, 191, 36, 0.45))",
                }}
              />
              <div style={{ minWidth: 0, lineHeight: 1.15 }}>
                <div
                  className="lc2-fredoka"
                  style={{
                    fontSize: compact ? "0.86rem" : "0.94rem",
                    fontWeight: 700,
                    color: "#ffffff",
                    textShadow,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {copy.treasure}
                </div>
                <div
                  style={{
                    fontSize: "0.6rem",
                    fontWeight: 600,
                    color: "rgba(255,255,255,0.88)",
                    textShadow,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {copy.treasureSub}
                </div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 5, flexShrink: 0 }}>
              <span
                className="lc2-fredoka"
                style={{
                  minWidth: 23,
                  height: 23,
                  borderRadius: 8,
                  background: "rgba(168, 118, 28, 0.42)",
                  border: "1.5px solid rgba(250, 204, 21, 0.88)",
                  color: "#fef08a",
                  boxShadow: "0 2px 8px rgba(250, 204, 21, 0.3)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "0.72rem",
                  fontWeight: 700,
                }}
              >
                1
              </span>
              <ChevronRight style={{ width: 15, height: 15, color: "rgba(255,255,255,0.85)" }} />
            </div>
          </div>

          {/* 5. Authentic Bottom 4-Card Navigation Row: Familienziele | Pinnwand | Bonus | Bestenliste */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 5 }}>
            {[
              { icon: familyGoalsIcon, label: copy.familyGoals },
              { icon: "/nav-icons/pinboard.png", label: copy.pinboard },
              { icon: "/nav-icons/bonus.png", label: copy.bonus },
              { icon: "/nav-icons/trophy.png", label: copy.leaderboard },
            ].map((item) => (
              <div
                key={item.label}
                style={{
                  ...glassStyle,
                  borderRadius: 13,
                  padding: compact ? "6px 2px" : "7px 3px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 3,
                  textAlign: "center",
                  minWidth: 0,
                }}
              >
                <img
                  src={item.icon}
                  alt=""
                  style={{
                    width: compact ? 24 : 27,
                    height: compact ? 24 : 27,
                    objectFit: "contain",
                    filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.4))",
                  }}
                />
                <span
                  className="lc2-fredoka"
                  style={{
                    fontSize: "0.52rem",
                    fontWeight: 700,
                    color: "#ffffff",
                    lineHeight: 1.08,
                    textShadow,
                    maxWidth: "100%",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Clean responsive Desktop Web App browser frame showing the 2-column iPad/Desktop layout */
export function DesktopWebPreview({ copy }: { copy: LandingV2Copy["phone"] }) {
  const heroUrl = getKidHubV2HeroUrl("galaxy-scout") || "/skins/minigames/fox-girl.webp";
  return (
    <div
      style={{
        borderRadius: 22,
        overflow: "hidden",
        background: "#ffffff",
        border: "1px solid #ecd9c6",
        boxShadow: "0 24px 56px -22px rgba(16, 34, 62, 0.22)",
      }}
    >
      {/* Browser chrome */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 7,
          padding: "10px 16px",
          background: "#f8f3ec",
          borderBottom: "1px solid #ecd9c6",
        }}
      >
        <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#f87171" }} />
        <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#fbbf24" }} />
        <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#34d399" }} />
        <span
          style={{
            marginLeft: 10,
            padding: "3px 12px",
            borderRadius: 999,
            background: "#ffffff",
            border: "1px solid #e7d8c9",
            fontSize: "0.72rem",
            fontWeight: 700,
            color: "#526074",
          }}
        >
          littlechamps.net/dashboard
        </span>
      </div>

      {/* 2-column classic iPad/Desktop layout with adaptive glass cards */}
      <div
        style={{
          padding: "18px",
          background: "linear-gradient(135deg, #f0faff 0%, #fffaf5 55%, #fff3e6 100%)",
          display: "grid",
          gridTemplateColumns: "minmax(0, 1.55fr) minmax(0, 1fr)",
          gap: 14,
        }}
        className="lc2-desktop-mock-grid"
      >
        {/* Left main column */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "12px 14px",
              borderRadius: 16,
              background: "rgba(255,255,255,0.88)",
              border: "1px solid rgba(13,170,229,0.22)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <img src={heroUrl} alt="" style={{ width: 42, height: 42, objectFit: "contain" }} />
              <div>
                <div className="lc2-fredoka" style={{ fontWeight: 700, fontSize: "1rem", color: "#10223E" }}>
                  {copy.parentGreeting}
                </div>
                <div style={{ fontSize: "0.74rem", fontWeight: 700, color: "#526074" }}>
                  {copy.approvals}: 2 · {copy.points}: 580
                </div>
              </div>
            </div>
            <span
              style={{
                padding: "5px 12px",
                borderRadius: 999,
                background: "#ff5d00",
                color: "#fff",
                fontSize: "0.72rem",
                fontWeight: 800,
              }}
            >
              {copy.newTask}
            </span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {[
              { title: copy.tasks, badge: "4 / 6", color: "#0369a1", bg: "rgba(224,247,254,0.88)" },
              { title: copy.rewards, badge: copy.rewardsReady, color: "#c2410c", bg: "rgba(255,246,220,0.92)" },
            ].map((card) => (
              <div
                key={card.title}
                style={{
                  borderRadius: 16,
                  padding: "14px",
                  background: card.bg,
                  border: "1px solid rgba(255,255,255,0.9)",
                }}
              >
                <div className="lc2-fredoka" style={{ fontWeight: 700, fontSize: "0.95rem", color: "#10223E" }}>
                  {card.title}
                </div>
                <div style={{ marginTop: 6, fontSize: "0.76rem", fontWeight: 800, color: card.color }}>
                  {card.badge}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right sticky sidebar preview */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {[
            { icon: Target, label: copy.familyGoals, sub: "450 / 600 ★", color: "#0daae5" },
            { icon: MessageSquare, label: copy.pinboard, sub: "2", color: "#ff5d00" },
            { icon: Trophy, label: copy.leaderboard, sub: "#1", color: "#f59e0b" },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "10px 12px",
                  borderRadius: 14,
                  background: "rgba(255,255,255,0.88)",
                  border: "1px solid #ecd9c6",
                }}
              >
                <Icon style={{ width: 17, height: 17, color: item.color, flexShrink: 0 }} />
                <span style={{ fontSize: "0.78rem", fontWeight: 800, color: "#10223E", flex: 1 }}>
                  {item.label}
                </span>
                <span style={{ fontSize: "0.72rem", fontWeight: 800, color: "#526074" }}>{item.sub}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

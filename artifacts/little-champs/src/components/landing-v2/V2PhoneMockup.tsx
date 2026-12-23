import {
  CheckCircle2,
  ClipboardCheck,
  Coins,
  Gamepad2,
  Gem,
  Gift,
  Send,
  Sparkles,
  Star,
  Target,
  Trophy,
  MessageSquare,
} from "lucide-react";
import { getSkinBackgroundUrl } from "@/lib/skins";
import { getKidHubV2HeroUrl } from "@/lib/kid-starter-media";
import type { LandingV2Copy, ShowcaseSkin } from "./landing-v2-copy";

interface PhoneMockupProps {
  mode: "kid" | "parent";
  skin: ShowcaseSkin;
  skinName: string;
  copy: LandingV2Copy["phone"];
  theme?: "light" | "dark";
  compact?: boolean;
}

/**
 * Authentic, responsive V2 Smartphone Mockup built strictly with real HTML/CSS
 * and original Little Champs skin assets — translatable & dynamically skin-reactive.
 */
export function V2PhoneMockup({
  mode,
  skin,
  skinName,
  copy,
  theme = "light",
  compact = false,
}: PhoneMockupProps) {
  const bgUrl = getSkinBackgroundUrl(skin.id);
  const heroUrl = getKidHubV2HeroUrl(skin.id) || `/skins/minigames/${skin.id}.webp`;
  const isDark = theme === "dark";

  return (
    <div
      className="lc2-phone-bezel"
      style={{
        width: "100%",
        maxWidth: compact ? 278 : 318,
        margin: "0 auto",
        borderRadius: compact ? "2.15rem" : "2.45rem",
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
          borderRadius: compact ? "1.65rem" : "1.9rem",
          background: isDark ? "#0a1730" : "#eef8fd",
          minHeight: compact ? 452 : 520,
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Crossfading original app landscape background */}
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
            opacity: isDark ? 0.62 : 0.48,
            pointerEvents: "none",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: isDark
              ? "linear-gradient(180deg, rgba(8, 20, 46, 0.42) 0%, rgba(8, 20, 46, 0.62) 55%, rgba(8, 20, 46, 0.86) 100%)"
              : "linear-gradient(180deg, rgba(255, 250, 245, 0.45) 0%, rgba(242, 250, 255, 0.72) 58%, rgba(255, 250, 245, 0.9) 100%)",
            pointerEvents: "none",
          }}
        />

        {/* Dynamic Island notch */}
        <div
          style={{
            width: compact ? 68 : 80,
            height: compact ? 16 : 19,
            borderRadius: 999,
            background: "#09101f",
            margin: "8px auto 6px",
            position: "relative",
            zIndex: 3,
          }}
        />

        {/* Dashboard content */}
        <div
          style={{
            position: "relative",
            zIndex: 2,
            padding: compact ? "4px 11px 14px" : "6px 14px 16px",
            display: "flex",
            flexDirection: "column",
            gap: compact ? 8 : 10,
          }}
        >
          {/* Hero row */}
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: compact ? 58 : 68,
                height: compact ? 58 : 68,
                borderRadius: 18,
                background: isDark ? "rgba(15, 29, 58, 0.72)" : "rgba(255, 255, 255, 0.86)",
                border: `1.5px solid ${skin.border}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                boxShadow: `0 8px 18px -8px ${skin.accent}`,
                overflow: "hidden",
              }}
            >
              <img
                key={heroUrl}
                src={heroUrl}
                alt={skinName}
                className="lc2-crossfade"
                style={{ width: "90%", height: "90%", objectFit: "contain" }}
              />
            </div>
            <div style={{ minWidth: 0 }}>
              <div
                className="lc2-fredoka"
                style={{
                  fontSize: compact ? "1.1rem" : "1.28rem",
                  fontWeight: 700,
                  color: isDark ? "#ffffff" : "#10223E",
                  lineHeight: 1.1,
                  textShadow: isDark ? "0 2px 8px rgba(0,0,0,0.65)" : "none",
                }}
              >
                {mode === "kid" ? copy.kidGreeting : copy.parentGreeting}
              </div>
              <div
                style={{
                  marginTop: 4,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  padding: "2px 9px",
                  borderRadius: 999,
                  background: skin.accentSoft,
                  border: `1px solid ${skin.border}`,
                  color: isDark ? "#ffffff" : "#10223E",
                  fontSize: "0.66rem",
                  fontWeight: 800,
                  maxWidth: "100%",
                }}
              >
                <Sparkles style={{ width: 10, height: 10, color: skin.accent, flexShrink: 0 }} />
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {skinName}
                </span>
              </div>
            </div>
          </div>

          {/* 3-stat V2 glass bar */}
          <div
            style={{
              borderRadius: 15,
              padding: compact ? "7px 6px" : "9px 8px",
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              textAlign: "center",
              background: isDark ? "rgba(13, 28, 56, 0.72)" : "rgba(255, 255, 255, 0.86)",
              backdropFilter: "blur(12px)",
              border: isDark ? "1px solid rgba(255,255,255,0.16)" : "1px solid rgba(255,255,255,0.95)",
            }}
          >
            <div>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 3, fontWeight: 800, fontSize: compact ? "0.74rem" : "0.82rem", color: isDark ? "#fff" : "#10223E" }}>
                <Star style={{ width: 12, height: 12, color: "#ffb905", fill: "#ffb905" }} /> {skin.stars}/48
              </div>
              <div style={{ fontSize: "0.58rem", fontWeight: 700, color: isDark ? "rgba(255,255,255,0.72)" : "#526074" }}>{copy.stars}</div>
            </div>
            <div style={{ borderLeft: isDark ? "1px solid rgba(255,255,255,0.12)" : "1px solid rgba(16,34,62,0.08)", borderRight: isDark ? "1px solid rgba(255,255,255,0.12)" : "1px solid rgba(16,34,62,0.08)" }}>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 3, fontWeight: 800, fontSize: compact ? "0.74rem" : "0.82rem", color: isDark ? "#fff" : "#10223E" }}>
                <Gamepad2 style={{ width: 12, height: 12, color: "#00d9f5" }} /> {skin.games}/12
              </div>
              <div style={{ fontSize: "0.58rem", fontWeight: 700, color: isDark ? "rgba(255,255,255,0.72)" : "#526074" }}>{copy.games}</div>
            </div>
            <div>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 3, fontWeight: 800, fontSize: compact ? "0.74rem" : "0.82rem", color: isDark ? "#fff" : "#10223E" }}>
                <Coins style={{ width: 12, height: 12, color: "#ff7b1c" }} /> {skin.points}
              </div>
              <div style={{ fontSize: "0.58rem", fontWeight: 700, color: isDark ? "rgba(255,255,255,0.72)" : "#526074" }}>{copy.points}</div>
            </div>
          </div>

          {/* 2 Hero V2 Cards: Tasks + Rewards */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <div
              style={{
                borderRadius: 16,
                padding: compact ? "10px 8px" : "12px 10px",
                textAlign: "center",
                background: isDark
                  ? "linear-gradient(155deg, rgba(14, 58, 94, 0.84), rgba(11, 34, 66, 0.86))"
                  : "linear-gradient(155deg, rgba(224, 247, 254, 0.94), rgba(242, 251, 255, 0.92))",
                border: `1.5px solid ${isDark ? "rgba(56, 189, 248, 0.5)" : "rgba(13, 170, 229, 0.45)"}`,
              }}
            >
              <div
                style={{
                  width: compact ? 32 : 36,
                  height: compact ? 32 : 36,
                  margin: "0 auto 6px",
                  borderRadius: 11,
                  background: "rgba(13, 170, 229, 0.2)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <CheckCircle2 style={{ width: 18, height: 18, color: isDark ? "#7dd3fc" : "#0369a1" }} />
              </div>
              <div className="lc2-fredoka" style={{ fontSize: compact ? "0.86rem" : "0.94rem", fontWeight: 700, color: isDark ? "#fff" : "#10223E" }}>
                {copy.tasks}
              </div>
              <div
                style={{
                  marginTop: 4,
                  display: "inline-block",
                  padding: "2px 8px",
                  borderRadius: 999,
                  background: isDark ? "rgba(56, 189, 248, 0.22)" : "rgba(13, 170, 229, 0.16)",
                  color: isDark ? "#bae6fd" : "#0369a1",
                  fontSize: "0.62rem",
                  fontWeight: 800,
                }}
              >
                {mode === "kid" ? copy.tasksOpen : copy.newTask}
              </div>
            </div>

            <div
              style={{
                borderRadius: 16,
                padding: compact ? "10px 8px" : "12px 10px",
                textAlign: "center",
                background: isDark
                  ? "linear-gradient(155deg, rgba(96, 56, 14, 0.84), rgba(52, 30, 12, 0.86))"
                  : "linear-gradient(155deg, rgba(255, 246, 220, 0.96), rgba(255, 251, 238, 0.94))",
                border: `1.5px solid ${isDark ? "rgba(251, 191, 36, 0.5)" : "rgba(245, 158, 11, 0.48)"}`,
              }}
            >
              <div
                style={{
                  width: compact ? 32 : 36,
                  height: compact ? 32 : 36,
                  margin: "0 auto 6px",
                  borderRadius: 11,
                  background: "rgba(245, 158, 11, 0.2)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Gift style={{ width: 18, height: 18, color: isDark ? "#fde68a" : "#c2410c" }} />
              </div>
              <div className="lc2-fredoka" style={{ fontSize: compact ? "0.86rem" : "0.94rem", fontWeight: 700, color: isDark ? "#fff" : "#10223E" }}>
                {copy.rewards}
              </div>
              <div
                style={{
                  marginTop: 4,
                  display: "inline-block",
                  padding: "2px 8px",
                  borderRadius: 999,
                  background: isDark ? "rgba(251, 191, 36, 0.22)" : "rgba(245, 158, 11, 0.2)",
                  color: isDark ? "#fef08a" : "#c2410c",
                  fontSize: "0.62rem",
                  fontWeight: 800,
                }}
              >
                {mode === "kid" ? copy.rewardsReady : copy.newReward}
              </div>
            </div>
          </div>

          {/* Wide accent bar: Treasure Chest (Kid) or Approvals (Parent) */}
          <div
            style={{
              borderRadius: 15,
              padding: compact ? "9px 10px" : "10px 12px",
              display: "flex",
              alignItems: "center",
              gap: 9,
              background: isDark ? "rgba(13, 28, 56, 0.78)" : "rgba(255, 255, 255, 0.9)",
              backdropFilter: "blur(12px)",
              border: `1.5px solid ${skin.border}`,
            }}
          >
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 10,
                background: skin.accentSoft,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              {mode === "kid" ? (
                <Gem style={{ width: 16, height: 16, color: skin.accent }} />
              ) : (
                <ClipboardCheck style={{ width: 16, height: 16, color: "#ff5d00" }} />
              )}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: "0.78rem", fontWeight: 800, color: isDark ? "#fff" : "#10223E" }}>
                {mode === "kid" ? copy.treasure : copy.approvals}
              </div>
              <div style={{ fontSize: "0.64rem", fontWeight: 600, color: isDark ? "rgba(255,255,255,0.72)" : "#526074" }}>
                {mode === "kid" ? copy.treasureSub : copy.approvalsSub}
              </div>
            </div>
            <span
              style={{
                padding: "2px 8px",
                borderRadius: 999,
                background: mode === "kid" ? "#16a34a" : "#ff5d00",
                color: "#fff",
                fontSize: "0.66rem",
                fontWeight: 800,
              }}
            >
              {mode === "kid" ? "1" : "2"}
            </span>
          </div>

          {/* Quick action row */}
          <div style={{ display: "grid", gridTemplateColumns: mode === "parent" ? "1fr 1fr" : "1fr", gap: 7 }}>
            {mode === "parent" && (
              <div
                style={{
                  borderRadius: 12,
                  padding: "7px 8px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 5,
                  fontSize: "0.68rem",
                  fontWeight: 800,
                  background: isDark ? "rgba(13, 28, 56, 0.72)" : "rgba(255, 255, 255, 0.86)",
                  border: isDark ? "1px solid rgba(255,255,255,0.14)" : "1px solid rgba(255,255,255,0.95)",
                  color: isDark ? "#fdba74" : "#c2410c",
                }}
              >
                <Send style={{ width: 12, height: 12 }} /> {copy.sendPoints}
              </div>
            )}
            <div
              style={{
                borderRadius: 12,
                padding: "7px 8px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 5,
                fontSize: "0.68rem",
                fontWeight: 800,
                background: isDark ? "rgba(13, 28, 56, 0.72)" : "rgba(255, 255, 255, 0.86)",
                border: isDark ? "1px solid rgba(255,255,255,0.14)" : "1px solid rgba(255,255,255,0.95)",
                color: isDark ? "#7dd3fc" : "#0369a1",
              }}
            >
              <Target style={{ width: 12, height: 12 }} /> {copy.familyGoals}
            </div>
          </div>

          {/* Bottom 3 pills */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6 }}>
            {[copy.pinboard, copy.leaderboard, copy.bonus].map((label) => (
              <div
                key={label}
                style={{
                  borderRadius: 11,
                  padding: "6px 4px",
                  textAlign: "center",
                  fontSize: "0.62rem",
                  fontWeight: 800,
                  background: isDark ? "rgba(13, 28, 56, 0.7)" : "rgba(255, 255, 255, 0.85)",
                  border: isDark ? "1px solid rgba(255,255,255,0.14)" : "1px solid rgba(255,255,255,0.95)",
                  color: isDark ? "#e2e8f0" : "#10223E",
                }}
              >
                {label}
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

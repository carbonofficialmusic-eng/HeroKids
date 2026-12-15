import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Star,
  Flame,
  Gamepad2,
  ChevronRight,
  ArrowLeft,
  Lock,
  Sparkles,
  CheckCircle2,
  Eye,
  Shapes,
  Calculator,
} from "lucide-react";
import "./_group.css";

const GAMES = [
  {
    id: "was-fehlt",
    title: "Was fehlt?",
    subtitle: "Merke dir die Helden und finde heraus, wer verschwunden ist.",
    unlockStars: 1,
    unlocked: true,
    isNew: false,
    badge: "Visuelles Gedächtnis",
    gradient: "from-sky-500 to-cyan-500",
    softBg: "bg-sky-50 border-sky-200",
    iconColor: "text-sky-600",
    Icon: Eye,
  },
  {
    id: "reihe-weiter",
    title: "Mach die Reihe weiter",
    subtitle: "Erkenne das Muster aus Farben und Formen und ergänze die Lücke.",
    unlockStars: 4,
    unlocked: true,
    isNew: true,
    badge: "Muster erkennen",
    gradient: "from-amber-400 to-orange-500",
    softBg: "bg-amber-50 border-amber-200",
    iconColor: "text-amber-600",
    Icon: Shapes,
  },
  {
    id: "genau-genug",
    title: "Genau genug",
    subtitle: "Wähle zwei Karten, die zusammen genau die Zielzahl ergeben.",
    unlockStars: 7,
    unlocked: false,
    isNew: false,
    badge: "Mengen & Rechnen",
    gradient: "from-emerald-500 to-teal-500",
    softBg: "bg-slate-50 border-slate-200",
    iconColor: "text-slate-400",
    Icon: Calculator,
  },
];

export function KinderboardIntegration() {
  const [view, setView] = useState<"board" | "hub">("board");
  const starsFound = 5;

  return (
    <div className="lc-mg-root min-h-screen w-full max-w-[390px] mx-auto overflow-x-hidden pb-8">
      <AnimatePresence mode="wait">
        {view === "board" ? (
          <motion.div
            key="board"
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.22 }}
          >
            {/* Kinderboard Hero Header mit Waschbärmädchen-Hintergrund */}
            <div className="relative overflow-hidden rounded-b-[28px] shadow-md">
              <img
                src="/__mockup/images/minigames/bg-raccoon.png"
                alt="Waschbärmädchen Hintergrund"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-slate-950/35 via-slate-900/25 to-slate-950/75" />

              <div className="relative px-4 pt-5 pb-5 text-white">
                <div className="flex items-center justify-between mb-3">
                  <span className="lc-mg-display text-sm font-bold tracking-wide text-white/90">
                    Little Champs
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/20 backdrop-blur-md px-2.5 py-1 text-xs font-bold">
                    <Flame className="h-3.5 w-3.5 text-amber-300 fill-amber-300" />
                    4 Tage
                  </span>
                </div>

                {/* Avatar + Name + Toolbar */}
                <div className="flex items-center gap-3">
                  <div className="h-16 w-16 rounded-full border-[3px] border-cyan-300 bg-white overflow-hidden shadow-lg shrink-0">
                    <img
                      src="/__mockup/images/minigames/raccoon-girl.png"
                      alt="Mia"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-cyan-100">Hallo zurück,</p>
                    <h1 className="lc-mg-display text-2xl font-bold leading-tight">Mia</h1>
                    <div className="mt-2 flex items-center gap-2 flex-wrap">
                      {/* Bestehender Stern-Zähler */}
                      <div className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400/90 to-orange-500/90 px-3 py-1.5 border border-amber-200/70 shadow-sm">
                        <Star className="h-4 w-4 fill-yellow-100 text-yellow-100" />
                        <span className="lc-mg-display text-sm font-bold text-white">
                          {starsFound}/48
                        </span>
                      </div>

                      {/* NEUER Einstieg 1: Kompakter Pill-Button direkt neben den Sternen */}
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setView("hub")}
                        className="relative inline-flex items-center gap-1.5 rounded-xl bg-white/95 text-[#0f2744] px-3 py-1.5 shadow-md border-2 border-cyan-300 font-bold text-xs cursor-pointer"
                      >
                        <Gamepad2 className="h-4 w-4 text-cyan-600" />
                        <span className="lc-mg-display text-sm">Spiele 2/3</span>
                        <span className="absolute -top-2 -right-2 rounded-full bg-amber-500 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white shadow">
                          Neu
                        </span>
                      </motion.button>
                    </div>
                  </div>
                </div>

                {/* Punkte-Karte */}
                <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-white/95 text-[#0f2744] p-3 shadow-sm">
                  <div className="text-center border-r border-slate-200 pr-2">
                    <p className="text-[11px] font-semibold text-slate-500">Gesamt verdient</p>
                    <p className="lc-mg-display text-xl font-bold text-[#0f2744]">1.120</p>
                  </div>
                  <div className="text-center pl-2">
                    <p className="text-[11px] font-semibold text-slate-500">Verfügbar</p>
                    <p className="lc-mg-display text-xl font-bold text-cyan-600">240</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Hinweis-Banner für den User, wo es sitzt */}
            <div className="px-4 mt-4">
              <div className="rounded-xl bg-cyan-50 border border-cyan-200 px-3 py-2 text-[11px] text-cyan-900 font-semibold flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-cyan-600 shrink-0" />
                <span>
                  Tippe auf <strong>Spiele 2/3</strong> oben oder auf die Kachel unten, um die Übersicht zu öffnen.
                </span>
              </div>
            </div>

            {/* Beispiel-Aufgaben (kompakt) */}
            <div className="px-4 mt-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="lc-mg-display text-base font-bold text-[#0f2744]">
                  Deine Aufgaben heute
                </h2>
                <span className="text-xs font-bold text-slate-400">2 offen</span>
              </div>
              {[
                { icon: "🪥", title: "Zähne putzen", pts: "+10" },
                { icon: "🧸", title: "Zimmer aufräumen", pts: "+25" },
              ].map((task) => (
                <div
                  key={task.title}
                  className="flex items-center justify-between rounded-2xl bg-white border border-slate-200/80 px-3.5 py-3 shadow-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{task.icon}</span>
                    <div>
                      <p className="text-sm font-bold text-[#0f2744]">{task.title}</p>
                      <p className="text-xs font-semibold text-amber-600">{task.pts} Punkte</p>
                    </div>
                  </div>
                  <span className="rounded-xl bg-cyan-50 text-cyan-700 px-2.5 py-1 text-xs font-bold">
                    Erledigt
                  </span>
                </div>
              ))}
            </div>

            {/* NEUER Einstieg 2: Minispiele-Kachel im Kinderboard */}
            <div className="px-4 mt-5">
              <div className="flex items-center justify-between mb-2">
                <h2 className="lc-mg-display text-base font-bold text-[#0f2744]">
                  Minispiele
                </h2>
                <span className="text-[11px] font-bold text-amber-600">
                  Ohne Punkte · Belohnung für ⭐
                </span>
              </div>

              <motion.button
                whileTap={{ scale: 0.98 }}
                onClick={() => setView("hub")}
                className="w-full text-left rounded-3xl bg-white border-2 border-cyan-200 p-4 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-cyan-500 to-sky-600 flex items-center justify-center text-white shadow-sm shrink-0">
                      <Gamepad2 className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="lc-mg-display text-lg font-bold text-[#0f2744]">
                          2 von 3 Spielen frei
                        </span>
                        <span className="rounded-full bg-amber-100 text-amber-700 px-2 py-0.5 text-[10px] font-extrabold">
                          1 NEU
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 font-semibold mt-0.5">
                        Noch 2 ⭐ bis „Genau genug“
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-cyan-600 shrink-0" />
                </div>

                {/* Mini-Vorschau der 3 Karten */}
                <div className="mt-3.5 grid grid-cols-3 gap-2">
                  {GAMES.map((g) => (
                    <div
                      key={g.id}
                      className={`rounded-xl px-2 py-2 text-center border ${
                        g.unlocked
                          ? "bg-slate-50 border-slate-200"
                          : "bg-slate-100/70 border-dashed border-slate-300 opacity-75"
                      }`}
                    >
                      <div
                        className={`mx-auto mb-1 h-7 w-7 rounded-lg flex items-center justify-center ${
                          g.unlocked
                            ? `bg-gradient-to-br ${g.gradient} text-white`
                            : "bg-slate-200 text-slate-400"
                        }`}
                      >
                        {g.unlocked ? <g.Icon className="h-4 w-4" /> : <Lock className="h-3.5 w-3.5" />}
                      </div>
                      <p className="text-[10px] font-bold text-[#0f2744] leading-tight line-clamp-1">
                        {g.title}
                      </p>
                      <p className="text-[9px] font-semibold text-slate-400 mt-0.5">
                        {g.unlocked ? "Spielbar" : `Ab ${g.unlockStars} ⭐`}
                      </p>
                    </div>
                  ))}
                </div>
              </motion.button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="hub"
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 16 }}
            transition={{ duration: 0.22 }}
            className="px-4 pt-5"
          >
            {/* Header der Minispiele-Übersicht */}
            <div className="flex items-center justify-between mb-4">
              <button
                onClick={() => setView("board")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs font-bold text-[#0f2744] shadow-xs cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                Kinderboard
              </button>
              <div className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100 border border-amber-300 px-3 py-1.5">
                <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                <span className="lc-mg-display text-sm font-bold text-amber-900">
                  {starsFound} Sterne
                </span>
              </div>
            </div>

            <div className="mb-5">
              <h1 className="lc-mg-display text-2xl font-bold text-[#0f2744]">
                Deine Minispiele
              </h1>
              <p className="text-xs font-semibold text-slate-500 mt-1">
                1. Spiel ab 1 ⭐, danach alle 3 Sterne ein neues Spiel. Sterne bleiben erhalten.
              </p>
            </div>

            {/* 3 Spielkarten (MVP zeigt nur die 3 fertigen Spiele) */}
            <div className="space-y-3.5">
              {GAMES.map((game, i) => (
                <motion.div
                  key={game.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                  className={`relative rounded-3xl border-2 p-4 shadow-xs ${
                    game.unlocked ? "bg-white border-slate-200" : "bg-slate-100/80 border-slate-200/80"
                  }`}
                >
                  {game.isNew && (
                    <span className="absolute -top-2.5 right-4 rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow">
                      Neu freigeschaltet!
                    </span>
                  )}

                  <div className="flex items-start gap-3.5">
                    <div
                      className={`h-14 w-14 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
                        game.unlocked
                          ? `bg-gradient-to-br ${game.gradient} text-white`
                          : "bg-slate-200 text-slate-400"
                      }`}
                    >
                      {game.unlocked ? (
                        <game.Icon className="h-7 w-7" />
                      ) : (
                        <Lock className="h-6 w-6" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <span className="inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 mb-1">
                        {game.badge}
                      </span>
                      <h2 className="lc-mg-display text-lg font-bold text-[#0f2744] leading-tight">
                        {game.title}
                      </h2>
                      <p className="text-xs text-slate-500 font-medium mt-1 leading-snug">
                        {game.subtitle}
                      </p>

                      <div className="mt-3 flex items-center justify-between">
                        {game.unlocked ? (
                          <>
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Frei ab {game.unlockStars} ⭐
                            </span>
                            <span className="rounded-xl bg-[#0f2744] text-white px-3.5 py-1.5 text-xs font-bold">
                              Spielen →
                            </span>
                          </>
                        ) : (
                          <div className="w-full">
                            <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 mb-1">
                              <span>Ab {game.unlockStars} ⭐</span>
                              <span>{starsFound} / {game.unlockStars}</span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-amber-400"
                                style={{ width: `${Math.min(100, (starsFound / game.unlockStars) * 100)}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

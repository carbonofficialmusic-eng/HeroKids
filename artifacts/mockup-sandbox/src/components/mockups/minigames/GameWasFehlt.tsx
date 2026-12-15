import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Star, Sparkles, RotateCcw, Eye } from "lucide-react";
import "./_group.css";

const HEROES = [
  { id: "raccoon", name: "Waschbär", img: "/__mockup/images/minigames/raccoon-girl.png" },
  { id: "fox", name: "Fuchs", img: "/__mockup/images/minigames/fox-girl.png" },
  { id: "bunny", name: "Hase", img: "/__mockup/images/minigames/bunny-girl.png" },
  { id: "panda", name: "Panda", img: "/__mockup/images/minigames/panda-girl.png" },
  { id: "cat", name: "Katze", img: "/__mockup/images/minigames/cat-girl.png" },
  { id: "deer", name: "Reh", img: "/__mockup/images/minigames/deer-girl.png" },
];

type Level = "easy" | "medium" | "hard";
type Phase = "memorize" | "guess" | "correct" | "done";

interface RoundData {
  shown: typeof HEROES;
  remaining: typeof HEROES;
  missing: (typeof HEROES)[number];
  options: typeof HEROES;
}

function buildRound(level: Level, seed: number): RoundData {
  const count = level === "hard" ? 5 : 4;
  const rotated = [...HEROES.slice(seed % HEROES.length), ...HEROES.slice(0, seed % HEROES.length)];
  const shown = rotated.slice(0, count);
  const missingIdx = (seed + 1) % shown.length;
  const missing = shown[missingIdx];
  const remainingBase = shown.filter((h) => h.id !== missing.id);
  const remaining = level === "easy" ? remainingBase : [...remainingBase].reverse();
  const distractors = rotated.filter((h) => h.id !== missing.id).slice(0, level === "easy" ? 2 : 3);
  const options = [...distractors, missing].sort((a, b) => ((a.id.charCodeAt(0) + seed) % 7) - ((b.id.charCodeAt(0) + seed) % 7));
  return { shown, remaining, missing, options };
}

export function GameWasFehlt() {
  const [level, setLevel] = useState<Level>("easy");
  const [roundIdx, setRoundIdx] = useState(0);
  const [phase, setPhase] = useState<Phase>("memorize");
  const [wrongId, setWrongId] = useState<string | null>(null);

  const totalRounds = 5;
  const round = buildRound(level, roundIdx * 2 + (level === "easy" ? 0 : level === "medium" ? 1 : 3));

  useEffect(() => {
    if (phase !== "memorize") return;
    const ms = level === "hard" ? 2600 : 3200;
    const timer = setTimeout(() => setPhase("guess"), ms);
    return () => clearTimeout(timer);
  }, [phase, roundIdx, level]);

  const restart = (nextLevel = level) => {
    setLevel(nextLevel);
    setRoundIdx(0);
    setWrongId(null);
    setPhase("memorize");
  };

  const handlePick = (id: string) => {
    if (phase !== "guess") return;
    if (id === round.missing.id) {
      setWrongId(null);
      setPhase("correct");
      setTimeout(() => {
        if (roundIdx + 1 >= totalRounds) {
          setPhase("done");
        } else {
          setRoundIdx((r) => r + 1);
          setPhase("memorize");
        }
      }, 1100);
    } else {
      setWrongId(id);
      setTimeout(() => setWrongId(null), 500);
    }
  };

  return (
    <div className="lc-mg-root min-h-screen w-full max-w-[390px] mx-auto px-4 pt-5 pb-8 flex flex-col">
      {/* Gemeinsamer Spielrahmen: Kopfzeile */}
      <div className="flex items-center justify-between mb-3">
        <button
          onClick={() => restart()}
          className="inline-flex items-center gap-1 rounded-xl bg-white border border-slate-200 px-3 py-1.5 text-xs font-bold text-[#0f2744] shadow-xs cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Zurück
        </button>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 text-sky-800 px-3 py-1 text-xs font-extrabold">
          <Eye className="h-3.5 w-3.5" />
          Was fehlt?
        </div>
        <button
          onClick={() => restart()}
          aria-label="Neu starten"
          className="rounded-xl bg-white border border-slate-200 p-2 text-slate-600 cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>

      {/* Schwierigkeitsstufen */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-white p-1.5 border border-slate-200 mb-4">
        {([
          { id: "easy", label: "Leicht", stars: 1 },
          { id: "medium", label: "Mittel", stars: 2 },
          { id: "hard", label: "Knifflig", stars: 3 },
        ] as const).map((item) => (
          <button
            key={item.id}
            onClick={() => restart(item.id)}
            className={`rounded-xl py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              level === item.id
                ? "bg-sky-500 text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            {item.label} {"⭐".repeat(item.stars)}
          </button>
        ))}
      </div>

      {/* 5-Runden-Fortschritt */}
      <div className="flex items-center gap-2 mb-4">
        <div className="flex-1 flex gap-1.5">
          {Array.from({ length: totalRounds }).map((_, idx) => (
            <div key={idx} className="h-2.5 flex-1 rounded-full bg-slate-200 overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 to-cyan-500"
                initial={false}
                animate={{
                  width:
                    phase === "done" || idx < roundIdx || (idx === roundIdx && phase === "correct")
                      ? "100%"
                      : idx === roundIdx
                      ? "45%"
                      : "0%",
                }}
                transition={{ duration: 0.3 }}
              />
            </div>
          ))}
        </div>
        <span className="lc-mg-display text-xs font-bold text-slate-500">
          {Math.min(roundIdx + 1, totalRounds)}/{totalRounds}
        </span>
      </div>

      {/* Hauptbereich */}
      <AnimatePresence mode="wait">
        {phase === "done" ? (
          <motion.div
            key="done"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex-1 flex flex-col items-center justify-center rounded-3xl bg-white border-2 border-sky-200 p-6 text-center shadow-sm"
          >
            <motion.img
              src="/__mockup/images/minigames/raccoon-girl.png"
              alt="Geschafft"
              animate={{ y: [0, -10, 0] }}
              transition={{ repeat: Infinity, duration: 1.6 }}
              className="h-28 w-28 object-contain mb-3"
            />
            <h2 className="lc-mg-display text-2xl font-bold text-[#0f2744]">
              Klasse gemerkt!
            </h2>
            <p className="text-sm text-slate-500 font-semibold mt-1">
              Alle 5 Runden gelöst – bereit für noch eine Runde?
            </p>
            <button
              onClick={() => restart()}
              className="mt-5 rounded-2xl bg-gradient-to-r from-sky-500 to-cyan-500 text-white px-6 py-3 lc-mg-display text-base font-bold shadow-md cursor-pointer"
            >
              Nochmal spielen
            </button>
          </motion.div>
        ) : (
          <motion.div
            key={`round-${roundIdx}-${level}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex-1 flex flex-col"
          >
            {/* Status-Banner */}
            <div className="rounded-2xl bg-white border border-slate-200 px-4 py-3 mb-4 shadow-xs">
              <div className="flex items-center justify-between">
                <p className="lc-mg-display text-base font-bold text-[#0f2744]">
                  {phase === "memorize"
                    ? "Merk dir diese Helden!"
                    : phase === "correct"
                    ? "Genau richtig! 🎉"
                    : level === "easy"
                    ? "Wer ist verschwunden?"
                    : "Plätze getauscht – wer fehlt?"}
                </p>
                {phase === "correct" && (
                  <Sparkles className="h-5 w-5 text-amber-500" />
                )}
              </div>

              {/* Animierter Merk-Balken */}
              {phase === "memorize" && (
                <div className="mt-2 h-2 w-full rounded-full bg-sky-100 overflow-hidden">
                  <motion.div
                    key={`bar-${roundIdx}-${level}`}
                    className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-400"
                    initial={{ width: "100%" }}
                    animate={{ width: "0%" }}
                    transition={{ duration: level === "hard" ? 2.6 : 3.2, ease: "linear" }}
                  />
                </div>
              )}
            </div>

            {/* Karten-Spielfeld */}
            <div className="rounded-3xl bg-gradient-to-b from-sky-50 to-white border-2 border-sky-200/80 p-4 mb-5 shadow-xs">
              <div className="grid grid-cols-2 gap-3">
                {phase === "memorize"
                  ? round.shown.map((hero, idx) => (
                      <motion.div
                        key={hero.id}
                        layout
                        initial={{ scale: 0.7, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: idx * 0.07, type: "spring", stiffness: 260, damping: 20 }}
                        className="rounded-2xl bg-white border border-slate-200 p-2.5 flex flex-col items-center shadow-xs"
                      >
                        <img src={hero.img} alt={hero.name} className="h-20 w-20 object-contain" />
                        <span className="text-xs font-bold text-slate-600 mt-1">{hero.name}</span>
                      </motion.div>
                    ))
                  : [
                      ...round.remaining.map((hero) => (
                        <motion.div
                          key={hero.id}
                          layout
                          transition={{ type: "spring", stiffness: 220, damping: 22 }}
                          className="rounded-2xl bg-white border border-slate-200 p-2.5 flex flex-col items-center shadow-xs"
                        >
                          <img src={hero.img} alt={hero.name} className="h-20 w-20 object-contain" />
                          <span className="text-xs font-bold text-slate-600 mt-1">{hero.name}</span>
                        </motion.div>
                      )),
                      <motion.div
                        key="missing-slot"
                        layout
                        initial={{ scale: 0.85, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className={`rounded-2xl p-2.5 flex flex-col items-center justify-center border-2 ${
                          phase === "correct"
                            ? "bg-emerald-50 border-emerald-400"
                            : "bg-amber-50 border-dashed border-amber-400 lc-mg-pulse-slot"
                        }`}
                      >
                        {phase === "correct" ? (
                          <>
                            <motion.img
                              initial={{ scale: 0.5, rotate: -10 }}
                              animate={{ scale: 1, rotate: 0 }}
                              src={round.missing.img}
                              alt={round.missing.name}
                              className="h-20 w-20 object-contain"
                            />
                            <span className="text-xs font-extrabold text-emerald-700 mt-1">
                              {round.missing.name}!
                            </span>
                          </>
                        ) : (
                          <>
                            <div className="h-20 w-20 flex items-center justify-center">
                              <Star className="h-10 w-10 text-amber-400 fill-amber-200" />
                            </div>
                            <span className="lc-mg-display text-sm font-bold text-amber-700">
                              Wer fehlt?
                            </span>
                          </>
                        )}
                      </motion.div>,
                    ]}
              </div>
            </div>

            {/* Tipp-Auswahl unten */}
            <div className="mt-auto">
              <p className="text-xs font-bold text-slate-500 mb-2 text-center">
                {phase === "memorize" ? "Gleich geht’s los…" : "Tippe auf den fehlenden Helden:"}
              </p>
              <div className={`grid gap-2.5 ${round.options.length === 3 ? "grid-cols-3" : "grid-cols-4"}`}>
                {round.options.map((opt) => {
                  const isWrong = wrongId === opt.id;
                  const isRightReveal = phase === "correct" && opt.id === round.missing.id;
                  return (
                    <motion.button
                      key={opt.id}
                      disabled={phase !== "guess"}
                      whileTap={phase === "guess" ? { scale: 0.92 } : undefined}
                      animate={isWrong ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                      transition={{ duration: 0.35 }}
                      onClick={() => handlePick(opt.id)}
                      className={`rounded-2xl border-2 p-2 flex flex-col items-center transition-colors cursor-pointer ${
                        isRightReveal
                          ? "bg-emerald-50 border-emerald-500 shadow-md"
                          : isWrong
                          ? "bg-rose-50 border-rose-300"
                          : phase === "memorize"
                          ? "bg-slate-100 border-slate-200 opacity-45 cursor-default"
                          : "bg-white border-slate-200 hover:border-sky-400 shadow-xs"
                      }`}
                    >
                      <img src={opt.img} alt={opt.name} className="h-14 w-14 object-contain" />
                      <span className="text-[11px] font-bold text-[#0f2744] mt-1">{opt.name}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

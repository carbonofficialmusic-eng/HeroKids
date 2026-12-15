import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, RotateCcw, Calculator, Star, Sparkles } from "lucide-react";
import "./_group.css";

type Level = "easy" | "medium" | "hard";

const PUZZLES: Record<Level, { target: number; cards: number[]; dots: boolean }[]> = {
  easy: [
    { target: 7, cards: [2, 4, 5, 1], dots: true },
    { target: 6, cards: [3, 2, 4, 5], dots: true },
  ],
  medium: [
    { target: 11, cards: [4, 7, 5, 3], dots: false },
    { target: 13, cards: [6, 8, 5, 9], dots: false },
  ],
  hard: [
    { target: 19, cards: [7, 12, 8, 13, 6, 11], dots: false },
    { target: 24, cards: [9, 15, 11, 14, 16, 8], dots: false },
  ],
};

function DotGrid({ count }: { count: number }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-[54px]">
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          className="h-3.5 w-3.5 rounded-full bg-amber-400 border border-amber-500 shadow-2xs"
        />
      ))}
    </div>
  );
}

export function GameGenauGenug() {
  const [level, setLevel] = useState<Level>("easy");
  const [roundIdx, setRoundIdx] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [status, setStatus] = useState<"idle" | "correct" | "wrong" | "done">("idle");

  const totalRounds = 5;
  const pool = PUZZLES[level];
  const puzzle = pool[roundIdx % pool.length];

  const currentSum = selected.reduce((sum, idx) => sum + puzzle.cards[idx], 0);

  const restart = (nextLevel = level) => {
    setLevel(nextLevel);
    setRoundIdx(0);
    setSelected([]);
    setStatus("idle");
  };

  const toggleCard = (idx: number) => {
    if (status === "correct" || status === "done") return;
    if (selected.includes(idx)) {
      setSelected(selected.filter((i) => i !== idx));
      setStatus("idle");
      return;
    }
    if (selected.length >= 2) return;

    const next = [...selected, idx];
    setSelected(next);

    if (next.length === 2) {
      const sum = puzzle.cards[next[0]] + puzzle.cards[next[1]];
      if (sum === puzzle.target) {
        setStatus("correct");
        setTimeout(() => {
          if (roundIdx + 1 >= totalRounds) {
            setStatus("done");
          } else {
            setRoundIdx((r) => r + 1);
            setSelected([]);
            setStatus("idle");
          }
        }, 1050);
      } else {
        setStatus("wrong");
        setTimeout(() => {
          setSelected([]);
          setStatus("idle");
        }, 750);
      }
    }
  };

  return (
    <div className="lc-mg-root min-h-screen w-full max-w-[390px] mx-auto px-4 pt-5 pb-8 flex flex-col">
      {/* Kopfzeile */}
      <div className="flex items-center justify-between mb-3">
        <button
          onClick={() => restart()}
          className="inline-flex items-center gap-1 rounded-xl bg-white border border-slate-200 px-3 py-1.5 text-xs font-bold text-[#0f2744] shadow-xs cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Zurück
        </button>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 text-emerald-800 px-3 py-1 text-xs font-extrabold">
          <Calculator className="h-3.5 w-3.5" />
          Genau genug
        </div>
        <button
          onClick={() => restart()}
          aria-label="Neu starten"
          className="rounded-xl bg-white border border-slate-200 p-2 text-slate-600 cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>

      {/* Stufenwahl */}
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
                ? "bg-emerald-500 text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            {item.label} {"⭐".repeat(item.stars)}
          </button>
        ))}
      </div>

      {/* Fortschritt */}
      <div className="flex items-center gap-2 mb-4">
        <div className="flex-1 flex gap-1.5">
          {Array.from({ length: totalRounds }).map((_, idx) => (
            <div key={idx} className="h-2.5 flex-1 rounded-full bg-slate-200 overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500"
                initial={false}
                animate={{
                  width:
                    status === "done" || idx < roundIdx || (idx === roundIdx && status === "correct")
                      ? "100%"
                      : idx === roundIdx
                      ? "45%"
                      : "0%",
                }}
              />
            </div>
          ))}
        </div>
        <span className="lc-mg-display text-xs font-bold text-slate-500">
          {Math.min(roundIdx + 1, totalRounds)}/{totalRounds}
        </span>
      </div>

      <AnimatePresence mode="wait">
        {status === "done" ? (
          <motion.div
            key="done"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex-1 flex flex-col items-center justify-center rounded-3xl bg-white border-2 border-emerald-200 p-6 text-center shadow-sm"
          >
            <motion.img
              src="/__mockup/images/minigames/raccoon-girl.png"
              alt="Rechen-Champion"
              animate={{ y: [0, -10, 0] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
              className="h-28 w-28 object-contain mb-3"
            />
            <h2 className="lc-mg-display text-2xl font-bold text-[#0f2744]">
              Perfekt gerechnet!
            </h2>
            <p className="text-sm text-slate-500 font-semibold mt-1">
              Alle 5 Zielzahlen genau getroffen.
            </p>
            <button
              onClick={() => restart()}
              className="mt-5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-6 py-3 lc-mg-display text-base font-bold shadow-md cursor-pointer"
            >
              Nochmal spielen
            </button>
          </motion.div>
        ) : (
          <motion.div
            key={`sum-${level}-${roundIdx}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex-1 flex flex-col"
          >
            {/* Held + Ziel-Sprechblase */}
            <div className="rounded-3xl bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-200 p-4 mb-5 shadow-xs">
              <div className="flex items-center gap-3.5">
                <motion.img
                  src="/__mockup/images/minigames/raccoon-girl.png"
                  alt="Held"
                  animate={
                    status === "correct"
                      ? { y: [0, -12, 0], rotate: [0, -6, 6, 0] }
                      : { y: 0, rotate: 0 }
                  }
                  transition={{ duration: 0.5 }}
                  className="h-20 w-20 object-contain shrink-0"
                />
                <div className="flex-1 rounded-2xl bg-white border border-emerald-200 p-3 shadow-2xs">
                  <p className="text-xs font-bold text-slate-500">Wähle genau 2 Karten:</p>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="lc-mg-display text-2xl font-bold text-[#0f2744]">
                      Ziel: {puzzle.target}
                    </span>
                    <Star className="h-6 w-6 fill-amber-400 text-amber-500" />
                  </div>
                </div>
              </div>

              {/* Live-Rechenleiste */}
              <div className="mt-3.5 rounded-2xl bg-white/90 border border-emerald-200/80 px-3.5 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2 lc-mg-display text-lg font-bold text-[#0f2744]">
                  <span className="inline-flex h-8 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                    {selected[0] !== undefined ? puzzle.cards[selected[0]] : "?"}
                  </span>
                  <span className="text-slate-400">+</span>
                  <span className="inline-flex h-8 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                    {selected[1] !== undefined ? puzzle.cards[selected[1]] : "?"}
                  </span>
                  <span className="text-slate-400">=</span>
                  <motion.span
                    key={currentSum}
                    initial={{ scale: 0.8 }}
                    animate={{ scale: 1 }}
                    className={`inline-flex h-8 min-w-[2.5rem] px-2 items-center justify-center rounded-xl ${
                      status === "correct"
                        ? "bg-emerald-500 text-white"
                        : status === "wrong"
                        ? "bg-rose-100 text-rose-700"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {selected.length > 0 ? currentSum : "0"}
                  </motion.span>
                </div>

                {status === "correct" ? (
                  <Sparkles className="h-5 w-5 text-amber-500" />
                ) : status === "wrong" ? (
                  <span className="text-[11px] font-bold text-rose-600">Nochmal!</span>
                ) : null}
              </div>
            </div>

            {/* Auswahl-Karten */}
            <div className="mt-auto">
              <div className={`grid gap-3 ${puzzle.cards.length <= 4 ? "grid-cols-2" : "grid-cols-3"}`}>
                {puzzle.cards.map((value, idx) => {
                  const isPicked = selected.includes(idx);
                  const isWrong = isPicked && status === "wrong";
                  const isRight = isPicked && status === "correct";
                  return (
                    <motion.button
                      key={idx}
                      whileTap={{ scale: 0.93 }}
                      animate={isWrong ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                      transition={{ duration: 0.35 }}
                      onClick={() => toggleCard(idx)}
                      className={`h-24 rounded-2xl border-2 flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        isRight
                          ? "bg-emerald-50 border-emerald-500 shadow-md"
                          : isWrong
                          ? "bg-rose-50 border-rose-400"
                          : isPicked
                          ? "bg-emerald-50/70 border-emerald-400 shadow-sm"
                          : "bg-white border-slate-200 hover:border-emerald-400 shadow-xs"
                      }`}
                    >
                      {puzzle.dots ? (
                        <>
                          <DotGrid count={value} />
                          <span className="text-[11px] font-bold text-slate-400">{value}</span>
                        </>
                      ) : (
                        <span className="lc-mg-display text-3xl font-bold text-[#0f2744]">
                          {value}
                        </span>
                      )}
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

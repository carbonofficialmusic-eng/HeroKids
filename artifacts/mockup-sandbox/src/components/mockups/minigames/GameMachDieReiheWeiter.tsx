import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, RotateCcw, Shapes, Sparkles } from "lucide-react";
import "./_group.css";

type ShapeKind = "circle" | "star" | "leaf" | "diamond";
type Level = "easy" | "medium" | "hard";

interface Token {
  shape: ShapeKind;
  color: string;
  label: string;
}

function TokenSvg({ token, size = 40 }: { token: Token; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-label={token.label}>
      {token.shape === "circle" && (
        <circle cx="24" cy="24" r="16" fill={token.color} stroke="#ffffff" strokeWidth="3" />
      )}
      {token.shape === "diamond" && (
        <polygon points="24,5 43,24 24,43 5,24" fill={token.color} stroke="#ffffff" strokeWidth="3" strokeLinejoin="round" />
      )}
      {token.shape === "star" && (
        <polygon
          points="24,5 29.8,17.2 43,19 33.4,28.2 35.8,41.4 24,35 12.2,41.4 14.6,28.2 5,19 18.2,17.2"
          fill={token.color}
          stroke="#ffffff"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      )}
      {token.shape === "leaf" && (
        <path
          d="M10,36 C10,16 24,8 39,9 C39,24 31,38 11,38 Z"
          fill={token.color}
          stroke="#ffffff"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

const ROUNDS: Record<Level, { seq: Token[]; answer: Token; options: Token[]; hint: string }[]> = {
  easy: [
    {
      hint: "Immer abwechselnd!",
      seq: [
        { shape: "leaf", color: "#22c55e", label: "Blatt" },
        { shape: "star", color: "#f59e0b", label: "Stern" },
        { shape: "leaf", color: "#22c55e", label: "Blatt" },
        { shape: "star", color: "#f59e0b", label: "Stern" },
      ],
      answer: { shape: "leaf", color: "#22c55e", label: "Blatt" },
      options: [
        { shape: "leaf", color: "#22c55e", label: "Blatt" },
        { shape: "star", color: "#f59e0b", label: "Stern" },
        { shape: "circle", color: "#3b82f6", label: "Kreis" },
      ],
    },
    {
      hint: "Immer abwechselnd!",
      seq: [
        { shape: "circle", color: "#3b82f6", label: "Kreis" },
        { shape: "diamond", color: "#ec4899", label: "Diamant" },
        { shape: "circle", color: "#3b82f6", label: "Kreis" },
        { shape: "diamond", color: "#ec4899", label: "Diamant" },
      ],
      answer: { shape: "circle", color: "#3b82f6", label: "Kreis" },
      options: [
        { shape: "diamond", color: "#ec4899", label: "Diamant" },
        { shape: "circle", color: "#3b82f6", label: "Kreis" },
        { shape: "star", color: "#f59e0b", label: "Stern" },
      ],
    },
  ],
  medium: [
    {
      hint: "Drei Schritte wiederholen sich!",
      seq: [
        { shape: "star", color: "#f59e0b", label: "Stern" },
        { shape: "circle", color: "#06b6d4", label: "Kreis" },
        { shape: "leaf", color: "#22c55e", label: "Blatt" },
        { shape: "star", color: "#f59e0b", label: "Stern" },
        { shape: "circle", color: "#06b6d4", label: "Kreis" },
      ],
      answer: { shape: "leaf", color: "#22c55e", label: "Blatt" },
      options: [
        { shape: "star", color: "#f59e0b", label: "Stern" },
        { shape: "leaf", color: "#22c55e", label: "Blatt" },
        { shape: "circle", color: "#06b6d4", label: "Kreis" },
      ],
    },
  ],
  hard: [
    {
      hint: "Form und Farbe wechseln nach eigener Regel!",
      seq: [
        { shape: "circle", color: "#3b82f6", label: "Blauer Kreis" },
        { shape: "star", color: "#f59e0b", label: "Gelber Stern" },
        { shape: "circle", color: "#ec4899", label: "Rosa Kreis" },
        { shape: "star", color: "#3b82f6", label: "Blauer Stern" },
        { shape: "circle", color: "#f59e0b", label: "Gelber Kreis" },
      ],
      answer: { shape: "star", color: "#ec4899", label: "Rosa Stern" },
      options: [
        { shape: "star", color: "#ec4899", label: "Rosa Stern" },
        { shape: "circle", color: "#ec4899", label: "Rosa Kreis" },
        { shape: "star", color: "#3b82f6", label: "Blauer Stern" },
      ],
    },
  ],
};

export function GameMachDieReiheWeiter() {
  const [level, setLevel] = useState<Level>("easy");
  const [roundIdx, setRoundIdx] = useState(0);
  const [solved, setSolved] = useState(false);
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  const [done, setDone] = useState(false);

  const totalRounds = 5;
  const pool = ROUNDS[level];
  const current = pool[roundIdx % pool.length];

  const restart = (nextLevel = level) => {
    setLevel(nextLevel);
    setRoundIdx(0);
    setSolved(false);
    setWrongIdx(null);
    setDone(false);
  };

  const handlePick = (opt: Token, idx: number) => {
    if (solved || done) return;
    if (opt.shape === current.answer.shape && opt.color === current.answer.color) {
      setSolved(true);
      setWrongIdx(null);
      setTimeout(() => {
        if (roundIdx + 1 >= totalRounds) {
          setDone(true);
        } else {
          setRoundIdx((r) => r + 1);
          setSolved(false);
        }
      }, 950);
    } else {
      setWrongIdx(idx);
      setTimeout(() => setWrongIdx(null), 450);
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
        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 text-amber-800 px-3 py-1 text-xs font-extrabold">
          <Shapes className="h-3.5 w-3.5" />
          Mach die Reihe weiter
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
                ? "bg-amber-500 text-white shadow-xs"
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
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500"
                initial={false}
                animate={{
                  width:
                    done || idx < roundIdx || (idx === roundIdx && solved)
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
        {done ? (
          <motion.div
            key="done"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex-1 flex flex-col items-center justify-center rounded-3xl bg-white border-2 border-amber-200 p-6 text-center shadow-sm"
          >
            <motion.img
              src="/__mockup/images/minigames/fox-girl.png"
              alt="Muster-Profi"
              animate={{ y: [0, -10, 0] }}
              transition={{ repeat: Infinity, duration: 1.6 }}
              className="h-28 w-28 object-contain mb-3"
            />
            <h2 className="lc-mg-display text-2xl font-bold text-[#0f2744]">
              Muster-Profi!
            </h2>
            <p className="text-sm text-slate-500 font-semibold mt-1">
              Du hast alle 5 Reihen richtig fortgesetzt.
            </p>
            <button
              onClick={() => restart()}
              className="mt-5 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 text-white px-6 py-3 lc-mg-display text-base font-bold shadow-md cursor-pointer"
            >
              Nochmal spielen
            </button>
          </motion.div>
        ) : (
          <motion.div
            key={`seq-${level}-${roundIdx}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex-1 flex flex-col"
          >
            <div className="rounded-2xl bg-white border border-slate-200 px-4 py-3 mb-5 shadow-xs flex items-center justify-between">
              <div>
                <p className="lc-mg-display text-base font-bold text-[#0f2744]">
                  {solved ? "Passt genau! ✨" : "Was kommt als Nächstes?"}
                </p>
                <p className="text-xs font-semibold text-slate-500 mt-0.5">{current.hint}</p>
              </div>
              {solved && <Sparkles className="h-5 w-5 text-amber-500" />}
            </div>

            {/* Animierte Muster-Reihe */}
            <div className="rounded-3xl bg-gradient-to-b from-amber-50/90 to-white border-2 border-amber-200 p-4 mb-6 shadow-xs">
              <div className="grid grid-cols-3 gap-3">
                {current.seq.map((tok, i) => (
                  <motion.div
                    key={i}
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: i * 0.08, type: "spring", stiffness: 260, damping: 18 }}
                    className="h-20 rounded-2xl bg-white border border-slate-200 flex items-center justify-center shadow-xs"
                  >
                    <TokenSvg token={tok} size={44} />
                  </motion.div>
                ))}

                {/* Pulsierende Lücke */}
                <div
                  className={`h-20 rounded-2xl border-2 flex items-center justify-center ${
                    solved
                      ? "bg-emerald-50 border-emerald-400"
                      : "bg-amber-100/70 border-dashed border-amber-400 lc-mg-pulse-slot"
                  }`}
                >
                  {solved ? (
                    <motion.div
                      initial={{ scale: 0.4, y: 18 }}
                      animate={{ scale: 1, y: 0 }}
                      transition={{ type: "spring", stiffness: 320, damping: 18 }}
                    >
                      <TokenSvg token={current.answer} size={44} />
                    </motion.div>
                  ) : (
                    <span className="lc-mg-display text-2xl font-bold text-amber-600">?</span>
                  )}
                </div>
              </div>
            </div>

            {/* 3 Antwort-Karten */}
            <div className="mt-auto">
              <p className="text-xs font-bold text-slate-500 mb-2.5 text-center">
                Tippe auf das passende Teil:
              </p>
              <div className="grid grid-cols-3 gap-3">
                {current.options.map((opt, idx) => {
                  const isWrong = wrongIdx === idx;
                  const isRight =
                    solved && opt.shape === current.answer.shape && opt.color === current.answer.color;
                  return (
                    <motion.button
                      key={idx}
                      whileTap={{ scale: 0.92 }}
                      animate={isWrong ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                      transition={{ duration: 0.35 }}
                      onClick={() => handlePick(opt, idx)}
                      className={`h-24 rounded-2xl border-2 flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
                        isRight
                          ? "bg-emerald-50 border-emerald-500 shadow-md"
                          : isWrong
                          ? "bg-rose-50 border-rose-300"
                          : "bg-white border-slate-200 hover:border-amber-400 shadow-xs"
                      }`}
                    >
                      <TokenSvg token={opt} size={46} />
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

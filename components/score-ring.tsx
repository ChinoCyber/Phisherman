type ScoreRingProps = {
  score: number;
};

export function ScoreRing({ score }: ScoreRingProps) {
  const normalizedScore = Math.max(0, Math.min(100, score));
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (normalizedScore / 100) * circumference;
  const tone = normalizedScore >= 70 ? "#f97316" : normalizedScore >= 45 ? "#f59e0b" : normalizedScore >= 20 ? "#38bdf8" : "#2dd4bf";

  return (
    <div className="relative grid h-44 w-44 place-items-center">
      <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
        <circle cx="70" cy="70" r={radius} fill="none" stroke="rgba(148, 163, 184, 0.18)" strokeWidth="14" />
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke={tone}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
      </svg>

      <div className="absolute grid h-32 w-32 place-items-center rounded-full border border-white/10 bg-slate-950/94 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_16px_40px_rgba(2,6,23,0.45)]">
        <div>
          <div className="text-5xl font-semibold tracking-tight text-white">{normalizedScore}</div>
          <div className="mt-1 text-[0.62rem] font-semibold uppercase tracking-[0.28em] text-slate-500">
            out of 100
          </div>
        </div>
      </div>
    </div>
  );
}

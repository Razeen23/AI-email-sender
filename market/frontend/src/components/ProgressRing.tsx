export default function ProgressRing({
  percent,
  size = 96,
  stroke = 9,
  tone = "light",
}: {
  percent: number;
  size?: number;
  stroke?: number;
  tone?: "light" | "dark";
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circumference * (1 - clamped / 100);
  const track = tone === "dark" ? "stroke-white/25" : "stroke-slate-200";
  const bar = tone === "dark" ? "stroke-white" : "stroke-indigo-600";
  const text = tone === "dark" ? "fill-white" : "fill-slate-900";

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${clamped}% complete`}>
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className={track} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        className={`${bar} transition-[stroke-dashoffset] duration-700`}
      />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" className={`${text} text-xl font-semibold`}>
        {clamped}%
      </text>
    </svg>
  );
}

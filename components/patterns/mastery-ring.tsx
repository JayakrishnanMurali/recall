"use client"

function ringTone(value: number): string {
  if (value === 0) return "var(--border-strong)"
  if (value < 40) return "var(--destructive)"
  if (value < 70) return "var(--warning)"
  return "var(--primary)"
}

/** Circular mastery indicator (0–100) coloured by tier. */
export function MasteryRing({ value, size = 46 }: { value: number; size?: number }) {
  const stroke = size >= 64 ? 5 : 4
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - Math.min(100, Math.max(0, value)) / 100)
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--border)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={ringTone(value)}
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center font-mono font-medium"
        style={{ fontSize: size >= 64 ? 18 : 12 }}
      >
        {value}
      </span>
    </div>
  )
}

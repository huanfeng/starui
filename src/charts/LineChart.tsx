import { useEffect, useRef, useState } from 'react'

export interface Series {
  key: string
  label: string
  /** CSS 颜色(可用 var(--…)) */
  color: string
  values: number[]
}

const H = 220
const PAD = { l: 44, r: 12, t: 12, b: 26 }

const niceMax = (v: number) => {
  if (v <= 4) return 4
  const p = 10 ** Math.floor(Math.log10(v))
  for (const m of [1, 2, 2.5, 5, 10]) if (v <= m * p) return m * p
  return 10 * p
}

/** 轻量折线图(无依赖):悬停显示竖线和各系列数值。 */
export function LineChart({ labels, series, format = (n) => String(n) }: { labels: string[]; series: Series[]; format?: (n: number) => string }) {
  const wrap = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(640)
  const [hover, setHover] = useState<number | null>(null)
  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const measure = () => setW(Math.max(280, el.clientWidth || 640))
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const n = labels.length
  const max = niceMax(Math.max(0, ...series.flatMap((s) => s.values)))
  const iw = w - PAD.l - PAD.r
  const ih = H - PAD.t - PAD.b
  const x = (i: number) => PAD.l + (n <= 1 ? iw / 2 : (i / (n - 1)) * iw)
  const y = (v: number) => PAD.t + ih - (v / max) * ih
  const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i)
  const xTicks = n <= 1 ? [0] : Array.from(new Set([0, 1, 2, 3, 4, 5].map((i) => Math.round(((n - 1) * i) / 5))))

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const px = e.clientX - r.left - PAD.l
    setHover(n <= 1 ? 0 : Math.min(n - 1, Math.max(0, Math.round((px / iw) * (n - 1)))))
  }

  return (
    <div ref={wrap} className="relative">
      <svg
        width={w}
        height={H}
        role="img"
        aria-label="访问趋势"
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
        className="block touch-none select-none"
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={w - PAD.r} y1={y(t)} y2={y(t)} stroke="var(--border)" strokeWidth={1} />
            <text x={PAD.l - 8} y={y(t) + 4} textAnchor="end" className="fill-[var(--text-muted)] text-[11px]">
              {format(t)}
            </text>
          </g>
        ))}
        {xTicks.map((i) => (
          <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} className="fill-[var(--text-muted)] text-[11px]">
            {labels[i]?.slice(5)}
          </text>
        ))}
        {series.map((s) => (
          <g key={s.key}>
            <path
              d={s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ')}
              fill="none"
              stroke={s.color}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {hover !== null && <circle cx={x(hover)} cy={y(s.values[hover] ?? 0)} r={4} fill={s.color} stroke="var(--surface)" strokeWidth={2} />}
          </g>
        ))}
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={PAD.t + ih} stroke="var(--text-muted)" strokeWidth={1} strokeDasharray="3 3" />}
      </svg>
      {hover !== null && (
        <div
          role="tooltip"
          className="pointer-events-none absolute top-2 z-10 rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-md"
          style={{ left: Math.min(Math.max(x(hover) + 12, 0), w - 150) }}
        >
          <div className="mb-1 font-medium">{labels[hover]}</div>
          {series.map((s) => (
            <div key={s.key} className="flex items-center gap-2">
              <span className="size-2 rounded-full" style={{ background: s.color }} />
              <span className="text-muted">{s.label}</span>
              <span className="ml-auto pl-3 font-medium tabular-nums">{format(s.values[hover] ?? 0)}</span>
            </div>
          ))}
        </div>
      )}
      <div className="mt-1 flex items-center justify-center gap-4 text-xs text-muted">
        {series.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
    </div>
  )
}

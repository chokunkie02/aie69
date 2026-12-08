import { useMemo, useRef, useState } from 'react'
import { useCountdown, TimeBar } from '../components/common'
import { GRADIENT_SETS } from '../content/questions'
import type { MiniGameProps } from './QuizGames'

const TRIES = 5
const X_MAX = 10

// ภารกิจ: ฟังก์ชันซ่อนอยู่ แตะตำแหน่ง x แล้วจะเห็นค่า loss + ทิศของความชัน หาจุดต่ำสุดให้เจอใน 5 ครั้ง
export function GradientGame({ setIndex, seconds, onDone }: MiniGameProps) {
  const f = GRADIENT_SETS[setIndex]
  const { minX, minY, maxY } = useMemo(() => {
    let minX = 0, minY = Infinity, maxY = -Infinity
    for (let i = 0; i <= 1000; i++) {
      const x = (i / 1000) * X_MAX
      const y = f(x)
      if (y < minY) { minY = y; minX = x }
      if (y > maxY) maxY = y
    }
    return { minX, minY, maxY }
  }, [f])
  const tol = (maxY - minY) * 0.06 // ห่างจากจุดต่ำสุดไม่เกิน 6% ของช่วง
  const [probes, setProbes] = useState<number[]>([])
  const [ended, setEnded] = useState<null | boolean>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  const finish = (win: boolean) => {
    if (ended !== null) return
    setEnded(win)
    setTimeout(() => onDone(win ? 1 : 0, 1), 1800)
  }
  const left = useCountdown(seconds, setIndex, () => finish(false), ended !== null)

  const W = 320, H = 220, padX = 16, padT = 14, padB = 30
  const sx = (x: number) => padX + (x / X_MAX) * (W - 2 * padX)
  const sy = (y: number) => padT + ((maxY - y) / (maxY - minY)) * (H - padT - padB)

  const onTap = (e: React.PointerEvent<SVGSVGElement>) => {
    if (ended !== null || probes.length >= TRIES) return
    const r = svgRef.current!.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * W
    const x = Math.min(X_MAX, Math.max(0, ((px - padX) / (W - 2 * padX)) * X_MAX))
    const next = [...probes, x]
    setProbes(next)
    if (f(x) - minY <= tol) finish(true)
    else if (next.length >= TRIES) finish(false)
  }

  const curvePath = useMemo(() => {
    let d = ''
    for (let i = 0; i <= 200; i++) {
      const x = (i / 200) * X_MAX
      d += `${i ? 'L' : 'M'}${sx(x).toFixed(1)},${sy(f(x)).toFixed(1)}`
    }
    return d
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f, minY, maxY])

  return (
    <div>
      <div className="stack" style={{ gap: 8, marginBottom: 12 }}>
        <div className="row between">
          <span className="pill">เหลือ {TRIES - probes.length} ครั้ง</span>
          <span className="pill">⏱ {(left / 1000).toFixed(1)} วิ</span>
        </div>
        <TimeBar leftMs={left} totalMs={seconds * 1000} />
      </div>
      <p className="muted center" style={{ marginBottom: 8 }}>
        แตะบนกราฟเพื่อวัด loss ที่ตำแหน่งนั้น ลูกศรบอกว่าควรไปทางไหน หาจุด loss ต่ำสุดให้เจอ
      </p>
      <div className="card" style={{ padding: 8 }}>
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block', touchAction: 'none', cursor: 'crosshair' }} onPointerDown={onTap}>
          <rect x={0} y={0} width={W} height={H} fill="#fffdf9" />
          <line x1={padX} x2={W - padX} y1={H - padB + 8} y2={H - padB + 8} stroke="#ebe1d3" strokeWidth="2" />
          {[0, 2, 4, 6, 8, 10].map((t) => (
            <text key={t} x={sx(t)} y={H - 6} fontSize="10" textAnchor="middle" fill="#9a8774">{t}</text>
          ))}
          {ended !== null && <path d={curvePath} fill="none" stroke="#c49a6c" strokeWidth="2.5" className="fade-in" />}
          {ended !== null && <circle cx={sx(minX)} cy={sy(minY)} r="7" fill="none" stroke="#7a9a6b" strokeWidth="3" />}
          {probes.map((x, i) => {
            const y = f(x)
            const slope = (f(x + 0.01) - f(x - 0.01)) / 0.02
            const dir = slope > 0 ? -1 : 1 // ทางลง
            const cx = sx(x), cy = sy(y)
            return (
              <g key={i} className="pop">
                <line x1={cx} x2={cx} y1={cy} y2={H - padB + 8} stroke="#efe5d8" strokeDasharray="3 3" />
                <circle cx={cx} cy={cy} r="6" fill={i === probes.length - 1 ? '#8b6b4a' : '#c49a6c'} />
                <text x={cx} y={cy - 12} fontSize="10" textAnchor="middle" fill="#3e2f23">{y.toFixed(2)}</text>
                {ended === null && (
                  <path d={`M${cx + dir * 10},${cy} l${dir * 18},0 m0,0 l${-dir * 6},-5 m${dir * 6},5 l${-dir * 6},5`} stroke="#8b6b4a" strokeWidth="2.2" fill="none" />
                )}
              </g>
            )
          })}
        </svg>
      </div>
      {ended !== null && (
        <p className={`center pop`} style={{ marginTop: 10, fontWeight: 500, color: ended ? 'var(--good)' : 'var(--bad)' }}>
          {ended ? '🎉 เจอจุดต่ำสุดแล้ว!' : '😵 ยังไม่เจอจุดต่ำสุด'}
        </p>
      )}
    </div>
  )
}

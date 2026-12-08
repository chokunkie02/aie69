import { useEffect, useMemo, useState } from 'react'
import { Eye } from 'lucide-react'
import { QuizHeader, useQuizFlow, type MiniGameProps } from './QuizGames'

/* ─────────────────────────────────────────────────────────────
   Neuron Memory (→ Dropout)
   นิวรอนในเลเยอร์สว่างตามลำดับ จำแล้วแตะตามให้ถูก
   ───────────────────────────────────────────────────────────── */
const SEQ_LENGTHS = [3, 3, 4, 4, 5]
const FLASH_MS = 520
const GAP_MS = 220

export function MemoryGame({ info, onDone }: MiniGameProps) {
  const seqs = useMemo(
    () => Array.from({ length: info.rounds }, (_, i) => {
      const len = SEQ_LENGTHS[i % SEQ_LENGTHS.length]
      const s: number[] = []
      while (s.length < len) { const n = Math.floor(Math.random() * 9); if (n !== s[s.length - 1]) s.push(n) }
      return s
    }),
    [info.rounds],
  )
  const [showing, setShowing] = useState(true)
  const q = useQuizFlow(seqs.length, info.seconds, onDone, 900, showing)
  const seq = seqs[q.i]
  const [lit, setLit] = useState<number | null>(null)
  const [input, setInput] = useState<number[]>([])
  const [wrong, setWrong] = useState<number | null>(null)

  // เล่นลำดับให้ดูก่อน
  useEffect(() => {
    setShowing(true); setInput([]); setWrong(null); setLit(null)
    const timers: ReturnType<typeof setTimeout>[] = []
    seq.forEach((n, k) => {
      const at = 700 + k * (FLASH_MS + GAP_MS)
      timers.push(setTimeout(() => setLit(n), at))
      timers.push(setTimeout(() => setLit(null), at + FLASH_MS))
    })
    timers.push(setTimeout(() => setShowing(false), 700 + seq.length * (FLASH_MS + GAP_MS)))
    return () => timers.forEach(clearTimeout)
  }, [q.i, seq])

  const tap = (n: number) => {
    if (showing || q.feedback) return
    const expected = seq[input.length]
    if (n !== expected) { setWrong(n); q.answer(false); return }
    const next = [...input, n]
    setInput(next)
    setLit(n); setTimeout(() => setLit((cur) => (cur === n ? null : cur)), 180)
    if (next.length === seq.length) q.answer(true)
  }

  // ตำแหน่งนิวรอน 3 เลเยอร์ × 3 ตัว พร้อมเส้นเชื่อม
  const pos = (n: number) => ({ x: 60 + (n % 3) * 100, y: 50 + Math.floor(n / 3) * 90 })
  return (
    <div>
      <QuizHeader {...q} total={seqs.length} seconds={info.seconds} label="รอบ" />
      <p className="center" style={{ marginBottom: 8, fontWeight: 500, color: showing ? 'var(--accent)' : 'var(--primary)' }}>
        {showing ? <><Eye size={16} style={{ verticalAlign: -3 }} /> ดูให้ดี... ({seq.length} ตัว)</> : `ถึงตาเรา แตะตามลำดับ (${input.length}/${seq.length})`}
      </p>
      <div className="card" style={{ padding: 8 }}>
        <svg viewBox="0 0 320 290" width="100%" style={{ display: 'block', touchAction: 'manipulation' }}>
          {[0, 1, 2, 3, 4, 5].map((a) => [0, 1, 2].map((b) => {
            const from = pos(a), to = pos(Math.floor(a / 3) * 3 + 3 + b)
            return a < 6 && Math.floor(a / 3) * 3 + 3 + b < 9 ? <line key={`${a}-${b}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke="#efe5d8" strokeWidth="2" /> : null
          }))}
          {Array.from({ length: 9 }, (_, n) => {
            const p = pos(n)
            const on = lit === n
            const bad = wrong === n
            return (
              <g key={n} onPointerDown={() => tap(n)} style={{ cursor: showing ? 'default' : 'pointer' }}>
                <circle cx={p.x} cy={p.y} r={30} fill={bad ? '#b5574b' : on ? '#c49a6c' : '#fffdf9'} stroke={on ? '#8b6b4a' : '#ebe1d3'} strokeWidth={on ? 5 : 3} style={{ transition: 'fill .12s' }} />
                {on && <circle cx={p.x} cy={p.y} r={40} fill="none" stroke="#c49a6c" strokeWidth="2" opacity=".5" />}
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}

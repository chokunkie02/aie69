import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, X, Timer } from 'lucide-react'
import { useCountdown, TimeBar } from '../components/common'
import { BLUR_BANK, DEBUG_BANK } from '../content/questions'
import { shuffle } from '../lib/api'
import type { GameInfo } from '../config'

export interface MiniGameProps {
  info: GameInfo
  onDone: (score: number, total: number) => void
}

type Feedback = null | { correct: boolean }

// ลำดับข้อ + จับเวลา + คะแนน ใช้ร่วมกันในเกมแบบตอบทีละข้อ
export function useQuizFlow(total: number, seconds: number, onDone: MiniGameProps['onDone'], feedbackMs = 700, extraPause = false) {
  const [i, setI] = useState(0)
  const [score, setScore] = useState(0)
  const [feedback, setFeedback] = useState<Feedback>(null)
  const scoreRef = useRef(0)

  const answer = (correct: boolean) => {
    if (feedback) return
    if (correct) { scoreRef.current += 1; setScore(scoreRef.current) }
    setFeedback({ correct })
    setTimeout(() => {
      setFeedback(null)
      if (i + 1 >= total) onDone(scoreRef.current, total)
      else setI(i + 1)
    }, feedbackMs)
  }
  const left = useCountdown(seconds, i, () => answer(false), feedback !== null || extraPause)
  return { i, score, left, feedback, answer }
}

export function QuizHeader({ i, total, score, left, seconds, feedback, label = 'ข้อ' }: { i: number; total: number; score: number; left: number; seconds: number; feedback: Feedback; label?: string }) {
  return (
    <div className="stack" style={{ gap: 8, marginBottom: 14 }}>
      <div className="row between">
        <span className="pill">{label} {i + 1}/{total}</span>
        {feedback ? (
          <span className={`pill ${feedback.correct ? 'good' : 'bad'} pop`}>
            {feedback.correct ? <><Check size={14} /> ถูก</> : <><X size={14} /> ผิด</>}
          </span>
        ) : (
          <span className="pill"><Timer size={14} /> {(left / 1000).toFixed(1)} วิ</span>
        )}
        <span className="pill good">ถูก {score}</span>
      </div>
      <TimeBar leftMs={left} totalMs={seconds * 1000} />
    </div>
  )
}

/* Blurry Vision */
export function BlurGame({ info, onDone }: MiniGameProps) {
  const items = useMemo(() => shuffle(BLUR_BANK).slice(0, info.rounds).map((it) => ({ ...it, shown: shuffle([...it.options]) })), [info.rounds])
  const q = useQuizFlow(items.length, info.seconds, onDone)
  const item = items[q.i]
  const [chosen, setChosen] = useState<string | null>(null)
  useEffect(() => setChosen(null), [q.i])
  const ratio = q.feedback ? 0 : q.left / (info.seconds * 1000)
  const blur = Math.pow(ratio, 0.8) * 22
  const zoom = 1 + ratio * 2.4
  const Icon = item.icon
  const answerText = item.options[0]

  return (
    <div>
      <QuizHeader {...q} total={items.length} seconds={info.seconds} />
      <div style={{ height: 200, borderRadius: 16, overflow: 'hidden', background: '#fff', border: '1px solid var(--border)', display: 'grid', placeItems: 'center', marginBottom: 14 }}>
        <div style={{ filter: `blur(${blur}px)`, transform: `scale(${zoom}) rotate(${ratio * 30}deg)`, transition: 'filter .1s linear, transform .1s linear', color: 'var(--primary)' }}>
          <Icon size={120} strokeWidth={1.6} />
        </div>
      </div>
      <div className="game-grid">
        {item.shown.map((o) => (
          <button
            key={o}
            className={`btn ${q.feedback && o === answerText ? 'good' : ''} ${q.feedback && chosen === o && o !== answerText ? 'bad' : ''}`}
            onClick={() => { if (!q.feedback) { setChosen(o); q.answer(o === answerText) } }}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  )
}

/* Debug Me: วาดโค้ดลง canvas ให้ก๊อปข้อความไม่ได้ */
function CodeLineCanvas({ text, lineNo }: { text: string; lineNo: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const dpr = window.devicePixelRatio || 1
    const w = c.parentElement?.clientWidth ?? 320
    const h = 34
    c.width = w * dpr
    c.height = h * dpr
    c.style.width = `${w}px`
    c.style.height = `${h}px`
    const ctx = c.getContext('2d')!
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, w, h)
    ctx.font = '13px Consolas, "Courier New", monospace'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#94a3b8'
    ctx.fillText(String(lineNo), 8, h / 2)
    ctx.fillStyle = '#1e293b'
    const comment = text.indexOf('#')
    const code = comment >= 0 ? text.slice(0, comment) : text
    ctx.fillText(code, 30, h / 2)
    if (comment >= 0) {
      ctx.fillStyle = '#64748b'
      ctx.fillText(text.slice(comment), 30 + ctx.measureText(code).width, h / 2)
    }
  }, [text, lineNo])
  return <canvas ref={ref} />
}

export function DebugGame({ info, onDone }: MiniGameProps) {
  const items = useMemo(() => shuffle(DEBUG_BANK).slice(0, info.rounds), [info.rounds])
  const q = useQuizFlow(items.length, info.seconds, onDone)
  const item = items[q.i]
  const [chosen, setChosen] = useState<number | null>(null)
  useEffect(() => setChosen(null), [q.i])
  return (
    <div>
      <QuizHeader {...q} total={items.length} seconds={info.seconds} />
      <p className="muted center" style={{ marginBottom: 10 }}>แตะบรรทัดที่ทำให้โค้ดพังหรือได้ผลผิด</p>
      <div className="code-lines" onContextMenu={(e) => e.preventDefault()}>
        {item.code.map((line, idx) => (
          <button
            key={`${q.i}-${idx}`}
            className={`code-line ${q.feedback && idx === item.bug ? 'right' : ''} ${q.feedback && chosen === idx && idx !== item.bug ? 'wrong' : ''}`}
            onClick={() => { if (!q.feedback) { setChosen(idx); q.answer(idx === item.bug) } }}
          >
            <CodeLineCanvas text={line} lineNo={idx + 1} />
          </button>
        ))}
      </div>
    </div>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { useCountdown, TimeBar } from '../components/common'
import { ACRONYM_SETS, CLASSIFIER_SETS, DEBUG_SETS, HUMANAI_SETS } from '../content/questions'
import { shuffle } from '../lib/api'

export interface MiniGameProps {
  setIndex: number
  seconds: number
  onDone: (score: number, total: number) => void
}

type Feedback = null | { correct: boolean }

// ลำดับข้อ + จับเวลา + คะแนน ใช้ร่วมกันทุกเกมแบบตอบทีละข้อ
function useQuizFlow(total: number, seconds: number, onDone: MiniGameProps['onDone']) {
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
    }, 700)
  }
  const left = useCountdown(seconds, i, () => answer(false), feedback !== null)
  return { i, score, left, feedback, answer }
}

function QuizHeader({ i, total, score, left, seconds, feedback }: { i: number; total: number; score: number; left: number; seconds: number; feedback: Feedback }) {
  return (
    <div className="stack" style={{ gap: 8, marginBottom: 14 }}>
      <div className="row between">
        <span className="pill">ข้อ {i + 1}/{total}</span>
        {feedback ? (
          <span className={`pill ${feedback.correct ? 'good' : 'bad'} pop`}>{feedback.correct ? '✓ ถูก' : '✗ ผิด'}</span>
        ) : (
          <span className="pill">⏱ {(left / 1000).toFixed(1)} วิ</span>
        )}
        <span className="pill good">ถูก {score}</span>
      </div>
      <TimeBar leftMs={left} totalMs={seconds * 1000} />
    </div>
  )
}

/* 🔤 Acronym Hell */
export function AcronymGame({ setIndex, seconds, onDone }: MiniGameProps) {
  const items = ACRONYM_SETS[setIndex]
  const q = useQuizFlow(items.length, seconds, onDone)
  const item = items[q.i]
  const tiles = useMemo(() => shuffle([...item.words, ...item.decoys], setIndex * 100 + q.i + 7), [item, setIndex, q.i])
  const [picked, setPicked] = useState<number[]>([])
  const [wrongTile, setWrongTile] = useState<number | null>(null)
  useEffect(() => { setPicked([]); setWrongTile(null) }, [q.i])

  const tap = (idx: number) => {
    if (q.feedback || picked.includes(idx)) return
    const expected = item.words[picked.length]
    if (tiles[idx] !== expected) { setWrongTile(idx); q.answer(false); return }
    const next = [...picked, idx]
    setPicked(next)
    if (next.length === item.words.length) q.answer(true)
  }

  return (
    <div>
      <QuizHeader {...q} total={items.length} seconds={seconds} />
      <div className="center" style={{ margin: '10px 0 6px' }}>
        <div style={{ fontSize: '3rem', fontWeight: 700, color: 'var(--primary)', letterSpacing: 4 }}>{item.acronym}</div>
        <div style={{ minHeight: 30, fontSize: '1.05rem' }}>
          {picked.map((p) => tiles[p]).join(' ') || <span className="muted">แตะคำเรียงตามลำดับ</span>}
          {q.feedback && !q.feedback.correct && <div className="muted">เฉลย: {item.words.join(' ')}</div>}
        </div>
      </div>
      <div className="row wrap" style={{ justifyContent: 'center', gap: 8 }}>
        {tiles.map((t, idx) => (
          <button
            key={idx}
            className={`btn sm ${picked.includes(idx) ? 'good' : ''} ${wrongTile === idx ? 'bad shake' : ''}`}
            onClick={() => tap(idx)}
            disabled={picked.includes(idx)}
          >
            {t}
          </button>
        ))}
      </div>
    </div>
  )
}

/* 🐱 Image Classifier */
export function ClassifierGame({ setIndex, seconds, onDone }: MiniGameProps) {
  const items = CLASSIFIER_SETS[setIndex]
  const q = useQuizFlow(items.length, seconds, onDone)
  const item = items[q.i]
  const options = useMemo(() => shuffle([...item.options], setIndex * 50 + q.i + 3), [item, setIndex, q.i])
  const [chosen, setChosen] = useState<string | null>(null)
  useEffect(() => setChosen(null), [q.i])
  const ratio = q.feedback ? 0 : q.left / (seconds * 1000)
  const blur = Math.pow(ratio, 0.8) * 26
  const zoom = 1 + ratio * 2.2

  return (
    <div>
      <QuizHeader {...q} total={items.length} seconds={seconds} />
      <div style={{ height: 190, borderRadius: 16, overflow: 'hidden', background: '#fff', border: '1px solid var(--border)', display: 'grid', placeItems: 'center', marginBottom: 14 }}>
        <div style={{ fontSize: '7.5rem', filter: `blur(${blur}px)`, transform: `scale(${zoom}) rotate(${ratio * 25}deg)`, transition: 'filter .1s linear, transform .1s linear', userSelect: 'none' }}>
          {item.emoji}
        </div>
      </div>
      <div className="game-grid">
        {options.map((o) => (
          <button
            key={o}
            className={`btn ${q.feedback && o === item.options[0] ? 'good' : ''} ${q.feedback && chosen === o && o !== item.options[0] ? 'bad' : ''}`}
            onClick={() => { if (!q.feedback) { setChosen(o); q.answer(o === item.options[0]) } }}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  )
}

/* 🧠 Human or AI? */
export function HumanAiGame({ setIndex, seconds, onDone }: MiniGameProps) {
  const items = HUMANAI_SETS[setIndex]
  const q = useQuizFlow(items.length, seconds, onDone)
  const item = items[q.i]
  return (
    <div>
      <QuizHeader {...q} total={items.length} seconds={seconds} />
      <div className="card" style={{ minHeight: 130, display: 'grid', placeItems: 'center', fontSize: '1.05rem', lineHeight: 1.6, userSelect: 'none', WebkitUserSelect: 'none', marginBottom: 14 }}>
        “{item.text}”
      </div>
      <div className="game-grid">
        <button className={`btn ${q.feedback && !item.ai ? 'good' : ''}`} style={{ padding: 18, fontSize: '1.1rem' }} onClick={() => q.answer(!item.ai)}>🙋 คนเขียน</button>
        <button className={`btn ${q.feedback && item.ai ? 'good' : ''}`} style={{ padding: 18, fontSize: '1.1rem' }} onClick={() => q.answer(item.ai)}>🤖 AI เขียน</button>
      </div>
    </div>
  )
}

/* 🐛 Debug Me: วาดโค้ดลง canvas ให้ก๊อปข้อความไม่ได้ */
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
    ctx.fillStyle = '#c4b5a3'
    ctx.fillText(String(lineNo), 8, h / 2)
    ctx.fillStyle = '#3e2f23'
    const comment = text.indexOf('#')
    const code = comment >= 0 ? text.slice(0, comment) : text
    ctx.fillText(code, 30, h / 2)
    if (comment >= 0) {
      ctx.fillStyle = '#9a8774'
      ctx.fillText(text.slice(comment), 30 + ctx.measureText(code).width, h / 2)
    }
  }, [text, lineNo])
  return <canvas ref={ref} />
}

export function DebugGame({ setIndex, seconds, onDone }: MiniGameProps) {
  const items = DEBUG_SETS[setIndex]
  const q = useQuizFlow(items.length, seconds, onDone)
  const item = items[q.i]
  const [chosen, setChosen] = useState<number | null>(null)
  useEffect(() => setChosen(null), [q.i])
  return (
    <div>
      <QuizHeader {...q} total={items.length} seconds={seconds} />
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

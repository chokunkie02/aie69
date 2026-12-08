import { useEffect, useState } from 'react'
import { Lock, CheckCircle2, Loader2 } from 'lucide-react'
import {
  DEFAULT_CONFIG, GAMES, GAME_SUBTITLE, GAME_TITLE, MAX_ATTEMPTS, PARAM_INFO, PASS_SCORE,
  formatParam, type GameInfo, type ParamKey,
} from '../config'
import { apiGet, apiPost, fmtTime, pct, timerLeft, useNow, usePoll, type Me, type StateResp } from '../lib/api'
import { ScenarioCard, TrainChart, ChartLegend } from '../components/common'
import { PickParam } from './PickParam'
import { AcronymGame, ClassifierGame, DebugGame, HumanAiGame, type MiniGameProps } from '../games/QuizGames'
import { GradientGame } from '../games/GradientGame'

const PID_KEY = 'tym:pid'

const GAME_COMPONENTS: Record<string, (p: MiniGameProps) => React.ReactElement> = {
  gradient: GradientGame,
  acronym: AcronymGame,
  classifier: ClassifierGame,
  humanai: HumanAiGame,
  debug: DebugGame,
}

type Active =
  | { stage: 'playing'; game: GameInfo; setIndex: number }
  | { stage: 'result'; game: GameInfo; score: number; total: number; passed: boolean }
  | { stage: 'pick'; game: GameInfo }

export default function PlayerApp() {
  const [pid, setPid] = useState<string | null>(() => localStorage.getItem(PID_KEY))
  const poll = usePoll(async () => ({ ...(await apiGet<StateResp>('state', pid ? { pid } : {})), forPid: pid }), 1500, [pid])
  const state = poll.data
  const now = useNow(state?.serverNow)

  // ถ้ารีเซ็ตเกมแล้ว pid เดิมจะไม่มีในระบบ → กลับไปหน้าเข้าเกม
  useEffect(() => {
    if (pid && state && state.forPid === pid && !state.me) { localStorage.removeItem(PID_KEY); setPid(null) }
  }, [pid, state])

  if (!state) {
    return (
      <div className="app center" style={{ paddingTop: 120 }}>
        <Loader2 className="spin" /> <p className="muted">{poll.error ?? 'กำลังโหลด...'}</p>
      </div>
    )
  }

  if (pid && state.forPid !== pid) {
    return <div className="app center" style={{ paddingTop: 120 }}><Loader2 className="spin" /></div>
  }

  if (!pid || !state.me) {
    return <Join phase={state.phase} onJoined={(id) => { localStorage.setItem(PID_KEY, id); setPid(id); poll.refresh() }} />
  }

  const me = state.me
  const left = timerLeft(state.timer, now)

  return (
    <div className="app">
      <header className="header" style={{ marginBottom: 14 }}>
        <h1 className="title" style={{ fontSize: '1.4rem' }}>{GAME_TITLE}</h1>
        <div className="row" style={{ justifyContent: 'center', marginTop: 6, gap: 8 }}>
          <span className="pill">👤 {me.name}</span>
          {state.phase === 'play' && <span className={`pill ${left < 60_000 ? 'bad' : ''}`}>⏱ {fmtTime(left)}</span>}
        </div>
      </header>
      {state.phase === 'lobby' && <Lobby />}
      {state.phase === 'play' && <PlayPhase me={me} pid={pid} onMe={(m) => poll.setData({ ...state, me: m })} />}
      {state.phase === 'training' && <Training me={me} />}
      {state.phase === 'leaderboard' && <Results me={me} reveal={false} />}
      {state.phase === 'reveal' && <Results me={me} reveal />}
      {poll.error && <p className="error" style={{ marginTop: 12 }}>⚠️ {poll.error}</p>}
    </div>
  )
}

function Join({ phase, onJoined }: { phase: string; onJoined: (pid: string) => void }) {
  const [name, setName] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const closed = phase !== 'lobby' && phase !== 'play'
  const submit = async () => {
    if (!name.trim() || busy) return
    setBusy(true); setErr(null)
    try {
      const r = await apiPost<{ pid: string }>('join', { name: name.trim() })
      onJoined(r.pid)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'เข้าเกมไม่ได้')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="app" style={{ paddingTop: 60 }}>
      <header className="header">
        <div style={{ fontSize: '3rem' }}>🤖</div>
        <h1 className="title">{GAME_TITLE}</h1>
        <p className="subtitle">{GAME_SUBTITLE}</p>
      </header>
      <div className="card stack">
        {closed ? (
          <p className="center">เกมรอบนี้ปิดรับผู้เล่นแล้ว 🙏</p>
        ) : (
          <>
            <label className="muted">ชื่อเล่นของน้อง</label>
            <input className="input" maxLength={20} value={name} placeholder="เช่น ต้นข้าว" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} autoFocus />
            <button className="btn primary block" disabled={!name.trim() || busy} onClick={submit}>เข้าเกม</button>
            {err && <p className="error">{err}</p>}
          </>
        )}
      </div>
    </div>
  )
}

function Lobby() {
  return (
    <div className="stack fade-in">
      <div className="card center">
        <div style={{ fontSize: '2.4rem' }}>⏳</div>
        <h3 style={{ marginTop: 6 }}>เข้าเกมแล้ว รอพี่กดเริ่มนะ</h3>
        <p className="muted" style={{ marginTop: 6 }}>ระหว่างรอ อ่านโจทย์ให้ดี ข้อมูลในโจทย์คือคำใบ้ว่าควรตั้งค่ายังไง</p>
      </div>
      <ScenarioCard />
    </div>
  )
}

/* ───────────── ช่วงเล่นมินิเกม ───────────── */

function PlayPhase({ me, pid, onMe }: { me: Me; pid: string; onMe: (m: Me) => void }) {
  const [active, setActive] = useState<Active | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // ถ้ารีเฟรชตอนกำลังตั้งค่า: ยังอยู่ในเวลา → กลับไปหน้าตั้งค่า, เลยเวลา → ส่งว่าหมดเวลา
  useEffect(() => {
    if (active) return
    for (const g of GAMES) {
      const p = me.games[g.key]
      if (p.passed && !p.picked) {
        if (p.pickDeadline && p.pickDeadline > Date.now() + 1500) setActive({ stage: 'pick', game: g })
        else apiPost<{ me: Me }>('pick', { pid, game: g.key, timeout: true }).then((r) => onMe(r.me)).catch(() => {})
        break
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me, active])

  const start = async (g: GameInfo) => {
    if (busy) return
    setBusy(true); setErr(null)
    try {
      const r = await apiPost<{ setIndex: number; me: Me }>('start', { pid, game: g.key })
      onMe(r.me)
      setActive({ stage: 'playing', game: g, setIndex: r.setIndex })
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'เริ่มเกมไม่ได้')
    } finally {
      setBusy(false)
    }
  }

  const finishGame = async (g: GameInfo, score: number, total: number) => {
    const passed = g.key === 'gradient' ? score >= 1 : score >= PASS_SCORE
    try {
      const r = await apiPost<{ me: Me }>('result', { pid, game: g.key, passed })
      onMe(r.me)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'ส่งผลไม่ได้')
    }
    // ผ่านแล้วเข้าหน้าตั้งค่าทันที เพราะเวลา 10 วินาทีเริ่มนับแล้ว
    setActive(passed ? { stage: 'pick', game: g } : { stage: 'result', game: g, score, total, passed })
  }

  const pick = async (g: GameInfo, value: number | string | boolean | null) => {
    try {
      const r = await apiPost<{ me: Me }>('pick', value === null ? { pid, game: g.key, timeout: true } : { pid, game: g.key, value })
      onMe(r.me)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'ตั้งค่าไม่สำเร็จ')
    }
    setActive(null)
  }

  if (active?.stage === 'playing') {
    const Comp = GAME_COMPONENTS[active.game.key]
    return (
      <div className="card fade-in">
        <div className="card-title" style={{ justifyContent: 'center' }}>{active.game.emoji} {active.game.name}</div>
        <Comp key={`${active.game.key}-${active.setIndex}`} setIndex={active.setIndex} seconds={active.game.secondsPerItem} onDone={(s, t) => finishGame(active.game, s, t)} />
      </div>
    )
  }

  if (active?.stage === 'result') {
    const g = active.game
    const prog = me.games[g.key]
    const remaining = MAX_ATTEMPTS - prog.attempts
    return (
      <div className="card center pop stack">
        <div style={{ fontSize: '3rem' }}>{active.passed ? '🎉' : '😢'}</div>
        <h2>{active.passed ? 'ผ่าน!' : 'ยังไม่ผ่าน'}</h2>
        <p className="muted">
          {g.key === 'gradient' ? (active.passed ? 'หาจุดต่ำสุดเจอ' : 'หาจุดต่ำสุดไม่เจอ') : `ถูก ${active.score}/${active.total} ข้อ (ต้องถูก ${PASS_SCORE} ข้อ)`}
        </p>
        {active.passed ? (
          <button className="btn primary block" onClick={() => setActive({ stage: 'pick', game: g })}>ไปตั้งค่า {g.paramName} →</button>
        ) : remaining > 0 ? (
          <>
            <button className="btn primary block" disabled={busy} onClick={() => start(g)}>ลองใหม่ (เหลือโจทย์ {remaining} ชุด)</button>
            <button className="btn ghost block" onClick={() => setActive(null)}>กลับไปเลือกเกมอื่น</button>
          </>
        ) : (
          <>
            <p className="error">ใช้โจทย์ครบ 5 ชุดแล้ว {g.paramName} จะใช้ค่าเริ่มต้น</p>
            <button className="btn block" onClick={() => setActive(null)}>กลับ</button>
          </>
        )}
      </div>
    )
  }

  if (active?.stage === 'pick') {
    return <PickParam param={active.game.param} onSubmit={(v) => pick(active.game, v)} />
  }

  const done = GAMES.filter((g) => me.games[g.key].picked || (!me.games[g.key].passed && me.games[g.key].attempts >= MAX_ATTEMPTS)).length

  return (
    <div className="stack fade-in">
      <div className="card">
        <div className="row between" style={{ marginBottom: 10 }}>
          <span className="card-title" style={{ margin: 0 }}>🎮 เลือกมินิเกม</span>
          <span className="pill">{done}/5</span>
        </div>
        <p className="muted" style={{ marginBottom: 12 }}>ผ่านเกมเพื่อปลดล็อกสิทธิ์ตั้งค่า ไม่ผ่าน = ใช้ค่าเริ่มต้นแย่ๆ</p>
        <div className="game-grid">
          {GAMES.map((g) => {
            const p = me.games[g.key]
            const lockedOut = !p.passed && p.attempts >= MAX_ATTEMPTS
            const picked = p.picked
            const value = me.config[g.param as keyof typeof me.config]
            return (
              <button
                key={g.key}
                className={`game-card ${picked ? 'done' : ''} ${lockedOut ? 'locked' : ''}`}
                disabled={picked || lockedOut || busy}
                onClick={() => start(g)}
                style={g.key === 'debug' ? { gridColumn: '1 / -1' } : undefined}
              >
                <span className="emoji">{g.emoji}</span>
                <span className="gname">{g.name}</span>
                <span className="gparam">ปลดล็อก: {g.paramName}</span>
                {picked && (
                  <span className="pill good" style={{ marginTop: 4 }}>
                    <CheckCircle2 size={14} /> {value !== undefined ? formatParam(g.param, { ...DEFAULT_CONFIG, ...me.config }) : 'หมดเวลา (ค่าเริ่มต้น)'}
                  </span>
                )}
                {lockedOut && <span className="pill bad" style={{ marginTop: 4 }}><Lock size={12} /> หมดสิทธิ์</span>}
                {!picked && !lockedOut && p.attempts > 0 && <span className="muted" style={{ fontSize: '0.75rem' }}>ใช้ไป {p.attempts}/5 ชุด</span>}
              </button>
            )
          })}
        </div>
        {err && <p className="error" style={{ marginTop: 10 }}>{err}</p>}
      </div>
      <ConfigCard me={me} />
      <ScenarioCard compact />
      {done === 5 && <div className="card center pop">✅ ตั้งค่าครบแล้ว รอหมดเวลาแล้วโมเดลจะเริ่มเทรน</div>}
    </div>
  )
}

function ConfigCard({ me }: { me: Me }) {
  const c = { ...DEFAULT_CONFIG, ...me.config }
  return (
    <div className="card">
      <div className="card-title">⚙️ ค่าของโมเดลตอนนี้</div>
      {(Object.keys(PARAM_INFO) as ParamKey[]).map((k) => {
        const set = me.config[k] !== undefined
        return (
          <div key={k} className="row between" style={{ padding: '6px 0', borderBottom: '1px solid #f4ede3' }}>
            <span>{PARAM_INFO[k].name}</span>
            <span style={{ fontWeight: 500, color: set ? 'var(--primary)' : 'var(--text-dim)' }}>
              {formatParam(k, c)} {!set && <small>(ค่าเริ่มต้น)</small>}
            </span>
          </div>
        )
      })}
    </div>
  )
}

/* ───────────── ช่วงเทรน / ผลลัพธ์ ───────────── */

function Training({ me }: { me: Me }) {
  const r = me.result
  const [upto, setUpto] = useState(0)
  useEffect(() => {
    if (!r) return
    setUpto(0)
    const n = r.curve.length
    const step = Math.max(80, 8000 / n)
    let i = 0
    const id = setInterval(() => { i += 1; setUpto(i); if (i >= n) clearInterval(id) }, step)
    return () => clearInterval(id)
  }, [r?.curve.length]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!r) return <div className="card center">กำลังเตรียมเทรน...</div>
  const cur = r.curve[Math.max(0, Math.min(upto, r.curve.length) - 1)]
  const finished = upto >= r.curve.length
  return (
    <div className="stack fade-in">
      <div className="card">
        <div className="row between" style={{ marginBottom: 8 }}>
          <span className="card-title" style={{ margin: 0 }}>🔥 กำลังเทรน...</span>
          <span className="pill">Epoch {Math.min(upto, r.curve.length)}/{r.curve.length}</span>
        </div>
        <TrainChart curve={r.curve} upto={upto} />
        <ChartLegend />
        <div className="row between" style={{ marginTop: 10 }}>
          <span>Train loss: <b>{cur?.trainLoss == null ? 'NaN 💥' : cur.trainLoss.toFixed(3)}</b></span>
          <span>Val acc: <b>{pct(cur?.valAcc)}</b></span>
        </div>
      </div>
      {finished && (
        <div className="card center pop">
          {r.diverged ? (
            <>
              <div style={{ fontSize: '2.5rem' }}>💥</div>
              <h3>Loss ระเบิดเป็น NaN!</h3>
              <p className="muted">Learning rate สูงเกินไปสำหรับ optimizer นี้</p>
            </>
          ) : (
            <>
              <p className="muted">Validation Accuracy</p>
              <div className="big-timer">{pct(r.val)}</div>
            </>
          )}
          <p className="muted" style={{ marginTop: 8 }}>ดูอันดับบนจอใหญ่ได้เลย 👀</p>
        </div>
      )}
      <ConfigCard me={me} />
    </div>
  )
}

function Results({ me, reveal }: { me: Me; reveal: boolean }) {
  const r = me.result
  if (!r) return <div className="card center">ไม่มีผลเทรน</div>
  return (
    <div className="stack fade-in">
      <div className="card center pop">
        <p className="muted">Validation Accuracy</p>
        <div className="big-timer">{pct(r.val)}</div>
        {reveal && r.test !== undefined ? (
          <>
            <p className="muted" style={{ marginTop: 12 }}>🎯 Test Accuracy (ของจริง)</p>
            <div className="big-timer" style={{ color: r.test < r.val - 0.05 ? 'var(--bad)' : 'var(--good)' }}>{pct(r.test)}</div>
            <div className="stack" style={{ gap: 4, marginTop: 10, fontSize: '0.9rem' }}>
              {(r.shiftPenalty ?? 0) > 0.05 && <span className="pill bad">🌙 ไม่เปิด Augmentation เจอรูปกลางคืนแล้วร่วง</span>}
              {(r.overfit ?? 0) > 0.01 && <span className="pill bad">📚 Overfit: จำข้อมูลเทรนมากเกินไป</span>}
              {(r.budgetPenalty ?? 0) > 0 && <span className="pill bad">💸 เกินงบ GPU โดนหัก {pct(r.budgetPenalty)}</span>}
              {r.diverged && <span className="pill bad">💥 Learning rate สูงไป โมเดลพัง</span>}
            </div>
          </>
        ) : (
          <p className="muted" style={{ marginTop: 10 }}>รอพี่เฉลย Test Accuracy บนจอใหญ่...</p>
        )}
      </div>
      <ConfigCard me={me} />
    </div>
  )
}

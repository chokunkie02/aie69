import { useEffect, useRef, useState } from 'react'
import {
  Lock, CheckCircle2, Loader2, User, Timer, Hourglass, Gamepad2, Settings2, Flame, Target, Moon, BookOpen,
  Coins, Zap, PartyPopper, Frown, QrCode, Bot, AlertTriangle, Monitor, RotateCcw,
} from 'lucide-react'
import {
  DEFAULT_CONFIG, GAMES, GAME_SUBTITLE, GAME_TITLE, PARAM_INFO,
  formatParam, type GameInfo, type ParamKey,
} from '../config'
import { apiGet, apiPost, fmtTime, pct, timerLeft, useNow, usePoll, type Me, type StateResp } from '../lib/api'
import { ScenarioCard, TrainChart, ChartLegend } from '../components/common'
import { PickParam } from './PickParam'
import { HowToButton } from '../dashboard/HowToVideo'
import { BlurGame, DebugGame, type MiniGameProps } from '../games/QuizGames'
import { MemoryGame } from '../games/NewGames'

const PID_KEY = 'tym:pid'

const GAME_COMPONENTS: Record<string, (p: MiniGameProps) => React.ReactElement> = {
  debug: DebugGame,
  blur: BlurGame,
  memory: MemoryGame,
}

type Active =
  | { stage: 'playing'; game: GameInfo; round: number }
  | { stage: 'result'; game: GameInfo; score: number; total: number }
  | { stage: 'pick'; game: GameInfo }
  | { stage: 'task'; game: GameInfo }

export default function PlayerApp() {
  const [pid, setPid] = useState<string | null>(() => localStorage.getItem(PID_KEY))
  const poll = usePoll(async () => ({ ...(await apiGet<StateResp>('state', pid ? { pid } : {})), forPid: pid }), 1500, [pid])
  const state = poll.data
  const now = useNow(state?.serverNow)

  // ถ้ารีเซ็ตเกมแล้ว pid เดิมจะไม่มีในระบบ → กลับไปหน้าเข้าเกม
  // ต้องหาไม่เจอติดกัน 3 ครั้งก่อน ถึงจะให้ล็อกอินใหม่ (กันเน็ตหรือเซิร์ฟเวอร์สะดุดครั้งเดียวแล้วเด้งออก)
  const misses = useRef(0)
  const lastMe = useRef<{ pid: string; me: Me } | null>(null)
  useEffect(() => {
    if (!pid || !state || state.forPid !== pid) return
    if (state.me) { misses.current = 0; return }
    misses.current += 1
    if (misses.current >= 3) { misses.current = 0; localStorage.removeItem(PID_KEY); setPid(null) }
  }, [pid, state])

  if (!state || (pid && state.forPid !== pid)) {
    return (
      <div className="app center" style={{ paddingTop: 120 }}>
        <Loader2 className="spin" /> <p className="muted">{poll.error ?? 'กำลังโหลด...'}</p>
      </div>
    )
  }

  // ระหว่างรอ (ตอบไม่เจอผู้เล่นชั่วคราว) ใช้ข้อมูลล่าสุดไปก่อน หน้าจอจะได้ไม่เด้ง
  if (pid && state.me) lastMe.current = { pid, me: state.me }
  const curMe = state.me ?? (pid && lastMe.current?.pid === pid ? lastMe.current.me : null)

  if (!pid || !curMe) {
    return <Join phase={state.phase} onJoined={(id) => { localStorage.setItem(PID_KEY, id); setPid(id); poll.refresh() }} />
  }

  const me = curMe
  const left = timerLeft(state.timer, now)

  if (!me.name) {
    return <SetNickname pid={pid} onDone={(m) => { if (m) poll.setData({ ...state, me: m }) }} onLogout={() => { localStorage.removeItem(PID_KEY); setPid(null) }} />
  }

  return (
    <div className="app">
      <header className="header" style={{ marginBottom: 14 }}>
        <h1 className="title" style={{ fontSize: '1.4rem' }}>{GAME_TITLE}</h1>
        <div className="row" style={{ justifyContent: 'center', marginTop: 6, gap: 8 }}>
          <span className="pill"><User size={14} /> {me.name}</span>
          {state.phase === 'play' && <span className={`pill ${left < 60_000 ? 'bad' : ''}`}><Timer size={14} /> {fmtTime(left)}</span>}
          <HowToButton />
        </div>
      </header>
      {state.phase === 'lobby' && <Lobby />}
      {state.phase === 'play' && <PlayPhase me={me} pid={pid} onMe={(m) => poll.setData({ ...state, me: m })} />}
      {state.phase === 'training' && <Training me={me} />}
      {state.phase === 'leaderboard' && <Results me={me} reveal={false} />}
      {state.phase === 'reveal' && <Results me={me} reveal />}
      {poll.error && <p className="error" style={{ marginTop: 12 }}><AlertTriangle size={14} style={{ verticalAlign: -2 }} /> {poll.error}</p>}
    </div>
  )
}

export function Join({ phase, onJoined, game = 'train', title = GAME_TITLE, subtitle = GAME_SUBTITLE }: { phase: string; onJoined: (pid: string) => void; game?: 'train' | 'pair'; title?: string; subtitle?: string }) {
  const [user, setUser] = useState('')
  const [pass, setPass] = useState('')
  const [adminMode, setAdminMode] = useState(false)
  const field = useRef<HTMLInputElement>(null)
  useEffect(() => { field.current?.focus() }, [adminMode])
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const closed = phase !== 'lobby' && phase !== 'play'
  const submit = async () => {
    if (busy || (adminMode ? !pass : !user.trim())) return
    setBusy(true); setErr(null)
    try {
      const r = await apiPost<{ pid?: string; admin?: boolean; pin?: string }>('login', adminMode ? { user: 'admin', pass, game } : { user: user.trim(), game }, 1)
      if (r.admin && r.pin) {
        localStorage.setItem('tym:pin', r.pin)
        window.location.href = '/dashboard'
        return
      }
      if (r.pid) onJoined(r.pid)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'เข้าสู่ระบบไม่ได้')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="app" style={{ paddingTop: 60 }}>
      <header className="header">
        <div className="logo-badge"><Bot size={34} /></div>
        <h1 className="title">{title}</h1>
        <p className="subtitle">{subtitle}</p>
      </header>
      <div className="card stack">
        {closed && <p className="center muted">เกมรอบนี้ปิดรับผู้เล่นใหม่แล้ว (คนที่มีบัญชีในเกมแล้วยังเข้าดูผลได้)</p>}
        {adminMode ? (
          <>
            <label className="muted">รหัสแอดมิน</label>
            <input ref={field} className="input" type="password" autoComplete="current-password" maxLength={40} value={pass} onChange={(e) => { setPass(e.target.value); setErr(null) }} onKeyDown={(e) => e.key === 'Enter' && submit()} />
            <button className="btn primary block" disabled={!pass || busy} onClick={submit}>เข้าหน้าแอดมิน</button>
          </>
        ) : (
          <>
            <label className="muted">รหัสนักศึกษา</label>
            <input ref={field} className="input sid-input" inputMode="numeric" autoComplete="off" placeholder="เช่น 6910110036" maxLength={12} value={user} onChange={(e) => { setUser(e.target.value.replace(/D/g, '')); setErr(null) }} onKeyDown={(e) => e.key === 'Enter' && submit()} />
            <button className="btn primary block" disabled={!user.trim() || busy} onClick={submit}>เข้าเกม</button>
          </>
        )}
        {err && <p className="error">{err}</p>}
        <button type="button" className="link-btn" onClick={() => { setAdminMode(!adminMode); setErr(null); setPass('') }}>{adminMode ? 'กลับไปใส่รหัสนักศึกษา' : 'พี่แอดมิน'}</button>
      </div>
    </div>
  )
}

/* ล็อกอินครั้งแรก: ให้น้องตั้งชื่อเล่นที่จะโชว์บนจอ */
export function SetNickname({ pid, onDone, onLogout, action = 'setName' }: { pid: string; onDone: (me: Me | undefined, name: string) => void; onLogout: () => void; action?: string }) {
  const [name, setName] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const submit = async () => {
    if (!name.trim() || busy) return
    setBusy(true); setErr(null)
    try {
      const r = await apiPost<{ me?: Me }>(action, { pid, name: name.trim() })
      onDone(r.me, name.trim())
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'ตั้งชื่อไม่สำเร็จ')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="app" style={{ paddingTop: 60 }}>
      <header className="header">
        <div className="logo-badge"><User size={34} /></div>
        <h1 className="title">ตั้งชื่อเล่น</h1>
        <p className="subtitle">ชื่อนี้จะขึ้นบนจอใหญ่และ Leaderboard</p>
      </header>
      <div className="card stack">
        <label className="muted">ชื่อเล่นของน้อง</label>
        <input className="input" maxLength={20} value={name} placeholder="เช่น ต้นข้าว" onChange={(e) => { setName(e.target.value); setErr(null) }} onKeyDown={(e) => e.key === 'Enter' && submit()} autoFocus />
        <button className="btn primary block" disabled={!name.trim() || busy} onClick={submit}>ยืนยันชื่อ</button>
        {err && <p className="error">{err}</p>}
      </div>
      <div className="center" style={{ marginTop: 16 }}>
        <button className="btn ghost sm" onClick={onLogout}>ออกจากระบบ</button>
      </div>
    </div>
  )
}

function Lobby() {
  return (
    <div className="stack fade-in">
      <div className="card center">
        <Hourglass size={36} color="#9d4edd" />
        <h3 style={{ marginTop: 6 }}>เข้าเกมแล้ว รอพี่กดเริ่มนะ</h3>
        <p className="muted" style={{ marginTop: 6 }}>
          พอเริ่มแล้ว ให้เดินหา QR ทั้ง 5 ฐาน สแกนแล้วจะได้รหัส 4 หลัก เอามาใส่ในหน้านี้เพื่อปลดล็อกมินิเกม
        </p>
      </div>
      <ScenarioCard />
    </div>
  )
}

/* ───────────── ช่องใส่รหัสจากฐาน QR ───────────── */

function CodeEntry({ pid, onUnlocked }: { pid: string; onUnlocked: (me: Me, game: string, already: boolean) => void }) {
  const [code, setCode] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const submit = async () => {
    if (code.length !== 4 || busy) return
    setBusy(true); setErr(null)
    try {
      const r = await apiPost<{ me: Me; game: string; already: boolean }>('code', { pid, code })
      setCode('')
      onUnlocked(r.me, r.game, r.already)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'ใส่รหัสไม่สำเร็จ')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="card">
      <div className="card-title"><QrCode size={18} /> ใส่รหัสจากฐาน QR</div>
      <div className="row">
        <input
          className="input code-input"
          inputMode="numeric"
          pattern="[0-9]*"
          placeholder="0000"
          value={code}
          onChange={(e) => { setCode(e.target.value.replace(/\D/g, '').slice(0, 4)); setErr(null) }}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
        />
        <button className="btn primary" style={{ whiteSpace: 'nowrap' }} disabled={code.length !== 4 || busy} onClick={submit}>ปลดล็อก</button>
      </div>
      {err && <p className="error" style={{ marginTop: 8 }}>{err}</p>}
    </div>
  )
}

/* ───────────── ช่วงเล่นมินิเกม ───────────── */

function PlayPhase({ me, pid, onMe }: { me: Me; pid: string; onMe: (m: Me) => void }) {
  const [active, setActive] = useState<Active | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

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
    setBusy(true); setErr(null); setNotice(null)
    try {
      const r = await apiPost<{ round: number; me: Me }>('start', { pid, game: g.key })
      onMe(r.me)
      setActive({ stage: 'playing', game: g, round: r.round })
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'เริ่มเกมไม่ได้')
    } finally {
      setBusy(false)
    }
  }

  const finishGame = async (g: GameInfo, score: number, total: number) => {
    const passed = score >= g.pass
    try {
      const r = await apiPost<{ me: Me }>('result', { pid, game: g.key, passed })
      onMe(r.me)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'ส่งผลไม่ได้')
    }
    // ผ่านแล้วเข้าหน้าตั้งค่าทันที เพราะเวลา 10 วินาทีเริ่มนับแล้ว
    setActive(passed ? { stage: 'pick', game: g } : { stage: 'result', game: g, score, total })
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
    const Icon = active.game.icon
    return (
      <div className="card fade-in">
        <div className="card-title" style={{ justifyContent: 'center' }}><Icon size={18} /> {active.game.name}</div>
        <Comp key={`${active.game.key}-${active.round}`} info={active.game} onDone={(s, t) => finishGame(active.game, s, t)} />
      </div>
    )
  }

  if (active?.stage === 'result') {
    const g = active.game
    return (
      <div className="card center pop stack">
        <Frown size={48} color="#ef4444" style={{ margin: '0 auto' }} />
        <h2>ยังไม่ผ่าน</h2>
        <p className="muted">ได้ {active.score}/{active.total} (ต้องได้ {g.pass})</p>
        <button className="btn primary block" disabled={busy} onClick={() => start(g)}><RotateCcw size={16} /> เล่นอีกรอบ</button>
        <button className="btn ghost block" onClick={() => setActive(null)}>กลับไปเลือกเกม</button>
        {err && <p className="error">{err}</p>}
      </div>
    )
  }

  if (active?.stage === 'task') {
    return (
      <TaskMission
        game={active.game}
        pid={pid}
        drawerItem={me.drawerItem}
        onBack={() => setActive(null)}
        onPassed={(m) => { onMe(m); setActive({ stage: 'pick', game: active.game }) }}
      />
    )
  }

  if (active?.stage === 'pick') {
    return <PickParam param={active.game.param} onSubmit={(v) => pick(active.game, v)} />
  }

  const found = GAMES.filter((g) => me.games[g.key].found).length
  const done = GAMES.filter((g) => me.games[g.key].picked).length

  return (
    <div className="stack fade-in">
      <CodeEntry
        pid={pid}
        onUnlocked={(m, game, already) => {
          onMe(m)
          const g = GAMES.find((x) => x.key === game)
          setNotice(g ? (already ? `ใส่รหัส ${g.name} ไปแล้ว` : `ปลดล็อก ${g.name} แล้ว เลือกเล่นได้เลย`) : null)
        }}
      />
      {notice && <div className="card center pop" style={{ background: 'var(--good-soft)', borderColor: 'var(--good)', color: 'var(--good)', padding: 12 }}><PartyPopper size={16} style={{ verticalAlign: -3 }} /> {notice}</div>}
      <div className="card">
        <div className="row between" style={{ marginBottom: 10 }}>
          <span className="card-title" style={{ margin: 0 }}><Gamepad2 size={18} /> มินิเกม</span>
          <span className="pill">เจอฐาน {found}/5 · ตั้งค่าแล้ว {done}/5</span>
        </div>
        <p className="muted" style={{ marginBottom: 12 }}>มินิเกมเล่นซ้ำได้ไม่จำกัดจนกว่าจะผ่าน ภารกิจให้พี่สตาฟดูแล้วรับรหัส ผ่านแล้วได้ตั้งค่า 1 ครั้ง ไม่ได้ตั้ง = ใช้ค่าเริ่มต้นแย่ๆ</p>
        <div className="game-grid">
          {GAMES.map((g, idx) => {
            const p = me.games[g.key]
            const Icon = g.icon
            const value = me.config[g.param as keyof typeof me.config]
            return (
              <button
                key={g.key}
                className={`game-card ${p.picked ? 'done' : ''} ${!p.found ? 'locked' : ''}`}
                disabled={!p.found || p.picked || busy}
                onClick={() => (g.kind === 'task' ? setActive({ stage: 'task', game: g }) : start(g))}
                style={idx === GAMES.length - 1 ? { gridColumn: '1 / -1' } : undefined}
              >
                {p.found ? <Icon size={30} color="#ff2e93" /> : <Lock size={30} color="#94a3b8" />}
                <span className="gname">{p.found ? g.name : 'ยังไม่เจอฐาน'}</span>
                <span className="gparam">ปลดล็อก: {g.paramName}</span>
                {p.picked && (
                  <span className="pill good" style={{ marginTop: 4 }}>
                    <CheckCircle2 size={14} /> {value !== undefined ? formatParam(g.param, { ...DEFAULT_CONFIG, ...me.config }) : 'หมดเวลา (ค่าเริ่มต้น)'}
                  </span>
                )}
                {p.found && !p.picked && g.kind === 'task' && <span className="muted" style={{ fontSize: '0.75rem' }}>ภารกิจ: ให้พี่สตาฟดู</span>}
                {p.found && !p.picked && g.kind === 'minigame' && p.attempts > 0 && <span className="muted" style={{ fontSize: '0.75rem' }}>เล่นไป {p.attempts} รอบ</span>}
              </button>
            )
          })}
        </div>
        {err && <p className="error" style={{ marginTop: 10 }}>{err}</p>}
      </div>
      <ConfigCard me={me} />
      <ScenarioCard compact />
      {done === 5 && <div className="card center pop"><CheckCircle2 size={16} style={{ verticalAlign: -3 }} /> ตั้งค่าครบแล้ว รอหมดเวลาแล้วโมเดลจะเริ่มเทรน</div>}
    </div>
  )
}

/* ───────────── ภารกิจในโลกจริง: พี่สตาฟเป็นคนให้รหัส ───────────── */

function TaskMission({ game, pid, drawerItem, onBack, onPassed }: { game: GameInfo; pid: string; drawerItem: string | null; onBack: () => void; onPassed: (me: Me) => void }) {
  const [code, setCode] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const Icon = game.icon
  const submit = async () => {
    if (code.length !== 4 || busy) return
    setBusy(true); setErr(null)
    try {
      const r = await apiPost<{ me: Me }>('task', { pid, game: game.key, code })
      onPassed(r.me)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'ใส่รหัสไม่สำเร็จ')
      setCode('')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="card fade-in stack">
      <div className="center">
        <div className="logo-badge"><Icon size={34} /></div>
        <h2 style={{ color: 'var(--primary)' }}>{game.name}</h2>
        <p className="muted" style={{ marginTop: 4 }}>ปลดล็อก: {game.paramName}</p>
      </div>
      {game.key === 'drawer' && (
        <div className="card center" style={{ background: '#ffe4f0', borderColor: 'var(--accent)', boxShadow: 'none' }}>
          <p className="muted">ของที่น้องต้องหาในลิ้นชัก</p>
          <div style={{ fontSize: '1.6rem', fontWeight: 600, color: 'var(--primary)', marginTop: 4 }}>{drawerItem ?? '-'}</div>
        </div>
      )}
      <p style={{ lineHeight: 1.7 }}>{game.desc}</p>
      <div>
        <label className="muted">รหัสจากพี่สตาฟ</label>
        <div className="row" style={{ marginTop: 6 }}>
          <input
            className="input code-input"
            inputMode="numeric"
            pattern="[0-9]*"
            placeholder="0000"
            value={code}
            onChange={(e) => { setCode(e.target.value.replace(/\D/g, '').slice(0, 4)); setErr(null) }}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
          />
          <button className="btn primary" style={{ whiteSpace: 'nowrap' }} disabled={code.length !== 4 || busy} onClick={submit}>ยืนยัน</button>
        </div>
        {err && <p className="error" style={{ marginTop: 8 }}>{err}</p>}
      </div>
      <p className="muted" style={{ fontSize: '0.85rem' }}>พอใส่รหัสถูก จะมีเวลา 10 วินาทีให้ตั้งค่าทันที เตรียมคิดไว้ก่อนนะ</p>
      <button className="btn ghost block" onClick={onBack}>กลับไปเลือกเกม</button>
    </div>
  )
}

function ConfigCard({ me }: { me: Me }) {
  const c = { ...DEFAULT_CONFIG, ...me.config }
  return (
    <div className="card">
      <div className="card-title"><Settings2 size={18} /> ค่าของโมเดลตอนนี้</div>
      {(Object.keys(PARAM_INFO) as ParamKey[]).map((k) => {
        const set = me.config[k] !== undefined
        return (
          <div key={k} className="row between" style={{ padding: '6px 0', borderBottom: '1px solid #f1f5f9' }}>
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
          <span className="card-title" style={{ margin: 0 }}><Flame size={18} /> กำลังเทรน...</span>
          <span className="pill">Epoch {Math.min(upto, r.curve.length)}/{r.curve.length}</span>
        </div>
        <TrainChart curve={r.curve} upto={upto} />
        <ChartLegend />
        <div className="row between" style={{ marginTop: 10 }}>
          <span>Train loss: <b>{cur?.trainLoss == null ? 'NaN' : cur.trainLoss.toFixed(3)}</b></span>
          <span>Val acc: <b>{pct(cur?.valAcc)}</b></span>
        </div>
      </div>
      {finished && (
        <div className="card center pop">
          {r.diverged ? (
            <>
              <Zap size={40} color="#ef4444" />
              <h3>Loss ระเบิดเป็น NaN!</h3>
              <p className="muted">Learning rate สูงเกินไปสำหรับ optimizer นี้</p>
            </>
          ) : (
            <>
              <p className="muted">Validation Accuracy</p>
              <div className="big-timer">{pct(r.val)}</div>
            </>
          )}
          <p className="muted" style={{ marginTop: 8 }}><Monitor size={14} style={{ verticalAlign: -2 }} /> ดูอันดับบนจอใหญ่ได้เลย</p>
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
            <p className="muted" style={{ marginTop: 12 }}><Target size={14} style={{ verticalAlign: -2 }} /> Test Accuracy (ของจริง)</p>
            <div className="big-timer" style={{ color: r.test < r.val - 0.05 ? 'var(--bad)' : 'var(--good)' }}>{pct(r.test)}</div>
            <div className="stack" style={{ gap: 4, marginTop: 10, fontSize: '0.9rem', alignItems: 'center' }}>
              {(r.shiftPenalty ?? 0) > 0.05 && <span className="pill bad"><Moon size={14} /> ไม่เปิด Augmentation เจอรูปกลางคืนแล้วร่วง</span>}
              {(r.overfit ?? 0) > 0.01 && <span className="pill bad"><BookOpen size={14} /> Overfit: จำข้อมูลเทรนมากเกินไป</span>}
              {(r.budgetPenalty ?? 0) > 0 && <span className="pill bad"><Coins size={14} /> เกินงบ GPU โดนหัก {pct(r.budgetPenalty)}</span>}
              {r.diverged && <span className="pill bad"><Zap size={14} /> Learning rate สูงไป โมเดลพัง</span>}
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

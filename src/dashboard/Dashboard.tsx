import { useEffect, useMemo, useState } from 'react'
import QRCode from 'qrcode'
import { HowToVideo } from './HowToVideo'
import { PairBoard, PairControls } from '../pair/PairBoard'
import { PAIR_SUBTITLE, PAIR_TITLE } from '../pair/pairConfig'
import { PAIR_SCENES } from '../pair/PairHowTo'

type DashGame = 'train' | 'pair'
const DASH_KEY = 'tym:dashGame'
import { GAME1_ENABLED } from '../games'
import {
  Clapperboard, Settings2, Play, Pause, Plus, Square, Trophy, Eye, RotateCcw, X, BookOpen, Gamepad2, Users, ClipboardList,
  LockOpen, Flame, Zap, Target, Moon, Coins, ArrowUp, ArrowDown, Image as ImageIcon, Lightbulb, Printer, Lock,
  Plane, Car, Bird, Cat, Dog, Ship, Truck, AlertTriangle, KeyRound, type LucideIcon,
} from 'lucide-react'
import {
  BEST_CONFIG, EXPLANATIONS, GAMES, GAME_SUBTITLE, GAME_TITLE, PARAM_INFO, SCENARIO,
  formatParam, type ParamKey,
} from '../config'
import { apiGet, apiPost, fmtTime, pct, shuffle, timerLeft, useNow, usePoll, type BoardResp, type BoardRow, type Phase } from '../lib/api'

const PHASE_LABEL: Record<Phase, string> = {
  lobby: 'รอผู้เล่น',
  play: 'ช่วงล่าฐาน',
  training: 'กำลังเทรน',
  leaderboard: 'Leaderboard',
  reveal: 'เฉลย',
}

const byVal = (a: BoardRow, b: BoardRow) => (b.val ?? 0) - (a.val ?? 0) || a.attemptsUsed - b.attemptsUsed || a.lastActionAt - b.lastActionAt
const byTest = (a: BoardRow, b: BoardRow) => (b.test ?? 0) - (a.test ?? 0) || a.attemptsUsed - b.attemptsUsed || a.lastActionAt - b.lastActionAt

const titleStyle = { fontSize: '1.3rem' }

export default function Dashboard() {
  const poll = usePoll(() => apiGet<BoardResp>('board'), 1500)
  const b = poll.data
  const now = useNow(b?.serverNow)
  const left = timerLeft(b?.timer, now)
  const [howTo, setHowTo] = useState(false)
  const [dg, setDgState] = useState<DashGame>(() => (!GAME1_ENABLED || localStorage.getItem(DASH_KEY) === 'pair' ? 'pair' : 'train'))
  const setDg = (g: DashGame) => { localStorage.setItem(DASH_KEY, g); setDgState(g) }
  const isPair = dg === 'pair'

  return (
    <div className="app wide">
      <header className="row between wrap" style={{ marginBottom: 22, gap: 16 }}>
        <div>
          {GAME1_ENABLED && <div className="row" style={{ gap: 6, marginBottom: 10 }}>
            <button className={`btn sm ${!isPair ? 'selected' : 'ghost'}`} onClick={() => setDg('train')}>เกม 1: TRAIN YOUR MODEL</button>
            <button className={`btn sm ${isPair ? 'selected' : 'ghost'}`} onClick={() => setDg('pair')}>เกม 2: หาคู่</button>
          </div>}
          <h1 className="dash-title">{isPair ? PAIR_TITLE : GAME_TITLE}</h1>
          <p className="subtitle" style={{ fontSize: '1.1rem' }}>{isPair ? PAIR_SUBTITLE : GAME_SUBTITLE}</p>
        </div>
        {b && (
          <div className="row" style={{ gap: 14 }}>
            <button className="btn primary" onClick={() => setHowTo(true)}><Clapperboard size={20} /> วิธีการเล่น</button>
            {!isPair && <span className="pill" style={{ fontSize: '1rem', padding: '6px 16px' }}>{PHASE_LABEL[b.phase]}</span>}
            {!isPair && (b.phase === 'play' || b.phase === 'lobby') && (
              <div className="card" style={{ padding: '8px 22px' }}>
                <div className="big-timer" style={{ fontSize: '2.6rem', color: left < 60_000 && b.phase === 'play' ? 'var(--bad)' : 'var(--primary)' }}>{fmtTime(left)}</div>
              </div>
            )}
          </div>
        )}
      </header>
      {b && b.db === false && !/^(localhost|127.0.0.1)$/.test(window.location.hostname) && (
        <div className="db-warn">
          <AlertTriangle size={22} />
          <div>
            <b>ยังไม่ได้ต่อฐานข้อมูล (Supabase)</b>
            <div>ตอนนี้ข้อมูลน้องเก็บแค่ในหน่วยความจำของเซิร์ฟเวอร์ น้องจะโดนเด้งออกและข้อมูลหายได้ ต้องใส่ POSTGRES_URL ใน Vercel แล้ว Redeploy ก่อนเริ่มเกม</div>
          </div>
        </div>
      )}

      {isPair ? <PairBoard /> : !b ? (
        <p className="muted center">{poll.error ?? 'กำลังโหลด...'}</p>
      ) : (
        <div className="fade-in" key={b.phase}>
          {b.phase === 'lobby' && <LobbyView board={b} />}
          {b.phase === 'play' && <PlayView board={b} />}
          {b.phase === 'training' && <TrainingView board={b} />}
          {b.phase === 'leaderboard' && <Leaderboard rows={[...b.players].sort(byVal)} />}
          {b.phase === 'reveal' && <RevealView rows={b.players} />}
        </div>
      )}
      {poll.error && b && <p className="error" style={{ marginTop: 12 }}><AlertTriangle size={14} style={{ verticalAlign: -2 }} /> {poll.error}</p>}
      <Controls board={b} onChange={poll.refresh} game={dg} />
      {howTo && <HowToVideo key={dg} scenes={isPair ? PAIR_SCENES : undefined} onClose={() => setHowTo(false)} />}
    </div>
  )
}

/* ───────────── รอผู้เล่น: QR เข้าเกม + วิธีเล่น ───────────── */

function LobbyView({ board }: { board: BoardResp }) {
  const url = `${window.location.origin}/`
  const [qr, setQr] = useState('')
  useEffect(() => {
    QRCode.toDataURL(url, { width: 560, margin: 1, color: { dark: '#1e293b', light: '#ffffff' } }).then(setQr)
  }, [url])
  const steps = [
    { t: 'สแกน QR บนจอนี้ แล้วล็อกอิน', d: 'ใส่รหัสเกม แล้วใส่รหัสนักศึกษาของตัวเอง เล่นคนเดียวด้วยมือถือตัวเอง' },
    { t: 'อ่านโจทย์ให้ดี', d: 'ข้อมูลในโจทย์คือคำใบ้ว่าควรตั้งค่าโมเดลยังไง' },
    { t: 'เดินหา QR ทั้ง 5 ฐาน', d: 'สแกนแล้วได้รหัส 4 หลัก เอามาใส่ในเกมเพื่อปลดล็อกมินิเกมของฐานนั้น' },
    { t: 'เล่นมินิเกมให้ผ่าน แล้วตั้งค่าภายใน 10 วินาที', d: 'ไม่ผ่านเล่นใหม่ได้ไม่จำกัด แต่ถ้าหมดเวลาก่อน = ใช้ค่าเริ่มต้นแย่ๆ' },
    { t: 'หมดเวลาแล้วโมเดลจะเทรน แล้วมาลุ้นอันดับ', d: 'อันดับแรกดูจาก Validation แต่ตอนจบจะเฉลย Test ของจริง!' },
  ]
  return (
    <div className="dash-grid">
      <div className="stack">
        <div className="card">
          <div className="card-title" style={titleStyle}><BookOpen size={22} /> วิธีเล่น</div>
          {steps.map((s, i) => (
            <div className="step" key={i}>
              <div className="step-num">{i + 1}</div>
              <div>
                <div style={{ fontSize: '1.15rem', fontWeight: 500 }}>{s.t}</div>
                <div className="muted">{s.d}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="card">
          <div className="card-title" style={titleStyle}><Gamepad2 size={22} /> 5 ฐาน และค่าที่แต่ละฐานปลดล็อก</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 10 }}>
            {GAMES.map((g) => (
              <div key={g.key} className="center" style={{ padding: 10, borderRadius: 14, background: 'var(--bg)' }}>
                <g.icon size={30} color="#ff2e93" />
                <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>{g.name}</div>
                <div className="muted" style={{ fontSize: '0.8rem' }}>ปลดล็อก {g.paramName}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="stack">
        <div className="card center">
          {qr && <img src={qr} alt="QR เข้าเกม" style={{ width: '100%', maxWidth: 360, borderRadius: 12 }} />}
          <p style={{ fontSize: '1.2rem', fontWeight: 500, marginTop: 8 }}>{url.replace(/^https?:\/\//, '').replace(/\/$/, '')}</p>
          <div className="muted" style={{ marginTop: 10 }}><KeyRound size={16} style={{ verticalAlign: -3 }} /> รหัสเกม</div>
          <div style={{ fontSize: '2.4rem', fontWeight: 800, letterSpacing: 4, color: 'var(--primary)' }}>6710110589</div>
        </div>
        <div className="card">
          <div className="card-title"><Users size={18} /> เข้าเกมแล้ว {board.playerCount} คน</div>
          <div className="row wrap" style={{ gap: 8 }}>
            {board.players.map((p) => <span key={p.id} className="chip pop">{p.name}</span>)}
            {board.playerCount === 0 && <span className="muted">ยังไม่มีใครเข้า</span>}
          </div>
        </div>
      </div>
    </div>
  )
}

function ScenarioBig() {
  return (
    <div className="card">
      <div className="card-title" style={titleStyle}><ClipboardList size={22} /> โจทย์: {SCENARIO.title}</div>
      <p style={{ marginBottom: 8 }}>{SCENARIO.story}</p>
      {SCENARIO.facts.map((f) => (
        <div className="scenario-fact" key={f.text} style={{ fontSize: '1.05rem' }}><span className="ic"><f.icon size={20} color="#9d4edd" /></span><span>{f.text}</span></div>
      ))}
    </div>
  )
}

/* ───────────── ช่วงเล่น: สถานะสดของแต่ละคน ───────────── */

function PlayView({ board }: { board: BoardResp }) {
  const rows = [...board.players].sort((a, b) => b.unlocked - a.unlocked || b.found - a.found || a.joinedAt - b.joinedAt)
  return (
    <div className="dash-grid">
      <div className="card">
        <div className="card-title" style={titleStyle}><LockOpen size={22} /> ใครเจอฐาน / ผ่านเกมแล้วบ้าง</div>
        <div className="row muted" style={{ gap: 16, fontSize: '0.85rem', marginBottom: 6 }}>
          <span className="row" style={{ gap: 4 }}><span className="legend-box" /> ยังไม่เจอฐาน</span>
          <span className="row" style={{ gap: 4 }}><span className="legend-box found" /> เจอฐานแล้ว</span>
          <span className="row" style={{ gap: 4 }}><span className="legend-box passed" /> ผ่านเกมแล้ว</span>
        </div>
        <div className="stack" style={{ gap: 8 }}>
          {rows.map((p) => (
            <div key={p.id} className="row between" style={{ padding: '8px 4px', borderBottom: '1px solid #f1f5f9' }}>
              <span style={{ fontSize: '1.15rem', fontWeight: 500 }}>{p.name}</span>
              <div className="row" style={{ gap: 6 }}>
                {GAMES.map((g) => {
                  const s = p.games[g.key]
                  const Icon = s.found ? g.icon : Lock
                  return (
                    <span key={g.key} title={g.name} className={`legend-box big ${s.passed ? 'passed' : s.found ? 'found' : ''}`}>
                      <Icon size={18} />
                    </span>
                  )
                })}
                <span className="pill" style={{ marginLeft: 6, minWidth: 48, justifyContent: 'center' }}>{p.unlocked}/5</span>
              </div>
            </div>
          ))}
          {rows.length === 0 && <span className="muted">ยังไม่มีผู้เล่น</span>}
        </div>
      </div>
      <ScenarioBig />
    </div>
  )
}

/* ───────────── ช่วงเทรน ───────────── */

function TrainingView({ board }: { board: BoardResp }) {
  return (
    <div className="card center" style={{ padding: 48 }}>
      <Flame size={64} color="#9d4edd" className="pop" />
      <h2 style={{ fontSize: '2rem', marginTop: 10 }}>โมเดลของทุกคนกำลังเทรน...</h2>
      <p className="muted" style={{ fontSize: '1.1rem', marginTop: 8 }}>ดูกราฟของตัวเองบนมือถือได้เลย</p>
      <div className="row wrap" style={{ gap: 10, justifyContent: 'center', marginTop: 24 }}>
        {board.players.map((p) => (
          <span key={p.id} className="chip row" style={{ gap: 6 }}>{p.name} {p.diverged ? <Zap size={14} color="#ef4444" /> : <Settings2 size={14} className="spin" />}</span>
        ))}
      </div>
    </div>
  )
}

/* ───────────── Leaderboard (Validation) ───────────── */

const ROW_H = 86

function Leaderboard({ rows }: { rows: BoardRow[] }) {
  return (
    <div style={{ maxWidth: 860, margin: '0 auto' }}>
      <div className="center" style={{ marginBottom: 18 }}>
        <h2 style={{ fontSize: '2rem', color: 'var(--primary)' }}><Trophy size={28} style={{ verticalAlign: -4 }} /> Leaderboard: Validation Accuracy</h2>
        <p className="muted" style={{ fontSize: '1.05rem' }}>แต่นี่ยังไม่ใช่ของจริง... ของจริงคือ Test set ที่ยังไม่มีใครเห็น</p>
      </div>
      <div className="stack" style={{ gap: 10 }}>
        {rows.map((p, i) => (
          <div key={p.id} className={`lb-row ${i === 0 ? 'first' : ''} pop`} style={{ animationDelay: `${i * 80}ms` }}>
            <div className="lb-rank">{i + 1}</div>
            <div>
              <div className="lb-name">{p.name} {p.diverged && <Zap size={16} color="#ef4444" />}</div>
              {p.config && <ConfigLine c={p.config} />}
            </div>
            <div className="lb-score">{pct(p.val)}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

function ConfigLine({ c }: { c: NonNullable<BoardRow['config']> }) {
  return (
    <div className="muted" style={{ fontSize: '0.8rem' }}>
      {(Object.keys(PARAM_INFO) as ParamKey[]).map((k) => `${PARAM_INFO[k].name.replace('Data ', '')}: ${formatParam(k, c)}`).join(' · ')}
    </div>
  )
}

/* ───────────── เฉลย Test ───────────── */

function RevealView({ rows }: { rows: BoardRow[] }) {
  const valOrder = useMemo(() => [...rows].sort(byVal), [rows])
  const testOrder = useMemo(() => [...rows].sort(byTest), [rows])
  // เปิดผลทีละคนจากอันดับสุดท้ายขึ้นไป แล้วค่อยสลับอันดับ
  const [flipped, setFlipped] = useState(0)
  const [reordered, setReordered] = useState(false)
  const [showMore, setShowMore] = useState(false)
  useEffect(() => {
    if (flipped < valOrder.length) {
      const t = setTimeout(() => setFlipped((f) => f + 1), flipped === 0 ? 1200 : 900)
      return () => clearTimeout(t)
    }
    const t1 = setTimeout(() => setReordered(true), 1000)
    const t2 = setTimeout(() => setShowMore(true), 2600)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [flipped, valOrder.length])

  const flippedIds = new Set(valOrder.slice(valOrder.length - flipped).map((p) => p.id))
  const order = reordered ? testOrder : valOrder
  const winner = testOrder[0]

  return (
    <div className="stack" style={{ gap: 28 }}>
      <div style={{ maxWidth: 860, margin: '0 auto', width: '100%' }}>
        <div className="center" style={{ marginBottom: 18 }}>
          <h2 style={{ fontSize: '2rem', color: 'var(--primary)' }}><Target size={28} style={{ verticalAlign: -4 }} /> เฉลย: Test Accuracy (ของจริง)</h2>
          <p className="muted" style={{ fontSize: '1.05rem' }}>รูปกลางคืน · วันฝนตก · และใครเกินงบ GPU บ้าง?</p>
        </div>
        <div style={{ position: 'relative', height: order.length * ROW_H }}>
          {valOrder.map((p) => {
            const idx = order.findIndex((o) => o.id === p.id)
            const show = flippedIds.has(p.id)
            const valRank = valOrder.findIndex((o) => o.id === p.id)
            const delta = valRank - testOrder.findIndex((o) => o.id === p.id)
            return (
              <div key={p.id} className={`lb-row ${reordered && idx === 0 ? 'first' : ''}`}
                style={{ position: 'absolute', left: 0, right: 0, top: idx * ROW_H, height: ROW_H - 10, transition: 'top 1s cubic-bezier(.2,.8,.2,1), background .4s' }}>
                <div className="lb-rank">{idx + 1}</div>
                <div>
                  <div className="lb-name">
                    {p.name}{' '}
                    {reordered && delta > 0 && <span className="pill good"><ArrowUp size={14} /> {delta}</span>}
                    {reordered && delta < 0 && <span className="pill bad"><ArrowDown size={14} /> {-delta}</span>}
                  </div>
                  {show && (
                    <div className="row wrap" style={{ gap: 6, fontSize: '0.8rem', marginTop: 2 }}>
                      {p.shiftPenalty > 0.05 && <span className="pill bad"><Moon size={12} /> ไม่เปิด Aug</span>}
                      {p.overfit > 0.01 && <span className="pill bad"><BookOpen size={12} /> Overfit</span>}
                      {p.budgetPenalty > 0 && <span className="pill bad"><Coins size={12} /> เกินงบ −{(p.budgetPenalty * 100).toFixed(0)}%</span>}
                      {p.diverged && <span className="pill bad"><Zap size={12} /> NaN</span>}
                    </div>
                  )}
                </div>
                <div className="lb-score">
                  {show ? (
                    <span className="pop" style={{ display: 'inline-block', color: (p.test ?? 0) < (p.val ?? 0) - 0.05 ? 'var(--bad)' : 'var(--good)' }}>{pct(p.test)}</span>
                  ) : (
                    <span className="muted" style={{ fontSize: '1rem' }}>val {pct(p.val)}</span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {showMore && winner && (
        <>
          <div className="card center pop" style={{ background: '#ffe4f0', borderColor: 'var(--accent)' }}>
            <Trophy size={40} color="#9d4edd" />
            <h2 style={{ fontSize: '2.2rem', marginTop: 6 }}>{winner.name} ชนะ! {pct(winner.test)}</h2>
            {winner.config && <ConfigLine c={winner.config} />}
          </div>
          <TestImages acc={winner.test ?? 0} name={winner.name} />
          <Explanations />
        </>
      )}
    </div>
  )
}

// คลาสของ CIFAR-10 (บางคลาสไม่มีไอคอน ใช้ตัวอักษรแทน)
const CIFAR: { th: string; icon: LucideIcon | null }[] = [
  { th: 'เครื่องบิน', icon: Plane }, { th: 'รถยนต์', icon: Car }, { th: 'นก', icon: Bird }, { th: 'แมว', icon: Cat },
  { th: 'กวาง', icon: null }, { th: 'หมา', icon: Dog }, { th: 'กบ', icon: null }, { th: 'ม้า', icon: null },
  { th: 'เรือ', icon: Ship }, { th: 'รถบรรทุก', icon: Truck },
]

// "รูปทดสอบ" 20 รูป: ขอบเขียว = โมเดลทายถูก, ขอบแดง = ทายผิด
function TestImages({ acc, name }: { acc: number; name: string }) {
  const cells = useMemo(() => {
    const n = 20
    const correct = Math.round(acc * n)
    const items = Array.from({ length: n }, (_, i) => CIFAR[(i * 7 + Math.floor(i / 10) * 3 + 3) % CIFAR.length])
    const wrongIdx = new Set(shuffle(Array.from({ length: n }, (_, i) => i), 42).slice(0, n - correct))
    return items.map((c, i) => {
      const wrong = wrongIdx.has(i)
      const guess = wrong ? CIFAR[(CIFAR.indexOf(c) + 3 + (i % 4)) % CIFAR.length] : c
      return { c, wrong, guess }
    })
  }, [acc])
  return (
    <div className="card">
      <div className="card-title" style={titleStyle}><ImageIcon size={22} /> โมเดลของ {name} ทาย Test set (สุ่ม 20 รูป)</div>
      <div className="img-grid">
        {cells.map((x, i) => {
          const Icon = x.c.icon
          return (
            <div key={i} className={`img-cell pop ${x.wrong ? 'wrong' : ''}`} style={{ animationDelay: `${i * 60}ms` }} title={x.c.th}>
              {Icon ? <Icon size={34} color="#ff2e93" /> : <span style={{ fontSize: '1rem', fontWeight: 500, color: '#ff2e93' }}>{x.c.th}</span>}
              {x.wrong && <small>ทายว่า{x.guess.th}</small>}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Explanations() {
  return (
    <div className="card">
      <div className="card-title" style={titleStyle}><Lightbulb size={22} /> ค่าที่ดีที่สุดสำหรับโจทย์นี้</div>
      <div className="stack" style={{ gap: 0 }}>
        {EXPLANATIONS.map((e) => (
          <div key={e.param} style={{ display: 'grid', gridTemplateColumns: '200px 180px 1fr', gap: 16, padding: '12px 0', borderBottom: '1px solid #f1f5f9', alignItems: 'center' }}>
            <span style={{ fontWeight: 500 }}>{PARAM_INFO[e.param].name}</span>
            <span className="pill" style={{ justifySelf: 'start', fontSize: '1rem' }}>{e.best}</span>
            <span>{e.why}</span>
          </div>
        ))}
      </div>
      <p className="muted" style={{ marginTop: 12 }}>
        ค่าที่ดีที่สุด: {(Object.keys(PARAM_INFO) as ParamKey[]).map((k) => `${PARAM_INFO[k].name} ${formatParam(k, BEST_CONFIG)}`).join(' · ')}
      </p>
    </div>
  )
}

/* ───────────── รายชื่อรหัสนักศึกษา ใครเข้าแล้วบ้าง ───────────── */

interface Account { user: string; used: boolean; name: string | null; game: 'train' | 'pair' | null }

function AccountsPanel({ pin }: { pin: string }) {
  const [list, setList] = useState<Account[] | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const load = async () => {
    setErr(null)
    try {
      const r = await apiPost<{ accounts: Account[] }>('admin', { pin, cmd: 'accounts' }, 1)
      setList(r.accounts)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'โหลดไม่ได้')
    }
  }
  if (!list) {
    return (
      <>
        <button className="btn sm" onClick={load}><KeyRound size={14} /> รายชื่อรหัสนักศึกษา</button>
        {err && <p className="error">{err}</p>}
      </>
    )
  }
  const free = list.filter((a) => !a.used).length
  return (
    <div className="stack" style={{ gap: 6 }}>
      <div className="row between">
        <b style={{ fontSize: '0.95rem' }}>เข้าแล้ว {list.length - free}/{list.length} คน</b>
        <div className="row" style={{ gap: 4 }}>
          <button className="btn ghost sm" onClick={load} title="โหลดใหม่"><RotateCcw size={14} /></button>
          <button className="btn ghost sm" onClick={() => setList(null)}>ซ่อน</button>
        </div>
      </div>
      <div className="acc-list">
        {list.map((a) => (
          <div key={a.user} className={a.used ? 'acc-row used' : 'acc-row'}>
            <span className="acc-user">{a.user}</span>
            <span className="acc-pass">{a.game === 'train' ? 'เกม 1' : a.game === 'pair' ? 'เกม 2' : ''}</span>
            <span className="acc-state">{a.used ? (a.name || 'ยังไม่ตั้งชื่อ') : 'ยังไม่เข้า'}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ───────────── ปุ่มคุมเกม ───────────── */

function Controls({ board, onChange, game }: { board: BoardResp | null; onChange: () => void; game: DashGame }) {
  const [open, setOpen] = useState(false)
  const [pin, setPin] = useState(() => localStorage.getItem('tym:pin') ?? '')
  const [authed, setAuthed] = useState(false)
  const [minutes, setMinutes] = useState('10')
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const send = async (cmd: string, extra: Record<string, unknown> = {}) => {
    setBusy(true); setMsg(null)
    try {
      await apiPost('admin', { pin, cmd, ...extra }, 1)
      if (cmd === 'check') { setAuthed(true); localStorage.setItem('tym:pin', pin) }
      onChange()
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'ผิดพลาด')
      if (cmd === 'check') setAuthed(false)
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => { if (pin) send('check') }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (!open) {
    return (
      <div className="controls">
        <button className="btn" onClick={() => setOpen(true)} title="คุมเกม"><Settings2 size={18} /></button>
      </div>
    )
  }

  const phase = board?.phase
  const running = board?.timer.running
  return (
    <div className="controls">
      <div className="card controls-panel stack" style={{ gap: 10 }}>
        <div className="row between">
          <b className="row" style={{ gap: 6 }}><Settings2 size={16} /> คุมเกม</b>
          <button className="btn ghost sm" onClick={() => setOpen(false)}><X size={16} /></button>
        </div>
        {!authed ? (
          <>
            <input className="input" type="password" placeholder="รหัสแอดมิน" value={pin} onChange={(e) => setPin(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send('check')} />
            <button className="btn primary" disabled={busy} onClick={() => send('check')}>เข้าสู่ระบบ</button>
          </>
        ) : (
          <>
            {game === 'pair' ? <PairControls pin={pin} /> : (<>
            <div className="muted">ช่วงตอนนี้: <b>{phase && PHASE_LABEL[phase]}</b></div>
            {(phase === 'lobby' || phase === 'play') && (
              <>
                <div className="row">
                  <input className="input" style={{ padding: '8px 12px', fontSize: '1rem' }} type="number" min={1} max={120} value={minutes} onChange={(e) => setMinutes(e.target.value)} />
                  <span className="muted" style={{ whiteSpace: 'nowrap' }}>นาที</span>
                  <button className="btn sm" disabled={busy} onClick={() => send('setMinutes', { minutes: Number(minutes) })}>ตั้ง</button>
                </div>
                <div className="row" style={{ gap: 6 }}>
                  {!running ? (
                    <button className="btn primary sm" style={{ flex: 1 }} disabled={busy} onClick={() => send('start')}><Play size={16} /> {phase === 'lobby' ? 'เริ่มเกม' : 'เดินเวลาต่อ'}</button>
                  ) : (
                    <button className="btn sm" style={{ flex: 1 }} disabled={busy} onClick={() => send('pause')}><Pause size={16} /> หยุดชั่วคราว</button>
                  )}
                  <button className="btn sm" disabled={busy} onClick={() => send('addMinute')}><Plus size={16} /> 1 นาที</button>
                </div>
              </>
            )}
            {phase === 'play' && (
              <button className="btn bad sm" disabled={busy} onClick={() => confirm('จบช่วงล่าฐานเลยไหม? ทุกคนจะถูกล็อกค่า') && send('endPlay')}><Square size={16} /> จบช่วงเล่น ไปเทรน</button>
            )}
            {phase === 'training' && (
              <button className="btn primary sm" disabled={busy} onClick={() => send('leaderboard')}><Trophy size={16} /> เปิด Leaderboard เลย</button>
            )}
            {phase === 'leaderboard' && (
              <button className="btn accent sm" disabled={busy} onClick={() => send('reveal')}><Eye size={16} /> เฉลย Test Accuracy</button>
            )}
            </>)}
            <AccountsPanel pin={pin} />
            {game === 'train' && <a className="btn ghost sm" href="/print" target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}><Printer size={14} /> พิมพ์ QR ฐาน</a>}
            {game === 'train' && <button className="btn ghost sm" disabled={busy} onClick={() => confirm('ล้างข้อมูลเกม TRAIN YOUR MODEL ทั้งหมด กลับไปเริ่มใหม่?') && send('reset')}><RotateCcw size={14} /> รีเซ็ตเกม 1</button>}
          </>
        )}
        {msg && <p className="error">{msg}</p>}
      </div>
    </div>
  )
}


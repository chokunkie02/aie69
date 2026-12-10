import { useEffect, useState } from 'react'
import { Loader2, Shuffle, User, Check, X, EyeOff, MessageCircle, Search, Hourglass, Image as ImageIcon, ListChecks } from 'lucide-react'
import { apiGet, apiPost, usePoll } from '../lib/api'
import { Join, SetNickname } from '../player/PlayerApp'
import { PAIR_ICONS, PAIR_SUBTITLE, PAIR_TITLE, ROLE_NAME } from './pairConfig'

const PID_KEY = 'tym:ppid'

interface PairMe {
  id: string
  name: string
  paired: boolean
  role: 'enc' | 'dec' | null
  cat: string | null
  features: string[] | null
  pick: string | null
  pickName: string | null
  result: { correct: boolean; partnerName: string | null; cat: string; catName: string } | null
}
interface PairStateResp { revealed: boolean; me: PairMe | null; options: { id: string; name: string }[]; forPid?: string | null }

export default function PairApp() {
  const [pid, setPid] = useState<string | null>(() => localStorage.getItem(PID_KEY))
  const poll = usePoll(async () => ({ ...(await apiGet<PairStateResp>('pstate', pid ? { pid } : {})), forPid: pid }), 1500, [pid])
  const state = poll.data

  // ถ้าพี่รีเซ็ตเกมหาคู่ บัญชีเดิมจะหายไป ให้กลับไปล็อกอินใหม่
  useEffect(() => {
    if (pid && state && state.forPid === pid && !state.me) { localStorage.removeItem(PID_KEY); setPid(null) }
  }, [pid, state])

  if (!state || (pid && state.forPid !== pid)) {
    return (
      <div className="app center" style={{ paddingTop: 120 }}>
        <Loader2 className="spin" /> <p className="muted">{poll.error ?? 'กำลังโหลด...'}</p>
      </div>
    )
  }

  const logout = () => { localStorage.removeItem(PID_KEY); setPid(null) }

  if (!pid || !state.me) {
    return <Join game="pair" phase="lobby" title={PAIR_TITLE} subtitle={PAIR_SUBTITLE} onJoined={(id) => { localStorage.setItem(PID_KEY, id); setPid(id); poll.refresh() }} />
  }
  const me = state.me
  if (!me.name) return <SetNickname pid={pid} action="psetName" onDone={() => poll.refresh()} onLogout={logout} />

  return (
    <div className="app">
      <header className="header" style={{ marginBottom: 14 }}>
        <h1 className="title" style={{ fontSize: '1.4rem' }}>{PAIR_TITLE}</h1>
        <div className="row" style={{ justifyContent: 'center', marginTop: 6 }}>
          <span className="pill"><User size={14} /> {me.name}</span>
        </div>
      </header>
      {!me.paired ? <Waiting /> : (
        <div className="stack fade-in">
          {state.revealed && me.result ? <Result me={me} /> : <Card me={me} />}
          {!state.revealed && <Pick me={me} pid={pid} options={state.options} onDone={poll.refresh} />}
        </div>
      )}
      {poll.error && <p className="error" style={{ marginTop: 12 }}>{poll.error}</p>}
    </div>
  )
}

function Waiting() {
  return (
    <div className="stack fade-in">
      <div className="card center">
        <Shuffle size={36} color="#ff2e93" />
        <h3 style={{ marginTop: 6 }}>รอพี่สุ่มคู่</h3>
        <p className="muted" style={{ marginTop: 6 }}>พอสุ่มแล้ว จอนี้จะบอกว่าน้องได้รูป หรือได้ feature</p>
      </div>
      <div className="card stack" style={{ gap: 10 }}>
        <b className="card-title" style={{ marginBottom: 0 }}><ListChecks size={18} /> กติกา</b>
        <div className="row" style={{ alignItems: 'flex-start' }}><ImageIcon size={18} style={{ flex: '0 0 auto', marginTop: 3 }} /> <span><b>Encoder</b> ได้รูป ต้องอธิบายรูปเป็น feature ห้ามพูดชื่อตรงๆ</span></div>
        <div className="row" style={{ alignItems: 'flex-start' }}><Search size={18} style={{ flex: '0 0 auto', marginTop: 3 }} /> <span><b>Decoder</b> ได้ feature ต้องฟังแล้วหาคนที่ถือรูปที่ตรงกัน</span></div>
        <div className="row" style={{ alignItems: 'flex-start' }}><EyeOff size={18} style={{ flex: '0 0 auto', marginTop: 3 }} /> <span>ห้ามโชว์จอให้คนอื่นดู ต้องคุยกันเท่านั้น</span></div>
        <div className="row" style={{ alignItems: 'flex-start' }}><Check size={18} style={{ flex: '0 0 auto', marginTop: 3 }} /> <span>เจอคู่แล้วเลือกชื่อคู่ เลือกได้ครั้งเดียว</span></div>
      </div>
    </div>
  )
}

function Card({ me }: { me: PairMe }) {
  if (me.role === 'enc') {
    const Icon = (me.cat && PAIR_ICONS[me.cat]) || ImageIcon
    return (
      <div className="card center stack">
        <span className="pill" style={{ alignSelf: 'center' }}>น้องคือ {ROLE_NAME.enc}</span>
        <div className="pair-image"><Icon size={120} strokeWidth={1.6} /></div>
        <p style={{ lineHeight: 1.7 }}><MessageCircle size={16} style={{ verticalAlign: -3 }} /> อธิบายรูปนี้เป็น feature ให้คนอื่นฟัง <b>ห้ามพูดชื่อตรงๆ</b> และห้ามโชว์จอ</p>
      </div>
    )
  }
  return (
    <div className="card stack">
      <span className="pill" style={{ alignSelf: 'center' }}>น้องคือ {ROLE_NAME.dec}</span>
      <p className="muted center">feature ของรูปที่คู่ของน้องถืออยู่</p>
      <div className="stack" style={{ gap: 8 }}>
        {(me.features ?? []).map((f, i) => (
          <div key={f} className="pair-feature"><span>{i + 1}</span> {f}</div>
        ))}
      </div>
      <p className="muted center" style={{ fontSize: '0.88rem' }}>ฟังคนอื่นอธิบายรูป แล้วหาคนที่ตรงกับ feature นี้ ห้ามโชว์จอ</p>
    </div>
  )
}

function Pick({ me, pid, options, onDone }: { me: PairMe; pid: string; options: { id: string; name: string }[]; onDone: () => void }) {
  const [sel, setSel] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  if (me.pick) {
    return (
      <div className="card center">
        <Hourglass size={30} color="#9d4edd" />
        <h3 style={{ marginTop: 6 }}>เลือก {me.pickName} แล้ว</h3>
        <p className="muted" style={{ marginTop: 4 }}>รอเฉลยบนจอใหญ่</p>
      </div>
    )
  }
  const submit = async () => {
    if (!sel || busy) return
    setBusy(true); setErr(null)
    try {
      await apiPost('ppick', { pid, target: sel }, 1)
      onDone()
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'เลือกไม่สำเร็จ')
    } finally {
      setBusy(false)
    }
  }
  const selName = options.find((o) => o.id === sel)?.name
  return (
    <div className="card stack">
      <b className="card-title" style={{ marginBottom: 0 }}><Search size={18} /> คู่ของน้องคือใคร</b>
      <div className="pair-options">
        {options.map((o) => (
          <button key={o.id} className={`btn sm ${sel === o.id ? 'selected' : ''}`} onClick={() => setSel(o.id)}>{o.name}</button>
        ))}
      </div>
      <button className="btn primary block" disabled={!sel || busy} onClick={submit}>{sel ? `ยืนยัน: ${selName}` : 'เลือกชื่อคู่ก่อน'}</button>
      <p className="muted center" style={{ fontSize: '0.85rem' }}>เลือกได้ครั้งเดียว ยืนยันแล้วเปลี่ยนไม่ได้</p>
      {err && <p className="error">{err}</p>}
    </div>
  )
}

function Result({ me }: { me: PairMe }) {
  const r = me.result!
  const Icon = PAIR_ICONS[r.cat] ?? ImageIcon
  return (
    <div className="card center stack pop" style={{ background: r.correct ? 'var(--good-soft)' : 'var(--bad-soft)' }}>
      <div className="logo-badge" style={{ background: r.correct ? 'var(--good)' : 'var(--bad)' }}>{r.correct ? <Check size={34} /> : <X size={34} />}</div>
      <h2>{r.correct ? 'จับคู่ถูก!' : 'ยังไม่ใช่'}</h2>
      <p>คู่ของน้องคือ <b>{r.partnerName}</b>{!r.correct && me.pickName ? ` (น้องเลือก ${me.pickName})` : ''}</p>
      <div className="row" style={{ justifyContent: 'center' }}><Icon size={28} /> <b>{r.catName}</b></div>
    </div>
  )
}

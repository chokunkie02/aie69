import { useEffect, useRef, useState } from 'react'
import { Loader2, Users, Shuffle, User, Check, X, EyeOff, MessageCircle, Search, Hourglass, Image as ImageIcon, ListChecks, Heart, HeartCrack, Trophy, Flag } from 'lucide-react'
import { apiGet, apiPost, usePoll, useNow } from '../lib/api'
import { ElapsedPill, RevealCountdown, type PairTiming } from './PairTimer'
import { Join, SetNickname } from '../player/PlayerApp'
import { PAIR_ICONS, PAIR_SUBTITLE, PAIR_TITLE, ROLE_NAME } from './pairConfig'
import { HowToButton } from '../dashboard/HowToVideo'
import { PAIR_SCENES } from './PairHowTo'

const PID_KEY = 'tym:ppid'

interface PairMe {
  id: string
  name: string
  out: boolean
  paired: boolean
  role: 'enc' | 'dec' | null
  cat: string | null
  features: string[] | null
  pick: string | null
  pickName: string | null
  result: { correct: boolean; partnerName: string | null; partnerRole: 'enc' | 'dec'; partnerPickedMe: boolean; cat: string; catName: string; features: string[] } | null
}
interface PairOption { id: string; name: string; sid: string }
interface PairStateResp extends PairTiming { me: PairMe | null; options: PairOption[]; forPid?: string | null }

export default function PairApp() {
  const [pid, setPid] = useState<string | null>(() => localStorage.getItem(PID_KEY))
  const poll = usePoll(async () => ({ ...(await apiGet<PairStateResp>('pstate', pid ? { pid } : {})), forPid: pid }), 1500, [pid])
  const state = poll.data
  const now = useNow(state?.serverNow)

  // ถ้าพี่รีเซ็ตเกมหาคู่ บัญชีเดิมจะหายไป ให้กลับไปล็อกอินใหม่
  // ต้องหาไม่เจอติดกัน 3 ครั้งก่อน ถึงจะให้ล็อกอินใหม่ (กันเน็ตหรือเซิร์ฟเวอร์สะดุดครั้งเดียวแล้วเด้งออก)
  const misses = useRef(0)
  const lastMe = useRef<{ pid: string; me: PairMe } | null>(null)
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

  const logout = () => { localStorage.removeItem(PID_KEY); setPid(null) }

  // ระหว่างรอ (ตอบไม่เจอผู้เล่นชั่วคราว) ใช้ข้อมูลล่าสุดไปก่อน หน้าจอจะได้ไม่เด้ง
  if (pid && state.me) lastMe.current = { pid, me: state.me }
  const curMe = state.me ?? (pid && lastMe.current?.pid === pid ? lastMe.current.me : null)

  if (!pid || !curMe) {
    return <Join game="pair" phase="lobby" title={PAIR_TITLE} subtitle={PAIR_SUBTITLE} onJoined={(id) => { localStorage.setItem(PID_KEY, id); setPid(id); poll.refresh() }} />
  }
  const me = curMe
  if (!me.name) return <SetNickname pid={pid} action="psetName" onDone={(_, name) => poll.setData({ ...state, me: { ...me, name } })} onLogout={logout} />

  return (
    <div className="app">
      <header className="header" style={{ marginBottom: 14 }}>
        <h1 className="title" style={{ fontSize: '1.4rem' }}>{PAIR_TITLE}</h1>
        <div className="row wrap" style={{ justifyContent: 'center', marginTop: 6, gap: 8 }}>
          <span className="pill"><User size={14} /> {me.name}</span>
          <HowToButton scenes={PAIR_SCENES} />
        </div>
        <div className="row" style={{ justifyContent: 'center', marginTop: 8 }}><ElapsedPill t={state} now={now} /></div>
      </header>
      {me.out ? <OutScreen /> : !me.paired ? <Waiting round={state.round} /> : (
        <div className="stack fade-in">
          {state.revealed && me.result ? <Result me={me} /> : <Card me={me} />}
          {!state.revealed && !state.revealAt && <Pick me={me} pid={pid} options={state.options} onDone={poll.refresh} />}
          {!state.revealed && state.revealAt && <div className="card center"><Hourglass size={28} color="#9d4edd" /><p style={{ marginTop: 6 }}>พี่กดเฉลยแล้ว ดูบนจอใหญ่ได้เลย</p></div>}
        </div>
      )}
      <RevealCountdown t={state} now={now} onDone={poll.refresh} />
      {poll.error && <p className="error" style={{ marginTop: 12 }}>{poll.error}</p>}
    </div>
  )
}

function OutScreen() {
  return (
    <div className="card center stack fade-in">
      <Flag size={40} color="#64748b" style={{ alignSelf: 'center' }} />
      <h3>ตกรอบแล้ว</h3>
      <p className="muted">รอบที่แล้วน้องเลือกคู่ไม่ถูก ขอบคุณที่เล่นนะ ดูเพื่อนๆ ลุ้นต่อบนจอใหญ่ได้เลย</p>
    </div>
  )
}

function Waiting({ round }: { round: number }) {
  return (
    <div className="stack fade-in">
      <div className="card center">
        {round > 1 ? <Trophy size={36} color="#ff2e93" /> : <Shuffle size={36} color="#ff2e93" />}
        <h3 style={{ marginTop: 6 }}>{round > 1 ? `ผ่านเข้ารอบที่ ${round}!` : 'รอพี่สุ่มคู่'}</h3>
        <p className="muted" style={{ marginTop: 6 }}>{round > 1 ? 'รอพี่สุ่มคู่ใหม่ จอนี้จะบอกว่าน้องได้รูป หรือได้ feature' : 'พอสุ่มแล้ว จอนี้จะบอกว่าน้องได้รูป หรือได้ feature'}</p>
      </div>
      <div className="card stack" style={{ gap: 10 }}>
        <b className="card-title" style={{ marginBottom: 0 }}><ListChecks size={18} /> กติกา</b>
        <div className="row" style={{ alignItems: 'flex-start' }}><ImageIcon size={18} style={{ flex: '0 0 auto', marginTop: 3 }} /> <span><b>ผู้ส่งสาร</b> ได้รูป ต้องอธิบายรูปให้คนอื่นฟัง ห้ามพูดชื่อตรงๆ</span></div>
        <div className="row" style={{ alignItems: 'flex-start' }}><Search size={18} style={{ flex: '0 0 auto', marginTop: 3 }} /> <span><b>ผู้รับสาร</b> ได้คำใบ้ (feature) ต้องฟังแล้วหาคนที่ถือรูปที่ตรงกัน</span></div>
        <div className="row" style={{ alignItems: 'flex-start' }}><Heart size={18} style={{ flex: '0 0 auto', marginTop: 3 }} /> <span>ทั้งผู้ส่งสารและผู้รับสาร ต้องเลือกชื่อคู่ของตัวเอง</span></div>
        <div className="row" style={{ alignItems: 'flex-start' }}><EyeOff size={18} style={{ flex: '0 0 auto', marginTop: 3 }} /> <span>ห้ามโชว์จอให้คนอื่นดู ต้องคุยกันเท่านั้น</span></div>
        <div className="row" style={{ alignItems: 'flex-start' }}><Check size={18} style={{ flex: '0 0 auto', marginTop: 3 }} /> <span>เจอคู่แล้วเลือกชื่อคู่ เลือกได้ครั้งเดียว</span></div>
        <div className="row" style={{ alignItems: 'flex-start' }}><Users size={18} style={{ flex: '0 0 auto', marginTop: 3 }} /> <span><b>เลือกซ้ำกับคนอื่นได้</b> การเลือกไม่ใช่การจองตัว ถ้าเพื่อนคนอื่นเลือกคนนั้นไปแล้ว เราก็ยังเลือกคนเดิมได้ เพราะคู่จริงพี่สุ่มไว้แล้วแค่คนเดียว ใครเลือกตรงกับคู่จริงคนนั้นถูก</span></div>
        <div className="row" style={{ alignItems: 'flex-start' }}><Trophy size={18} style={{ flex: '0 0 auto', marginTop: 3 }} /> <span>เลือกถูกได้เล่นรอบต่อไป เลือกผิดตกรอบ</span></div>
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

function Pick({ me, pid, options, onDone }: { me: PairMe; pid: string; options: PairOption[]; onDone: () => void }) {
  const [sel, setSel] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  if (me.pick) {
    return (
      <div className="card center stack">
        <Hourglass size={34} color="#9d4edd" style={{ alignSelf: 'center' }} />
        <div className="muted">น้องเลือก</div>
        <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--primary)' }}>{me.pickName}</div>
        <p className="muted">รอพี่เฉลยบนจอใหญ่ ผลจะขึ้นที่มือถือนี้ด้วย</p>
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
  const selOpt = options.find((o) => o.id === sel)
  const selName = selOpt ? selOpt.name + (selOpt.sid ? ` (${selOpt.sid})` : '') : ''
  return (
    <div className="card stack">
      <b className="card-title" style={{ marginBottom: 0 }}><Search size={18} /> คู่ของน้องคือใคร</b>
      <p className="muted" style={{ fontSize: '0.88rem' }}>{me.role === 'enc' ? 'หาคนที่ถือ feature ตรงกับรูปของน้อง' : 'หาคนที่ถือรูปตรงกับ feature ของน้อง'} แล้วแตะชื่อ</p>
      <div className="pair-list">
        {options.map((o) => (
          <button key={o.id} className={`pair-choice ${sel === o.id ? 'on' : ''}`} onClick={() => setSel(o.id)}>
            <span className="pair-radio">{sel === o.id && <Check size={16} />}</span>
            <span className="pair-choice-name">{o.name}</span>
            {o.sid && <span className="pair-sid">{o.sid}</span>}
          </button>
        ))}
      </div>
      <div className="pair-sticky">
        <button className="btn primary block" disabled={!sel || busy} onClick={submit}>{sel ? `ยืนยัน: ${selName}` : 'แตะชื่อคู่ก่อน'}</button>
        <p className="muted center" style={{ fontSize: '0.8rem', marginTop: 6 }}>เลือกได้ครั้งเดียว ยืนยันแล้วเปลี่ยนไม่ได้<br />ชื่อไหนมีคนเลือกไปแล้ว ก็ยังเลือกได้ ไม่ต้องแย่งกัน</p>
        {err && <p className="error">{err}</p>}
      </div>
    </div>
  )
}

function Result({ me }: { me: PairMe }) {
  const r = me.result!
  const Icon = PAIR_ICONS[r.cat] ?? ImageIcon
  const both = r.correct && r.partnerPickedMe
  return (
    <div className="stack pop">
      <div className={`pair-verdict ${r.correct ? 'ok' : 'no'}`}>
        <div className="pair-verdict-ic">{r.correct ? <Check size={56} strokeWidth={3} /> : <X size={56} strokeWidth={3} />}</div>
        <div className="pair-verdict-title">{r.correct ? 'ถูกต้อง!' : 'ไม่ถูก'}</div>
        <div>{r.correct ? 'น้องจับคู่ถูก' : `น้องเลือก ${me.pickName ?? '(ไม่ได้เลือก)'}`}</div>
        <div className="pair-next">{r.correct ? <><Trophy size={16} /> ได้เล่นรอบต่อไป รอพี่กดเริ่มรอบใหม่</> : <><Flag size={16} /> รอบนี้พลาด ตกรอบ</>}</div>
      </div>

      <div className="card stack">
        <div className="muted center">คู่จริงของน้อง</div>
        <div className="pair-duo">
          <div className="pair-person"><b>{me.name}</b><span>{me.role ? ROLE_NAME[me.role] : ''}</span>{r.correct ? <Check size={18} className="ok" /> : <X size={18} className="no" />}</div>
          <div className="pair-link">{both ? <Heart size={26} fill="#ff2e93" color="#ff2e93" /> : <HeartCrack size={26} color="#64748b" />}</div>
          <div className="pair-person"><b>{r.partnerName}</b><span>{ROLE_NAME[r.partnerRole]}</span>{r.partnerPickedMe ? <Check size={18} className="ok" /> : <X size={18} className="no" />}</div>
        </div>
        <p className="center" style={{ fontSize: '0.92rem' }}>{both ? 'เลือกกันถูกทั้งสองฝั่ง' : r.partnerPickedMe ? 'คู่ของน้องเลือกน้องถูก' : 'คู่ของน้องไม่ได้เลือกน้อง'}</p>
      </div>

      <div className="card center stack">
        <div className="muted">รูปของคู่นี้คือ</div>
        <div className="pair-image" style={{ width: 130, height: 130 }}><Icon size={80} strokeWidth={1.6} /></div>
        <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{r.catName}</div>
        <div className="row wrap" style={{ justifyContent: 'center', gap: 6 }}>
          {r.features.map((f) => <span key={f} className="pill">{f}</span>)}
        </div>
      </div>
    </div>
  )
}

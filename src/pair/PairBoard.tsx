import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { GAME1_ENABLED } from '../games'
import { Check, X, Users, Shuffle, Eye, RotateCcw, IdCard, Image as ImageIcon, ListChecks, KeyRound, Trophy } from 'lucide-react'
import { apiGet, apiPost, usePoll, useNow } from '../lib/api'
import { useConfirm } from '../lib/confirm'
import { ElapsedPill, RevealCountdown, fmtElapsed, type PairTiming } from './PairTimer'
import { PAIR_ICONS, ROLE_NAME } from './pairConfig'

export const PAIR_GAME_CODE = '6710110055'

interface PairBoardResp extends PairTiming {
  players: { id: string; name: string; sid: string; paired: boolean; picked: boolean; out: boolean }[]
  waiting: number
  pairs: { cat: string; catName: string; features: string[]; members: { name: string; sid: string; role: string; correct: boolean; pickName: string | null }[] }[]
}

/* จอใหญ่ของเกมหาคู่ */
export function PairBoard() {
  const poll = usePoll(() => apiGet<PairBoardResp>('pboard'), 1500)
  const b = poll.data
  const now = useNow(b?.serverNow)
  const [qr, setQr] = useState('')
  useEffect(() => {
    QRCode.toDataURL(`${window.location.origin}/`, { width: 520, margin: 1, color: { dark: '#1e293b', light: '#ffffff' } }).then(setQr)
  }, [])
  if (!b) return <p className="muted center">{poll.error ?? 'กำลังโหลด...'}</p>
  const top = (
    <>
      <div className="row" style={{ marginBottom: 14 }}><ElapsedPill t={b} now={now} big /></div>
      <RevealCountdown t={b} now={now} />
    </>
  )

  if (b.revealed) {
    const ok = b.pairs.reduce((a, p) => a + p.members.filter((m) => m.correct).length, 0)
    const total = b.pairs.reduce((a, p) => a + p.members.length, 0)
    return (
      <div className="stack fade-in">
        {top}
        <h2 style={{ fontSize: '2rem', color: 'var(--primary)' }}>เฉลยรอบที่ {b.round} <span className="muted" style={{ fontSize: '1.1rem' }}>เลือกถูก {ok}/{total} คน · คนที่ถูกได้เล่นรอบต่อไป</span></h2>
        <div className="pair-grid">
          {b.pairs.map((p, i) => {
            const Icon = PAIR_ICONS[p.cat] ?? ImageIcon
            return (
              <div key={i} className="card pair-card pop" style={{ animationDelay: `${i * 120}ms` }}>
                <div className="pair-ic"><Icon size={44} /></div>
                <div style={{ flex: 1 }}>
                  <b style={{ fontSize: '1.2rem' }}>{p.catName}</b>
                  <div className="muted" style={{ fontSize: '0.85rem' }}>{p.features.join(' / ')}</div>
                  {p.members.map((m) => (
                    <div key={m.name} className="pair-member">
                      <span><b>{m.name}</b> {m.sid && <span className="pair-sid">{m.sid}</span>} <span className="muted">({ROLE_NAME[m.role as 'enc' | 'dec'] ?? m.role})</span></span>
                      <span className={`pill ${m.correct ? 'good' : 'bad'}`}>{m.correct ? <Check size={14} /> : <X size={14} />} {m.correct ? 'ถูก' : m.pickName ? `เลือก ${m.pickName}` : 'ไม่ได้เลือก'}</span>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  const playing = b.players.filter((p) => !p.out)
  const outCount = b.players.length - playing.length
  const paired = playing.filter((p) => p.paired).length
  const picked = playing.filter((p) => p.picked).length

  // เริ่มรอบแล้ว (สุ่มคู่แล้ว ยังไม่เฉลย): ซ่อน QR โชว์เวลาตัวใหญ่เต็มจอ
  if (b.startedAt) {
    const end = b.revealAt ? Math.min(now, b.revealAt) : now
    const pct = paired ? Math.round((picked / paired) * 100) : 0
    return (
      <div className="big-timer fade-in">
        <RevealCountdown t={b} now={now} />
        <div className="big-timer-round">รอบที่ {b.round}</div>
        <div className="big-timer-label">เริ่มไปแล้ว</div>
        <div className="big-timer-num">{fmtElapsed(end - b.startedAt)}</div>
        <div className="big-timer-progress">
          <div className="big-timer-bar"><div style={{ width: `${pct}%` }} /></div>
          <div className="big-timer-stat"><Check size={22} /> เลือกคู่แล้ว <b>{picked}</b> / {paired} คน</div>
        </div>
        <div className="row wrap" style={{ gap: 8, justifyContent: 'center', maxWidth: 1100 }}>
          {playing.filter((p) => p.paired).map((p) => (
            <span key={p.id} className="chip" style={{ background: p.picked ? 'var(--good-soft)' : '#fff' }}>
              {p.picked && <Check size={14} style={{ verticalAlign: -2 }} />} {p.name}
            </span>
          ))}
        </div>
      </div>
    )
  }

  return (
    <>
    {top}
    <div className="dash-grid fade-in">
      <div className="card center stack">
        <h2 style={{ color: 'var(--primary)' }}>สแกนเข้าเกม</h2>
        {qr && <img src={qr} alt="QR เข้าเกม" style={{ width: '62%', maxWidth: 320, alignSelf: 'center' }} />}
        {GAME1_ENABLED && <div>
          <div className="muted"><KeyRound size={16} style={{ verticalAlign: -3 }} /> รหัสเกม</div>
          <div style={{ fontSize: '2.4rem', fontWeight: 800, letterSpacing: 4, color: 'var(--primary)' }}>{PAIR_GAME_CODE}</div>
        </div>}
      </div>
      <div className="stack">
        <div className="card stack" style={{ gap: 10 }}>
          <b className="card-title" style={{ marginBottom: 0 }}><ListChecks size={20} /> วิธีเล่น</b>
          {[
            GAME1_ENABLED ? 'สแกน QR ใส่รหัสเกม แล้วใส่รหัสนักศึกษา ตั้งชื่อเล่น' : 'สแกน QR แล้วใส่รหัสนักศึกษา ตั้งชื่อเล่น',
            'พี่สุ่มคู่ลับๆ คนหนึ่งได้รูป (Encoder) อีกคนได้ feature ของรูปนั้น (Decoder)',
            'เดินคุยกันหาคู่ Encoder ห้ามพูดชื่อตรงๆ และห้ามโชว์จอ',
            'เจอแล้วเลือกชื่อคู่ เลือกได้ครั้งเดียว แล้วรอเฉลยบนจอนี้',
            'ใครเลือกถูกได้เล่นรอบต่อไป ใครผิดตกรอบ',
          ].map((t, i) => (
            <div key={t} className="step"><div className="step-num">{i + 1}</div><div style={{ paddingTop: 6 }}>{t}</div></div>
          ))}
        </div>
        <div className="card stack">
          <div className="row between">
            <b className="card-title" style={{ marginBottom: 0 }}>{b.round > 1 ? <Trophy size={20} /> : <Users size={20} />} {b.round > 1 ? `เหลือ ${playing.length} คน` : `ผู้เล่น ${b.players.length} คน`}</b>
            <span className="muted">จับคู่แล้ว {paired} / เลือกคู่แล้ว {picked}{outCount > 0 ? ` / ตกรอบ ${outCount}` : ''}</span>
          </div>
          <div className="row wrap" style={{ gap: 8 }}>
            {[...playing, ...b.players.filter((p) => p.out)].map((p) => (
              <span key={p.id} className={p.out ? 'chip chip-out' : 'chip'} style={{ background: p.out ? '#f1f5f9' : p.picked ? 'var(--good-soft)' : p.paired ? 'var(--primary-soft)' : '#fff' }}>
                {p.picked && <Check size={14} style={{ verticalAlign: -2 }} />} {p.name}
              </span>
            ))}
            {b.players.length === 0 && <span className="muted">ยังไม่มีใครเข้าเกม</span>}
          </div>
          {b.waiting > 0 && <span className="muted">ล็อกอินแล้วยังไม่ตั้งชื่อ {b.waiting} คน</span>}
        </div>
      </div>
    </div>
    </>
  )
}

/* ปุ่มคุมเกมหาคู่ (อยู่ในแผงคุมเกม) */
export function PairControls({ pin }: { pin: string }) {
  const [msg, setMsg] = useState<string | null>(null)
  const [card, setCard] = useState<{ role: 'enc' | 'dec'; cat: string | null; features: string[] | null } | null | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const [dialog, ask] = useConfirm()
  const send = async (cmd: string) => {
    setBusy(true); setMsg(null)
    try {
      const r = await apiPost<{ made?: number; left?: number; card?: typeof card; stay?: number; out?: number }>('admin', { pin, cmd }, 1)
      if (cmd === 'pairShuffle') setMsg(`จับคู่ใหม่ ${r.made ?? 0} คู่${r.left ? ` เหลือรอ ${r.left} คน` : ''}`)
      if (cmd === 'pairAdminCard') setCard(r.card ?? null)
      if (cmd === 'pairReset') { setCard(undefined); setMsg('รีเซ็ตเกมหาคู่แล้ว') }
      if (cmd === 'pairReveal') setMsg('นับถอยหลัง 5 วินาที แล้วเฉลยบนจอ')
      if (cmd === 'pairNext') { setCard(undefined); setMsg(`เริ่มรอบใหม่: ได้เล่นต่อ ${r.stay ?? 0} คน ตกรอบ ${r.out ?? 0} คน กดสุ่มคู่ได้เลย`) }
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'ผิดพลาด')
    } finally {
      setBusy(false)
    }
  }
  const CardIcon = card?.cat ? PAIR_ICONS[card.cat] : null
  return (
    <>
      <button className="btn primary sm" disabled={busy} onClick={() => send('pairShuffle')}><Shuffle size={16} /> สุ่มคู่</button>
      <p className="muted" style={{ fontSize: '0.8rem' }}>สุ่มเฉพาะคนที่ยังไม่มีคู่ ถ้าคนเป็นเลขคี่ พี่แอดมินจะเป็นคู่ให้คนที่เหลือ</p>
      <button className="btn sm" disabled={busy} onClick={() => send('pairAdminCard')}><IdCard size={16} /> การ์ดของพี่แอดมิน</button>
      {card === null && <p className="muted">พี่แอดมินยังไม่มีคู่</p>}
      {card && (
        <div className="card" style={{ padding: 12, boxShadow: 'none' }}>
          <b>พี่แอดมินคือ {ROLE_NAME[card.role]}</b>
          {CardIcon && <div className="center" style={{ marginTop: 8 }}><CardIcon size={64} /></div>}
          {card.features && <ol style={{ margin: '6px 0 0 20px' }}>{card.features.map((f) => <li key={f}>{f}</li>)}</ol>}
        </div>
      )}
      <button className="btn sm" disabled={busy} onClick={async () => { if (await ask({ title: 'เฉลยคู่บนจอใหญ่?', body: 'จะนับถอยหลัง 5 วินาทีทั้งบนจอใหญ่และมือถือน้อง แล้วเฉลย หลังจากนี้น้องจะเลือกคู่ไม่ได้แล้ว', ok: 'เฉลยเลย' })) send('pairReveal') }}><Eye size={16} /> เฉลยคู่</button>
      <button className="btn sm" disabled={busy} onClick={async () => { if (await ask({ title: 'เริ่มรอบต่อไป?', body: 'คนที่เลือกคู่ถูกได้เล่นต่อ คนที่เลือกผิดจะตกรอบ แล้วค่อยกดสุ่มคู่ใหม่', ok: 'เริ่มรอบต่อไป' })) send('pairNext') }}><Trophy size={16} /> เริ่มรอบต่อไป</button>
      <button className="btn ghost sm" disabled={busy} onClick={async () => { if (await ask({ title: 'รีเซ็ตเกมหาคู่?', body: 'ล้างผู้เล่นและผลทุกรอบ น้องต้องล็อกอินใหม่ทั้งหมด', ok: 'รีเซ็ต', danger: true })) send('pairReset') }}><RotateCcw size={14} /> รีเซ็ตเกมหาคู่</button>
      {msg && <p className="muted">{msg}</p>}
      {dialog}
    </>
  )
}

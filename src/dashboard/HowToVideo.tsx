import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import {
  Bot, Images, Sun, Tag, Timer, QrCode, ScanLine, Lock, LockOpen, Check, User, Trophy, Footprints,
  Play, Pause, SkipBack, SkipForward, RotateCcw, X, Clapperboard, Medal,
} from 'lucide-react'
import { GAMES, GAME_TITLE } from '../config'

/*
  คลิปวิธีเล่น: เป็นแอนิเมชันในหน้าเว็บ (ไม่ใช่ไฟล์วิดีโอ) แต่ละฉากขยับตามเวลา t ของฉากนั้น
  กดเล่น / หยุด / ย้อน / ข้าม ได้ และเล่นต่อฉากถัดไปเอง
*/

export interface Scene {
  title: string
  caption: string
  ms: number
  render: (t: number) => ReactNode
}

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
// 0→1 ระหว่างเวลา from..to (ms)
export const prog = (t: number, from: number, to: number) => clamp((t - from) / (to - from))
export const typed = (text: string, t: number, start: number, perChar = 140) =>
  text.slice(0, Math.max(0, Math.floor((t - start) / perChar)))
export const fadeUp = (t: number, at: number): React.CSSProperties => {
  const p = prog(t, at, at + 400)
  return { opacity: p, transform: `translateY(${(1 - p) * 14}px)` }
}

/* ───────── ชิ้นส่วน UI จำลอง ───────── */

export function Phone({ children }: { children: ReactNode }) {
  return (
    <div className="htp-phone">
      <div className="htp-notch" />
      <div className="htp-screen">{children}</div>
    </div>
  )
}

export function FakeInput({ label, value, focus }: { label: string; value: string; focus?: boolean }) {
  return (
    <div>
      <div className="htp-label">{label}</div>
      <div className={`htp-input ${focus ? 'focus' : ''}`}>{value}{focus && <span className="htp-caret" />}</div>
    </div>
  )
}

export function FakeBtn({ children, pressed, dim }: { children: ReactNode; pressed?: boolean; dim?: boolean }) {
  return <div className={`htp-btn ${pressed ? 'pressed' : ''} ${dim ? 'dim' : ''}`}>{children}</div>
}

/* ───────── ฉาก ───────── */

export const TRAIN_SCENES: Scene[] = [
  {
    title: 'โจทย์ของเรา',
    caption: 'น้องคือวิศวกร AI ต้องจูนโมเดลกล้องอุทยานแห่งชาติ ให้แยกสัตว์และยานพาหนะ 10 ประเภทได้แม่นที่สุด',
    ms: 7000,
    render: (t) => (
      <div className="htp-facts">
        <div className="htp-big-icon" style={{ transform: `scale(${0.6 + 0.4 * prog(t, 0, 500)})` }}><Bot size={64} /></div>
        {[
          { icon: Images, text: 'มีรูปให้เทรน 5,000 รูป' },
          { icon: Sun, text: 'ถ่ายแต่ตอนกลางวัน แต่กล้องจริงใช้ทั้งวันทั้งคืน' },
          { icon: Tag, text: 'label ผิดอยู่ประมาณ 15%' },
          { icon: Timer, text: 'งบ GPU เทรนได้ 30 epochs' },
        ].map((f, i) => (
          <div key={f.text} className="htp-fact" style={fadeUp(t, 900 + i * 900)}>
            <f.icon size={26} /> {f.text}
          </div>
        ))}
      </div>
    ),
  },
  {
    title: 'ล็อกอิน แล้วตั้งชื่อเล่น',
    caption: 'สแกน QR บนจอนี้ ใส่รหัสเกม 6710110589 แล้วล็อกอินด้วยบัญชีที่พี่แจก ตั้งชื่อเล่นที่จะขึ้นบนจอใหญ่',
    ms: 8000,
    render: (t) => {
      const nick = t > 4300
      return (
        <Phone>
          {!nick ? (
            <div className="htp-col">
              <div className="htp-logo"><Bot size={26} /></div>
              <div className="htp-phone-title">{GAME_TITLE}</div>
              <FakeInput label="ชื่อผู้ใช้" value={typed('aie07', t, 500)} focus={t > 400 && t < 1400} />
              <FakeInput label="รหัสผ่าน" value={'•'.repeat(typed('zprafq', t, 1700).length)} focus={t > 1600 && t < 2800} />
              <FakeBtn pressed={t > 3400 && t < 3800}>เข้าสู่ระบบ</FakeBtn>
            </div>
          ) : (
            <div className="htp-col">
              <div className="htp-logo"><User size={26} /></div>
              <div className="htp-phone-title">ตั้งชื่อเล่น</div>
              <FakeInput label="ชื่อเล่นของน้อง" value={typed('ต้นข้าว', t, 4800, 170)} focus={t < 6300} />
              <FakeBtn pressed={t > 6600 && t < 7000}>ยืนยันชื่อ</FakeBtn>
            </div>
          )}
        </Phone>
      )
    },
  },
  {
    title: 'เดินหา QR ฐาน',
    caption: 'พี่ซ่อน QR ไว้ 5 ฐานรอบห้อง เจอแล้วสแกน จะได้รหัส 4 หลัก',
    ms: 7500,
    render: (t) => {
      const scanned = t > 3600
      return (
        <div className="htp-row">
          <div className="htp-wall" style={{ opacity: scanned ? 0.5 : 1 }}>
            <Footprints size={28} style={{ opacity: prog(t, 0, 600) }} />
            <div className="htp-qr" style={fadeUp(t, 500)}><QrCode size={96} /></div>
            <div className="htp-wall-label">ฐานที่ 1</div>
          </div>
          <Phone>
            {!scanned ? (
              <div className="htp-scan">
                <QrCode size={110} style={{ opacity: prog(t, 1200, 1800) }} />
                <div className="htp-scanline" style={{ top: `${20 + 60 * ((t / 900) % 1)}%`, opacity: t > 1400 ? 1 : 0 }} />
                <ScanLine size={150} className="htp-scanframe" />
              </div>
            ) : (
              <div className="htp-col center">
                <div className="htp-label">ฐานที่ 1</div>
                <div className="htp-phone-title">Debug Me</div>
                <div className="htp-label" style={{ marginTop: 18 }}>รหัสปลดล็อก</div>
                <div className="htp-code">
                  {'3092'.split('').map((d, i) => (
                    <span key={i} style={{ opacity: prog(t, 3900 + i * 350, 4200 + i * 350) }}>{d}</span>
                  ))}
                </div>
              </div>
            )}
          </Phone>
        </div>
      )
    },
  },
  {
    title: 'ใส่รหัส ปลดล็อกเกม',
    caption: 'กลับมาใส่รหัสในเกม เกมของฐานนั้นจะปลดล็อก ยิ่งหาฐานเจอเยอะ ยิ่งได้ตั้งค่าเยอะ',
    ms: 7000,
    render: (t) => {
      const unlocked = t > 3300
      return (
        <Phone>
          <div className="htp-col">
            <FakeInput label="รหัสจากฐาน QR" value={typed('3092', t, 600, 280)} focus={t < 2500} />
            <FakeBtn pressed={t > 2700 && t < 3100}>ปลดล็อก</FakeBtn>
            <div className="htp-grid">
              {GAMES.map((g, i) => {
                const open = i === 0 && unlocked
                return (
                  <div key={g.key} className={`htp-tile ${open ? 'open pop' : ''}`}>
                    {open ? <g.icon size={22} /> : <Lock size={18} />}
                    <span>{g.name}</span>
                  </div>
                )
              })}
            </div>
            {unlocked && <div className="htp-toast" style={fadeUp(t, 3400)}><LockOpen size={16} /> ปลดล็อก Debug Me แล้ว</div>}
          </div>
        </Phone>
      )
    },
  },
  {
    title: 'เล่นเกม หรือทำภารกิจ',
    caption: 'มินิเกม 3 ฐาน เล่นซ้ำได้ไม่จำกัดจนกว่าจะผ่าน อีก 2 ฐานเป็นภารกิจ ทำเสร็จให้พี่สตาฟดูแล้วรับรหัส',
    ms: 8000,
    render: (t) => (
      <div className="htp-games">
        {GAMES.map((g, i) => (
          <div key={g.key} className="htp-game" style={fadeUp(t, 300 + i * 700)}>
            <div className="htp-game-icon"><g.icon size={30} /></div>
            <div>
              <b>{g.name}</b>
              <div className="htp-label">{g.kind === 'task' ? 'ภารกิจ ให้พี่สตาฟดู' : `มินิเกม ผ่าน ${g.pass}/${g.rounds} ข้อ`}</div>
            </div>
            <div className="htp-param">ปลดล็อก {g.paramName}</div>
            {t > 4500 + i * 400 && <Check size={22} className="htp-check pop" />}
          </div>
        ))}
      </div>
    ),
  },
  {
    title: 'ผ่านแล้ว ตั้งค่าใน 10 วินาที',
    caption: 'ผ่านเกมแล้วเลือกค่าของ hyperparameter นั้นได้ครั้งเดียว ต้องเลือกภายใน 10 วินาที ไม่ทันจะใช้ค่าเริ่มต้นแย่ๆ',
    ms: 8000,
    render: (t) => {
      const left = Math.max(0, 10 - Math.floor(prog(t, 600, 7600) * 10))
      const pick = t > 3800
      return (
        <Phone>
          <div className="htp-col">
            <div className="htp-pill"><LockOpen size={14} /> ผ่านแล้ว ตั้งค่าได้เลย</div>
            <div className="htp-phone-title">ตั้งค่า Optimizer</div>
            <div className="row between"><span className="htp-label">เหลือเวลา</span><b className="htp-count">{left}</b></div>
            <div className="htp-timebar"><div style={{ width: `${(1 - prog(t, 600, 7600)) * 100}%` }} /></div>
            <div className="htp-opts">
              {['SGD', 'Adam', 'RMSprop'].map((o) => (
                <div key={o} className={`htp-opt ${pick && o === 'Adam' ? 'sel' : ''}`}>{o}</div>
              ))}
            </div>
            <FakeBtn pressed={t > 5000 && t < 5400} dim={!pick}>ยืนยัน</FakeBtn>
            {t > 5500 && <div className="htp-toast" style={fadeUp(t, 5500)}><Check size={16} /> บันทึก Optimizer = Adam</div>}
          </div>
        </Phone>
      )
    },
  },
  {
    title: 'หมดเวลา โมเดลเริ่มเทรน',
    caption: 'พอหมดเวลา ทุกคนถูกล็อก ระบบเอาค่าที่เลือกไปเทรน ดูกราฟวิ่งบนมือถือ',
    ms: 7000,
    render: (t) => {
      const p = prog(t, 400, 6000)
      const n = 30
      const pts = Array.from({ length: n }, (_, i) => {
        const x = i / (n - 1)
        const acc = 0.1 + 0.68 * (1 - Math.exp(-x * 4)) + 0.015 * Math.sin(i * 1.7)
        return [x, acc]
      })
      const shown = pts.slice(0, Math.max(2, Math.ceil(p * n)))
      const path = shown.map(([x, y]) => `${20 + x * 300},${190 - y * 200}`).join(' ')
      const cur = shown[shown.length - 1][1]
      return (
        <div className="htp-chart">
          <svg viewBox="0 0 340 210" width="100%">
            {[0.25, 0.5, 0.75].map((y) => <line key={y} x1="20" x2="320" y1={190 - y * 200} y2={190 - y * 200} stroke="#e2e8f0" strokeWidth="2" />)}
            <line x1="20" x2="320" y1="190" y2="190" stroke="#1e293b" strokeWidth="3" />
            <polyline points={path} fill="none" stroke="#ff2e93" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
          </svg>
          <div className="htp-acc">Validation <b>{(cur * 100).toFixed(1)}%</b></div>
        </div>
      )
    },
  },
  {
    title: 'Leaderboard แล้วเฉลยของจริง',
    caption: 'จอใหญ่โชว์อันดับตาม Validation ก่อน แล้วเฉลย Test Accuracy ของจริง อันดับอาจพลิก',
    ms: 8000,
    render: (t) => {
      const reveal = t > 3800
      const rows = [
        { name: 'ต้นข้าว', val: 81.2, test: 62.4 },
        { name: 'มะปราง', val: 79.5, test: 76.9 },
        { name: 'ภูผา', val: 77.8, test: 71.3 },
        { name: 'ใบเตย', val: 74.1, test: 73.0 },
      ]
      const order = [...rows].sort((a, b) => (reveal ? b.test - a.test : b.val - a.val))
      return (
        <div className="htp-lb">
          <div className="htp-lb-head">{reveal ? <><Trophy size={20} /> Test Accuracy (ของจริง)</> : <><Medal size={20} /> Validation Accuracy</>}</div>
          <div className="htp-lb-rows">
            {rows.map((r) => {
              const rank = order.indexOf(r)
              return (
                <div key={r.name} className={`htp-lb-row ${rank === 0 ? 'first' : ''}`} style={{ transform: `translateY(${rank * 58}px)` }}>
                  <span className="htp-lb-rank">{rank + 1}</span>
                  <span>{r.name}</span>
                  <b>{(reveal ? r.test : r.val).toFixed(1)}%</b>
                </div>
              )
            })}
          </div>
        </div>
      )
    },
  },
  {
    title: 'ใครจูนเก่งสุด ชนะ',
    caption: 'คะแนนเท่ากัน ดูคนที่เล่นรวมน้อยรอบกว่า ถ้ายังเท่าอีก ดูคนที่เสร็จก่อน พร้อมแล้วไปหา QR กันเลย',
    ms: 6000,
    render: (t) => (
      <div className="htp-outro">
        <Trophy size={90} style={{ transform: `scale(${0.5 + 0.5 * prog(t, 0, 600)}) rotate(${(1 - prog(t, 0, 600)) * -20}deg)` }} />
        <div className="htp-outro-title" style={fadeUp(t, 600)}>{GAME_TITLE}</div>
        <div className="htp-steps" style={fadeUp(t, 1300)}>
          {['ล็อกอิน', 'หา QR', 'เล่นเกม', 'ตั้งค่า', 'เทรน', 'ลุ้นผล'].map((s, i) => (
            <span key={s} style={{ opacity: prog(t, 1300 + i * 300, 1600 + i * 300) }}>{s}</span>
          ))}
        </div>
      </div>
    ),
  },
]

/* ย่อภาพของฉากให้พอดีกรอบ (จอแนวตั้งของมือถือจะย่อลงเอง) */
function FitBox({ children }: { children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  useLayoutEffect(() => {
    const fit = () => {
      const o = outer.current, i = inner.current
      if (!o || !i || !i.offsetWidth || !i.offsetHeight) return
      setScale(Math.min(1.25, o.clientWidth / i.offsetWidth, o.clientHeight / i.offsetHeight))
    }
    fit()
    const ro = new ResizeObserver(fit)
    if (outer.current) ro.observe(outer.current)
    if (inner.current) ro.observe(inner.current)
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={outer} className="htp-visual">
      <div ref={inner} className="htp-fit" style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>{children}</div>
    </div>
  )
}

/* ───────── ตัวเล่น ───────── */

export function HowToVideo({ onClose, scenes = TRAIN_SCENES }: { onClose: () => void; scenes?: Scene[] }) {
  const SCENES = scenes
  const [idx, setIdx] = useState(0)
  const [t, setT] = useState(0)
  const [playing, setPlaying] = useState(true)
  const last = useRef<number | null>(null)
  const scene = SCENES[idx]
  const done = idx === SCENES.length - 1 && t >= scene.ms

  useEffect(() => {
    if (!playing) { last.current = null; return }
    let raf = 0
    const tick = (now: number) => {
      const dt = last.current == null ? 0 : now - last.current
      last.current = now
      setT((x) => x + dt)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing])

  // จบฉาก → ไปฉากถัดไป (ฉากสุดท้ายหยุดรอ)
  useEffect(() => {
    if (t < scene.ms) return
    if (idx < SCENES.length - 1) { setIdx(idx + 1); setT(0) } else setPlaying(false)
  }, [t, scene.ms, idx])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === ' ') { e.preventDefault(); setPlaying((p) => !p) }
      if (e.key === 'ArrowRight') go(idx + 1)
      if (e.key === 'ArrowLeft') go(idx - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const go = (i: number) => {
    if (i < 0 || i >= SCENES.length) return
    setIdx(i); setT(0); setPlaying(true)
  }
  const replay = () => go(0)

  return (
    <div className="htp-overlay fade-in">
      <div className="htp-top">
        <div className="htp-brand"><Clapperboard size={22} /> วิธีการเล่น</div>
        <button className="btn sm" onClick={onClose}><X size={16} /> ปิด</button>
      </div>

      <div className="htp-stage" key={idx}>
        <div className="htp-text fade-in">
          <div className="htp-step">ขั้นที่ {idx + 1} / {SCENES.length}</div>
          <h2 className="htp-title">{scene.title}</h2>
          <p className="htp-caption">{scene.caption}</p>
        </div>
        <FitBox>{scene.render(Math.min(t, scene.ms))}</FitBox>
      </div>

      <div className="htp-bottom">
        <div className="htp-progress">
          {SCENES.map((s, i) => (
            <button key={s.title} className="htp-seg" onClick={() => go(i)} title={s.title}>
              <div style={{ width: `${i < idx ? 100 : i === idx ? clamp(t / s.ms) * 100 : 0}%` }} />
            </button>
          ))}
        </div>
        <div className="row" style={{ justifyContent: 'center', gap: 10 }}>
          <button className="btn sm" onClick={() => go(idx - 1)} disabled={idx === 0}><SkipBack size={16} /></button>
          {done ? (
            <button className="btn primary sm" onClick={replay}><RotateCcw size={16} /> เล่นอีกครั้ง</button>
          ) : (
            <button className="btn primary sm" onClick={() => setPlaying((p) => !p)}>
              {playing ? <><Pause size={16} /> หยุด</> : <><Play size={16} /> เล่น</>}
            </button>
          )}
          <button className="btn sm" onClick={() => go(idx + 1)} disabled={idx === SCENES.length - 1}><SkipForward size={16} /></button>
        </div>
      </div>
    </div>
  )
}

/* ปุ่มเล็กบนมือถือน้อง: กดแล้วเปิดคลิปวิธีเล่นเต็มจอ */
export function HowToButton({ scenes }: { scenes?: Scene[] }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className="pill htp-open" onClick={() => setOpen(true)}><Clapperboard size={14} /> วิธีเล่น</button>
      {open && <HowToVideo scenes={scenes} onClose={() => setOpen(false)} />}
    </>
  )
}

import { ArrowRight, Cat, Check, X, EyeOff, KeyRound, MessageCircle, Shuffle, Search, Image as ImageIcon, User, Dog, Rabbit, Timer, Trophy, Flag } from 'lucide-react'
import { GAME1_ENABLED } from '../games'
import { FakeBtn, FakeInput, Phone, fadeUp, prog, typed, type Scene } from '../dashboard/HowToVideo'
import { PAIR_TITLE, ROLE_NAME } from './pairConfig'

/* คลิปวิธีเล่นของเกมหาคู่ (ใช้ตัวเล่นเดียวกับเกม 1) */

const FEATURES = ['มีขนนุ่ม', 'ชอบนอนกลางวัน', 'ลับเล็บกับโซฟา']
const SEND = ROLE_NAME.enc
const RECV = ROLE_NAME.dec

export const PAIR_SCENES: Scene[] = [
  {
    title: `${SEND} กับ ${RECV}`,
    caption: `${SEND}ได้รูป ส่วน${RECV}ได้คำใบ้ (feature) ของรูปนั้น เหมือนโมเดล AI ที่ย่อรูปเป็นข้อมูลแล้วแปลกลับ น้องจะได้เป็นหนึ่งในสองฝั่งนี้`,
    ms: 7000,
    render: (t) => (
      <div className="htp-row" style={{ gap: 22 }}>
        <div className="htp-wall" style={fadeUp(t, 200)}>
          <div className="htp-label">{SEND} ได้รูป</div>
          <div className="pair-image" style={{ width: 130, height: 130 }}><Cat size={80} strokeWidth={1.6} /></div>
        </div>
        <ArrowRight size={40} style={{ opacity: prog(t, 1400, 1900) }} />
        <div className="htp-wall" style={fadeUp(t, 2000)}>
          <div className="htp-label">{RECV} ได้คำใบ้</div>
          {FEATURES.map((f, i) => (
            <div key={f} className="pair-feature" style={{ ...fadeUp(t, 2600 + i * 500), fontSize: '1rem', padding: '8px 12px' }}><span>{i + 1}</span> {f}</div>
          ))}
        </div>
      </div>
    ),
  },
  {
    title: GAME1_ENABLED ? 'ใส่รหัสเกม แล้วล็อกอิน' : 'สแกน QR แล้วล็อกอิน',
    caption: GAME1_ENABLED ? 'สแกน QR บนจอนี้ ใส่รหัสเกม 6710110055 ใส่รหัสนักศึกษาของตัวเอง แล้วตั้งชื่อเล่น' : 'สแกน QR บนจอนี้ ใส่รหัสนักศึกษาของตัวเอง แล้วตั้งชื่อเล่น รุ่นพี่ปี 2 ปี 3 ก็เล่นได้',
    ms: 7500,
    render: (t) => (
      <Phone>
        {GAME1_ENABLED && t < 3000 ? (
          <div className="htp-col">
            <div className="htp-logo"><KeyRound size={26} /></div>
            <div className="htp-phone-title">ใส่รหัสเกม</div>
            <FakeInput label="รหัสเกม" value={typed('6710110055', t, 300, 150)} focus={t < 2000} />
            <FakeBtn pressed={t > 2300 && t < 2700}>เข้าเกม</FakeBtn>
          </div>
        ) : t < 4800 ? (
          <div className="htp-col">
            <div className="htp-logo"><User size={26} /></div>
            <div className="htp-phone-title">{PAIR_TITLE}</div>
            <FakeInput label="รหัสนักศึกษา" value={typed('6910110072', t, GAME1_ENABLED ? 3100 : 300)} focus />
            <FakeBtn pressed={t > 3900 && t < 4400}>เข้าสู่ระบบ</FakeBtn>
          </div>
        ) : (
          <div className="htp-col">
            <div className="htp-logo"><User size={26} /></div>
            <div className="htp-phone-title">ตั้งชื่อเล่น</div>
            <FakeInput label="ชื่อเล่น" value={typed('มะปราง', t, 5000, 180)} focus />
            <FakeBtn pressed={t > 6600 && t < 7000}>เริ่มเล่น</FakeBtn>
          </div>
        )}
      </Phone>
    ),
  },
  {
    title: 'รอพี่สุ่มคู่',
    caption: `พี่กดสุ่มคู่ลับๆ จอของน้องจะบอกว่าน้องเป็น${SEND} (ได้รูป) หรือ${RECV} (ได้คำใบ้) ไม่มีใครรู้ว่าใครคู่กับใคร`,
    ms: 7500,
    render: (t) => {
      const shuffled = t > 2600
      return (
        <div className="htp-row" style={{ gap: 24 }}>
          {[0, 1].map((side) => (
            <Phone key={side}>
              {!shuffled ? (
                <div className="htp-col center" style={{ marginTop: 60 }}>
                  <Shuffle size={52} color="#ff2e93" style={{ alignSelf: 'center', transform: `rotate(${t / 6}deg)` }} />
                  <div className="htp-phone-title">รอพี่สุ่มคู่</div>
                </div>
              ) : side === 0 ? (
                <div className="htp-col center pop">
                  <div className="htp-pill">น้องคือ {SEND}</div>
                  <div className="pair-image" style={{ width: 150, height: 150, marginTop: 10 }}><Cat size={96} strokeWidth={1.6} /></div>
                  <div className="htp-label" style={{ marginTop: 8 }}>อธิบายรูปให้คนอื่นฟัง ห้ามพูดชื่อ</div>
                </div>
              ) : (
                <div className="htp-col pop">
                  <div className="htp-pill">น้องคือ {RECV}</div>
                  {FEATURES.map((f, i) => (
                    <div key={f} className="pair-feature" style={{ fontSize: '0.95rem', padding: '8px 10px' }}><span>{i + 1}</span> {f}</div>
                  ))}
                </div>
              )}
            </Phone>
          ))}
        </div>
      )
    },
  },
  {
    title: 'เดินคุย หาคู่ของตัวเอง',
    caption: `${SEND}อธิบายรูปโดยไม่พูดชื่อ ${RECV}ฟังแล้วเทียบกับคำใบ้ของตัวเอง ห้ามโชว์จอให้กันดู`,
    ms: 8000,
    render: (t) => (
      <div className="stack" style={{ gap: 14, width: '100%', maxWidth: 520 }}>
        {[
          { who: SEND, text: 'ของเรามีขนนุ่มๆ ชอบนอนทั้งวันเลย', icon: ImageIcon, side: 'left' },
          { who: RECV, text: 'ชอบข่วนโซฟาด้วยไหม', icon: Search, side: 'right' },
          { who: SEND, text: 'ใช่! ข่วนจนโซฟาพัง', icon: ImageIcon, side: 'left' },
          { who: RECV, text: 'งั้นเราคู่กันแน่ๆ', icon: Check, side: 'right' },
        ].map((m, i) => (
          <div key={i} className="htp-fact" style={{ ...fadeUp(t, 400 + i * 1400), alignSelf: m.side === 'left' ? 'flex-start' : 'flex-end', maxWidth: '85%', background: m.side === 'left' ? '#fff' : 'var(--primary-soft)' }}>
            <m.icon size={22} /> <span><b>{m.who}:</b> {m.text}</span>
          </div>
        ))}
        <div className="row" style={{ justifyContent: 'center', gap: 10, ...fadeUp(t, 6200) }}>
          <span className="htp-param"><EyeOff size={14} style={{ verticalAlign: -2 }} /> ห้ามโชว์จอ</span>
          <span className="htp-param"><MessageCircle size={14} style={{ verticalAlign: -2 }} /> ห้ามพูดชื่อตรงๆ</span>
        </div>
      </div>
    ),
  },
  {
    title: 'เลือกชื่อคู่ ได้ครั้งเดียว',
    caption: 'มั่นใจแล้วเลือกชื่อคู่แล้วกดยืนยัน เลือกได้ครั้งเดียว ถ้าเพื่อนคนอื่นเลือกคนนั้นไปแล้วก็ยังเลือกได้ ไม่ใช่การจองตัว คู่จริงมีคนเดียวที่พี่สุ่มไว้',
    ms: 7500,
    render: (t) => {
      const sel = t > 2400
      const done = t > 4800
      const names: [string, string][] = [['ต้นข้าว', '6910110036'], ['ภูผา', '6810110005'], ['ใบเตย', '6710110028'], ['ขวัญ', '6910110072']]
      return (
        <Phone>
          {!done ? (
            <div className="htp-col">
              <div className="htp-phone-title">คู่ของน้องคือใคร</div>
              {names.map(([n, id]) => (
                <div key={n} className={`htp-opt ${sel && n === 'ภูผา' ? 'sel' : ''}`} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 12px', flex: 'none' }}>
                  <span>{n}</span><span style={{ fontSize: '0.72rem', opacity: 0.7 }}>{id}</span>
                </div>
              ))}
              <FakeBtn pressed={t > 4000 && t < 4400} dim={!sel}>{sel ? 'ยืนยัน: ภูผา' : 'แตะชื่อคู่ก่อน'}</FakeBtn>
              <div className="htp-label center">เลือกได้ครั้งเดียว · เลือกซ้ำกับคนอื่นได้</div>
            </div>
          ) : (
            <div className="htp-col center pop" style={{ marginTop: 60 }}>
              <Check size={52} color="#10b981" style={{ alignSelf: 'center' }} />
              <div className="htp-phone-title">เลือก ภูผา แล้ว</div>
              <div className="htp-label">รอพี่กดเฉลย</div>
            </div>
          )}
        </Phone>
      )
    },
  },
  {
    title: 'จับเวลา แล้วนับถอยหลังเฉลย',
    caption: 'จอใหญ่จับเวลาว่ารอบนี้เริ่มไปแล้วกี่นาที พอพี่กดเฉลย จะนับถอยหลัง 5 วินาทีทั้งบนจอใหญ่และมือถือ ตอนนับแล้วเลือกคู่ไม่ได้แล้ว',
    ms: 8000,
    render: (t) => {
      if (t < 3800) {
        const sec = 134 + Math.floor(t / 1000)
        return (
          <div className="htp-col center" style={fadeUp(t, 100)}>
            <div className="htp-pill" style={{ alignSelf: 'center' }}><Timer size={16} style={{ verticalAlign: -3 }} /> รอบที่ 1</div>
            <div className="htp-label" style={{ fontSize: '1.3rem' }}>เริ่มไปแล้ว</div>
            <div className="cd-num" style={{ fontSize: '7rem', animation: 'none', WebkitTextStroke: '4px var(--ink)', textShadow: '6px 6px 0 var(--ink)' }}>
              {Math.floor(sec / 60)}:{String(sec % 60).padStart(2, '0')}
            </div>
          </div>
        )
      }
      const n = Math.max(1, 5 - Math.floor((t - 3800) / 850))
      return (
        <div className="htp-col center">
          <div className="cd-label">เฉลยใน</div>
          <div key={n} className="cd-num" style={{ fontSize: '9rem' }}>{n}</div>
          <div className="cd-sub">ลุ้นกัน! ใครจับคู่ถูกบ้าง</div>
        </div>
      )
    },
  },
  {
    title: 'เฉลย แล้วเล่นรอบต่อไป',
    caption: 'จอใหญ่โชว์ว่าใครคู่กับใคร มือถือขึ้นว่าถูกไหม คนที่เลือกถูกได้เล่นรอบต่อไป คนที่ผิดตกรอบ พี่สุ่มคู่ใหม่ให้คนที่เหลือ',
    ms: 8500,
    render: (t) => (
      <div className="stack" style={{ gap: 12, width: '100%', maxWidth: 560 }}>
        {[
          { icon: Cat, name: 'แมว', a: 'ภูผา', b: 'มะปราง', ok: [true, true] },
          { icon: Dog, name: 'หมา', a: 'ต้นข้าว', b: 'ใบเตย', ok: [true, false] },
          { icon: Rabbit, name: 'กระต่าย', a: 'ขวัญ', b: 'พี่แอดมิน', ok: [false, true] },
        ].map((p, i) => (
          <div key={p.name} className="htp-game" style={{ ...fadeUp(t, 400 + i * 1000), gridTemplateColumns: '54px 1fr' }}>
            <div className="htp-game-icon"><p.icon size={30} /></div>
            <div>
              <b>{p.name}</b>
              <div className="row" style={{ gap: 8, marginTop: 4 }}>
                {[p.a, p.b].map((n, j) => (
                  <span key={n} className={`pill ${p.ok[j] ? 'good' : 'bad'}`}>{p.ok[j] ? <Check size={13} /> : <X size={13} />} {n}</span>
                ))}
              </div>
            </div>
          </div>
        ))}
        <div className="row" style={{ justifyContent: 'center', gap: 10, ...fadeUp(t, 4200) }}>
          <span className="htp-param"><Trophy size={14} style={{ verticalAlign: -2 }} /> ถูก ได้เล่นรอบต่อไป</span>
          <span className="htp-param"><Flag size={14} style={{ verticalAlign: -2 }} /> ผิด ตกรอบ</span>
        </div>
      </div>
    ),
  },
]

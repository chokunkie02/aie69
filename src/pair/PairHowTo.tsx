import { ArrowRight, Cat, Check, EyeOff, KeyRound, MessageCircle, Shuffle, Search, Image as ImageIcon, User, Dog, Rabbit } from 'lucide-react'
import { GAME1_ENABLED } from '../games'
import { FakeBtn, FakeInput, Phone, fadeUp, prog, typed, type Scene } from '../dashboard/HowToVideo'
import { PAIR_TITLE } from './pairConfig'

/* คลิปวิธีเล่นของเกมหาคู่ (ใช้ตัวเล่นเดียวกับเกม 1) */

const FEATURES = ['มีขนนุ่ม', 'ชอบนอนกลางวัน', 'ลับเล็บกับโซฟา']

export const PAIR_SCENES: Scene[] = [
  {
    title: 'Encoder กับ Decoder',
    caption: 'ในโมเดล AI ตัว Encoder ย่อรูปให้เหลือเป็น feature ส่วน Decoder อ่าน feature แล้วแปลกลับ เกมนี้น้องจะเป็นหนึ่งในสองฝั่งนี้',
    ms: 7000,
    render: (t) => (
      <div className="htp-row" style={{ gap: 22 }}>
        <div className="htp-wall" style={fadeUp(t, 200)}>
          <div className="htp-label">Encoder ได้รูป</div>
          <div className="pair-image" style={{ width: 130, height: 130 }}><Cat size={80} strokeWidth={1.6} /></div>
        </div>
        <ArrowRight size={40} style={{ opacity: prog(t, 1400, 1900) }} />
        <div className="htp-wall" style={fadeUp(t, 2000)}>
          <div className="htp-label">Decoder ได้ feature</div>
          {FEATURES.map((f, i) => (
            <div key={f} className="pair-feature" style={{ ...fadeUp(t, 2600 + i * 500), fontSize: '1rem', padding: '8px 12px' }}><span>{i + 1}</span> {f}</div>
          ))}
        </div>
      </div>
    ),
  },
  {
    title: GAME1_ENABLED ? 'ใส่รหัสเกม แล้วล็อกอิน' : 'สแกน QR แล้วล็อกอิน',
    caption: GAME1_ENABLED ? 'สแกน QR บนจอนี้ ใส่รหัสเกม 6710110055 ใส่รหัสนักศึกษาของตัวเอง แล้วตั้งชื่อเล่น' : 'สแกน QR บนจอนี้ ใส่รหัสนักศึกษาของตัวเอง แล้วตั้งชื่อเล่น',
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
        ) : (
          <div className="htp-col">
            <div className="htp-logo"><User size={26} /></div>
            <div className="htp-phone-title">{PAIR_TITLE}</div>
            <FakeInput label="รหัสนักศึกษา" value={typed('6910110072', t, 3300)} focus={t > 3200 && t < 5300} />
            <FakeBtn pressed={t > 5800 && t < 6200}>เข้าสู่ระบบ</FakeBtn>
          </div>
        )}
      </Phone>
    ),
  },
  {
    title: 'รอพี่สุ่มคู่',
    caption: 'พี่กดสุ่มคู่ลับๆ จอของน้องจะบอกว่าน้องได้รูป (Encoder) หรือได้ feature (Decoder) ไม่มีใครรู้ว่าใครคู่กับใคร',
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
                  <div className="htp-pill">น้องคือ Encoder</div>
                  <div className="pair-image" style={{ width: 150, height: 150, marginTop: 10 }}><Cat size={96} strokeWidth={1.6} /></div>
                  <div className="htp-label" style={{ marginTop: 8 }}>อธิบายรูปเป็น feature ห้ามพูดชื่อ</div>
                </div>
              ) : (
                <div className="htp-col pop">
                  <div className="htp-pill">น้องคือ Decoder</div>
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
    caption: 'Encoder อธิบายรูปโดยไม่พูดชื่อ Decoder ฟังแล้วเทียบกับ feature ของตัวเอง ห้ามโชว์จอให้กันดู',
    ms: 8000,
    render: (t) => (
      <div className="stack" style={{ gap: 14, width: '100%', maxWidth: 520 }}>
        {[
          { who: 'Encoder', text: 'ของเรามีขนนุ่มๆ ชอบนอนทั้งวันเลย', icon: ImageIcon, side: 'left' },
          { who: 'Decoder', text: 'ชอบข่วนโซฟาด้วยไหม', icon: Search, side: 'right' },
          { who: 'Encoder', text: 'ใช่! ข่วนจนโซฟาพัง', icon: ImageIcon, side: 'left' },
          { who: 'Decoder', text: 'งั้นเราคู่กันแน่ๆ', icon: Check, side: 'right' },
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
    caption: 'มั่นใจแล้วเลือกชื่อคู่ในมือถือแล้วกดยืนยัน เลือกแล้วเปลี่ยนไม่ได้',
    ms: 7000,
    render: (t) => {
      const sel = t > 2200
      const done = t > 4400
      return (
        <Phone>
          {!done ? (
            <div className="htp-col">
              <div className="htp-phone-title">คู่ของน้องคือใคร</div>
              <div className="htp-grid">
                {['ต้นข้าว', 'มะปราง', 'ภูผา', 'ใบเตย', 'พี่แอดมิน'].map((n) => (
                  <div key={n} className={`htp-opt ${sel && n === 'มะปราง' ? 'sel' : ''}`}>{n}</div>
                ))}
              </div>
              <FakeBtn pressed={t > 3700 && t < 4100} dim={!sel}>{sel ? 'ยืนยัน: มะปราง' : 'เลือกชื่อคู่ก่อน'}</FakeBtn>
              <div className="htp-label center">เลือกได้ครั้งเดียว</div>
            </div>
          ) : (
            <div className="htp-col center pop" style={{ marginTop: 60 }}>
              <Check size={52} color="#10b981" style={{ alignSelf: 'center' }} />
              <div className="htp-phone-title">เลือก มะปราง แล้ว</div>
              <div className="htp-label">รอเฉลยบนจอใหญ่</div>
            </div>
          )}
        </Phone>
      )
    },
  },
  {
    title: 'เฉลยบนจอใหญ่',
    caption: 'พี่กดเฉลย นับถอยหลัง 5 วินาที แล้วจอใหญ่โชว์ว่าใครคู่กับใคร มือถือน้องขึ้นว่าถูกไหม คนที่ถูกได้เล่นรอบต่อไป',
    ms: 7000,
    render: (t) => (
      <div className="stack" style={{ gap: 12, width: '100%', maxWidth: 540 }}>
        {[
          { icon: Cat, name: 'แมว', a: 'ต้นข้าว', b: 'มะปราง', ok: [true, true] },
          { icon: Dog, name: 'หมา', a: 'ภูผา', b: 'ใบเตย', ok: [true, false] },
          { icon: Rabbit, name: 'กระต่าย', a: 'ข้าวหอม', b: 'พี่แอดมิน', ok: [false, true] },
        ].map((p, i) => (
          <div key={p.name} className="htp-game" style={{ ...fadeUp(t, 500 + i * 1200), gridTemplateColumns: '54px 1fr' }}>
            <div className="htp-game-icon"><p.icon size={30} /></div>
            <div>
              <b>{p.name}</b>
              <div className="row" style={{ gap: 8, marginTop: 4 }}>
                {[p.a, p.b].map((n, j) => (
                  <span key={n} className={`pill ${p.ok[j] ? 'good' : 'bad'}`}>{p.ok[j] ? <Check size={13} /> : null} {n}</span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    ),
  },
]

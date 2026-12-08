import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Printer, ShieldAlert } from 'lucide-react'
import { GAMES, GAME_TITLE } from '../config'
import { apiPost } from '../lib/api'

interface TaskCode { game: string; code: string; name: string }
interface Station { game: string; slug: string; code: string; index: number; name: string }

// หน้าพิมพ์ QR ไปแปะตามฐาน (/print) ต้องใช้ PIN เดียวกับ Dashboard
export default function PrintStations() {
  const [pin, setPin] = useState(() => localStorage.getItem('tym:pin') ?? '')
  const [stations, setStations] = useState<(Station & { qr: string })[] | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [staff, setStaff] = useState<{ taskCodes: TaskCode[]; drawerItems: string[] } | null>(null)

  const load = async () => {
    setErr(null)
    try {
      const r = await apiPost<{ stations: Station[]; taskCodes: TaskCode[]; drawerItems: string[] }>('admin', { pin, cmd: 'stations' }, 1)
      localStorage.setItem('tym:pin', pin)
      const withQr = await Promise.all(r.stations.map(async (s) => ({
        ...s,
        qr: await QRCode.toDataURL(`${window.location.origin}/station/${s.slug}`, { width: 600, margin: 1, color: { dark: '#3e2f23', light: '#ffffff' } }),
      })))
      setStations(withQr)
      setStaff({ taskCodes: r.taskCodes, drawerItems: r.drawerItems })
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'โหลดไม่ได้')
    }
  }
  useEffect(() => { if (pin) load() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="app wide">
      <div className="no-print row between wrap" style={{ marginBottom: 20, gap: 12 }}>
        <div>
          <h1 className="title">พิมพ์ QR ฐาน</h1>
          <p className="muted">พิมพ์แล้วตัดแปะตามจุดต่างๆ ให้น้องเดินหา (บนกระดาษไม่มีรหัส รหัสจะขึ้นตอนสแกนเท่านั้น)</p>
        </div>
        {stations ? (
          <button className="btn primary" onClick={() => window.print()}><Printer size={18} /> พิมพ์</button>
        ) : (
          <div className="row">
            <input className="input" type="password" inputMode="numeric" placeholder="PIN" value={pin} onChange={(e) => setPin(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load()} style={{ width: 160 }} />
            <button className="btn primary" onClick={load}>เปิด</button>
          </div>
        )}
      </div>
      {err && <p className="error no-print">{err}</p>}
      {staff && (
        <div className="card no-print stack" style={{ marginBottom: 20, borderColor: 'var(--bad)' }}>
          <div className="row" style={{ gap: 8 }}><ShieldAlert size={20} color="#b5574b" /><h3>สำหรับพี่สตาฟเท่านั้น (ไม่ถูกพิมพ์)</h3></div>
          <div className="row wrap" style={{ gap: 24 }}>
            {staff.taskCodes.map((t) => (
              <div key={t.game}>
                <div className="muted">{t.name}</div>
                <div style={{ fontSize: '1.8rem', fontWeight: 600, letterSpacing: 6, color: 'var(--primary)' }}>{t.code}</div>
              </div>
            ))}
          </div>
          <p className="muted">Photo Mission: น้องเอารูปคู่กับพี่ peeranatz มาให้ดู ถ้าใช่ บอกรหัส | Drawer Hunt: น้องเอาของที่ได้ (ขึ้นบนจอน้อง) มาให้ดู ถ้าถูกชิ้น บอกรหัส</p>
          <div>
            <div className="muted">ของในลิ้นชัก ({staff.drawerItems.length} ชิ้น แจกให้น้องคนละชิ้นไม่ซ้ำ)</div>
            <ol style={{ margin: '6px 0 0 20px', columns: 2 }}>{staff.drawerItems.map((it) => <li key={it}>{it}</li>)}</ol>
          </div>
        </div>
      )}
      {stations && (
        <div className="print-grid">
          {stations.map((s) => {
            const g = GAMES.find((x) => x.key === s.game)
            const Icon = g?.icon
            return (
              <div key={s.slug} className="print-card">
                <div className="muted" style={{ letterSpacing: 2 }}>{GAME_TITLE}</div>
                <h2 style={{ color: 'var(--primary)', fontSize: '1.8rem', margin: '6px 0' }}>ฐานที่ {s.index}</h2>
                <div className="row" style={{ justifyContent: 'center', gap: 8, marginBottom: 10 }}>
                  {Icon && <Icon size={22} color="#8b6b4a" />}
                  <span style={{ fontSize: '1.2rem', fontWeight: 500 }}>{s.name}</span>
                </div>
                <img src={s.qr} alt={`QR ฐาน ${s.index}`} style={{ width: '70%', maxWidth: 300 }} />
                <p className="muted" style={{ marginTop: 8 }}>สแกนเพื่อรับรหัสปลดล็อก</p>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

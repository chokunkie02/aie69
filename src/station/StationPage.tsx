import { Loader2, MapPin, ArrowLeft } from 'lucide-react'
import { GAMES, GAME_TITLE } from '../config'
import { apiGet, usePoll } from '../lib/api'

// หน้าที่เปิดขึ้นมาเมื่อน้องสแกน QR ที่ฐาน: โชว์รหัส 4 หลักให้เอาไปใส่ในเกม
export default function StationPage({ slug }: { slug: string }) {
  const { data, error } = usePoll(() => apiGet<{ code: string; game: string; name: string; index: number }>('station', { slug }), 60_000)
  const game = GAMES.find((g) => g.key === data?.game)
  const Icon = game?.icon ?? MapPin
  return (
    <div className="app" style={{ paddingTop: 50 }}>
      <header className="header">
        <p className="subtitle">{GAME_TITLE}</p>
      </header>
      <div className="card center pop" style={{ padding: 28 }}>
        {!data ? (
          error ? <p className="error">{error}</p> : <Loader2 className="spin" />
        ) : (
          <>
            <div className="logo-badge"><Icon size={34} /></div>
            <div className="pill" style={{ marginBottom: 6 }}>ฐานที่ {data.index}</div>
            <h2 style={{ color: 'var(--primary)' }}>เจอฐาน {data.name} แล้ว!</h2>
            <p className="muted" style={{ marginTop: 14 }}>รหัสของฐานนี้</p>
            <div className="station-code">{data.code}</div>
            <p className="muted">ปลดล็อก: {game?.paramName}</p>
            <div className="card" style={{ marginTop: 18, background: 'var(--bg)', boxShadow: 'none' }}>
              <ArrowLeft size={16} style={{ verticalAlign: -3 }} /> กลับไปที่หน้าเกม แล้วใส่รหัสนี้ในช่อง <b>"ใส่รหัสจากฐาน QR"</b>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

import PlayerApp from './player/PlayerApp'
import Dashboard from './dashboard/Dashboard'
import PrintStations from './dashboard/PrintStations'
import StationPage from './station/StationPage'

// /dashboard = จอใหญ่ของพี่, /print = พิมพ์ QR ฐาน, /station/<slug> = หน้าที่ได้จากการสแกน QR ฐาน
// หน้าอื่นทั้งหมด = หน้าน้อง
export default function App() {
  const path = window.location.pathname
  if (path.startsWith('/dashboard')) return <Dashboard />
  if (path.startsWith('/print')) return <PrintStations />
  if (path.startsWith('/station/')) return <StationPage slug={path.split('/')[2] ?? ''} />
  return <PlayerApp />
}

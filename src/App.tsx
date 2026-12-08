import PlayerApp from './player/PlayerApp'
import Dashboard from './dashboard/Dashboard'

// /dashboard = จอใหญ่ของพี่, หน้าอื่นทั้งหมด = หน้าน้อง
export default function App() {
  return window.location.pathname.startsWith('/dashboard') ? <Dashboard /> : <PlayerApp />
}

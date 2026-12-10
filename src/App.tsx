import { useState } from 'react'
import PlayerApp from './player/PlayerApp'
import PairApp from './pair/PairApp'
import GameGate, { GAME_KEY, type GameId } from './player/GameGate'
import Dashboard from './dashboard/Dashboard'
import PrintStations from './dashboard/PrintStations'
import StationPage from './station/StationPage'
import { GAME1_ENABLED } from './games'

if (!GAME1_ENABLED) document.title = 'ENCODER–DECODER'

// /dashboard = จอใหญ่ของพี่, /print = พิมพ์ QR ฐาน, /station/<slug> = หน้าที่ได้จากการสแกน QR ฐาน
// หน้าอื่นทั้งหมด = หน้าน้อง: ใส่รหัสเกมก่อน แล้วเข้าเกมตามรหัส
export default function App() {
  const path = window.location.pathname
  if (path.startsWith('/dashboard')) return <Dashboard />
  if (path.startsWith('/print')) return <PrintStations />
  if (path.startsWith('/station/')) return <StationPage slug={path.split('/')[2] ?? ''} />
  return <PlayerRoot />
}

function PlayerRoot() {
  const [game, setGame] = useState<GameId | null>(() => {
    // ปิดเกม 1 อยู่: เข้าเกมหาคู่ตรงๆ ไม่ต้องใส่รหัสเกม
    if (!GAME1_ENABLED) return 'pair'
    const g = localStorage.getItem(GAME_KEY)
    return g === 'train' || g === 'pair' ? g : null
  })
  if (game === 'train') return <PlayerApp />
  if (game === 'pair') return <PairApp />
  return <GameGate onPicked={setGame} />
}

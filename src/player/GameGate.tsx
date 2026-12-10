import { useState } from 'react'
import { KeyRound } from 'lucide-react'
import { apiPost } from '../lib/api'

export const GAME_KEY = 'tym:game'
export type GameId = 'train' | 'pair'

// หน้าแรกของเว็บ: ใส่รหัสเกมก่อน รหัสบอกว่าจะเข้าเกมไหน (เลือกแล้วเปลี่ยนเองไม่ได้)
export default function GameGate({ onPicked }: { onPicked: (g: GameId) => void }) {
  const [code, setCode] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const submit = async () => {
    if (!code || busy) return
    setBusy(true); setErr(null)
    try {
      const r = await apiPost<{ game: GameId }>('gameCode', { code }, 1)
      localStorage.setItem(GAME_KEY, r.game)
      onPicked(r.game)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'รหัสเกมไม่ถูกต้อง')
      setCode('')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="app" style={{ paddingTop: 70 }}>
      <header className="header">
        <div className="logo-badge"><KeyRound size={34} /></div>
        <h1 className="title">ใส่รหัสเกม</h1>
        <p className="subtitle">พี่จะบอกรหัสว่ารอบนี้เล่นเกมไหน</p>
      </header>
      <div className="card stack">
        <input
          className="input code-input"
          inputMode="numeric"
          pattern="[0-9]*"
          placeholder="รหัสเกม"
          maxLength={12}
          value={code}
          onChange={(e) => { setCode(e.target.value.replace(/\D/g, '')); setErr(null) }}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          style={{ letterSpacing: 4, fontSize: '1.4rem' }}
          autoFocus
        />
        <button className="btn primary block" disabled={!code || busy} onClick={submit}>เข้าเกม</button>
        {err && <p className="error">{err}</p>}
      </div>
    </div>
  )
}

import { useEffect } from 'react'
import { Timer } from 'lucide-react'

export interface PairTiming { round: number; startedAt: number | null; revealAt: number | null; revealed: boolean; serverNow: number }

// เวลาที่ผ่านไปตั้งแต่สุ่มคู่ เช่น 3:07 (นับขึ้น)
export function fmtElapsed(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  const m = Math.floor(s / 60)
  return `${m}:${String(s % 60).padStart(2, '0')}`
}

// ป้าย "รอบที่ 2 · เริ่มไปแล้ว 3:07" (หยุดนับตอนพี่กดเฉลย)
export function ElapsedPill({ t, now, big = false }: { t: PairTiming; now: number; big?: boolean }) {
  if (!t.startedAt) return <span className={big ? 'pill pair-clock big' : 'pill pair-clock'}>รอบที่ {t.round}</span>
  const end = t.revealAt ? Math.min(now, t.revealAt) : now
  return (
    <span className={big ? 'pill pair-clock big' : 'pill pair-clock'}>
      <Timer size={big ? 20 : 14} /> รอบที่ {t.round} · เริ่มไปแล้ว <b>{fmtElapsed(end - t.startedAt)}</b>
    </span>
  )
}

// นับถอยหลังเต็มจอก่อนเฉลย (ทั้งจอใหญ่และมือถือ)
export function RevealCountdown({ t, now, onDone }: { t: PairTiming; now: number; onDone?: () => void }) {
  const left = t.revealAt && !t.revealed ? t.revealAt - now : null
  // ถึงศูนย์แล้วดึงผลทันที ไม่ต้องรอรอบดึงถัดไป (ลองซ้ำทุก 700ms จนกว่าจะได้ผล)
  const due = left !== null && left <= 0
  useEffect(() => {
    if (left === null || !onDone) return
    const id = setTimeout(onDone, due ? 700 : left + 120)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t.revealAt, t.revealed, due])
  if (left === null) return null
  const n = Math.ceil(left / 1000)
  return (
    <div className="cd-overlay">
      <div className="cd-label">{n > 0 ? 'เฉลยใน' : 'เฉลย!'}</div>
      {n > 0 ? <div key={n} className="cd-num">{n}</div> : <div key="go" className="cd-num cd-go">GO</div>}
      <div className="cd-sub">ลุ้นกัน! ใครจับคู่ถูกบ้าง</div>
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { ClipboardList } from 'lucide-react'
import { SCENARIO } from '../config'
import type { CurvePoint } from '../lib/api'

// นับถอยหลังของแต่ละข้อ: เริ่มใหม่ทุกครั้งที่ resetKey เปลี่ยน
export function useCountdown(seconds: number, resetKey: unknown, onExpire: () => void, paused = false) {
  const [left, setLeft] = useState(seconds * 1000)
  const expireRef = useRef(onExpire)
  expireRef.current = onExpire
  useEffect(() => {
    if (paused) return
    const end = Date.now() + seconds * 1000
    setLeft(seconds * 1000)
    let fired = false
    const id = setInterval(() => {
      const l = Math.max(0, end - Date.now())
      setLeft(l)
      if (l === 0 && !fired) { fired = true; clearInterval(id); expireRef.current() }
    }, 100)
    return () => clearInterval(id)
  }, [seconds, resetKey, paused])
  return left
}

export function TimeBar({ leftMs, totalMs }: { leftMs: number; totalMs: number }) {
  const ratio = Math.max(0, Math.min(1, leftMs / totalMs))
  return (
    <div className={`timebar ${ratio < 0.3 ? 'danger' : ''}`}>
      <div style={{ width: `${ratio * 100}%` }} />
    </div>
  )
}

export function ScenarioCard({ compact = false }: { compact?: boolean }) {
  return (
    <div className="card">
      <div className="card-title"><ClipboardList size={18} /> โจทย์: {SCENARIO.title}</div>
      {!compact && <p style={{ fontSize: '0.92rem', marginBottom: 8 }}>{SCENARIO.story}</p>}
      {SCENARIO.facts.map((f) => (
        <div className="scenario-fact" key={f.text}>
          <span className="ic"><f.icon size={18} color="#c49a6c" /></span>
          <span>{f.text}</span>
        </div>
      ))}
    </div>
  )
}

// กราฟเส้น train/val accuracy (แสดงถึง epoch ที่ upto)
export function TrainChart({ curve, upto, height = 200 }: { curve: CurvePoint[]; upto: number; height?: number }) {
  const W = 320
  const H = height
  const pad = { l: 34, r: 10, t: 12, b: 24 }
  const n = Math.max(curve.length, 2)
  const x = (e: number) => pad.l + ((e - 1) / (n - 1 || 1)) * (W - pad.l - pad.r)
  const y = (a: number) => pad.t + (1 - a) * (H - pad.t - pad.b)
  const shown = curve.slice(0, Math.max(1, upto))
  const line = (key: 'trainAcc' | 'valAcc') => shown.map((p, i) => `${i ? 'L' : 'M'}${x(p.epoch).toFixed(1)},${y(p[key]).toFixed(1)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block' }}>
      {[0, 0.25, 0.5, 0.75, 1].map((g) => (
        <g key={g}>
          <line x1={pad.l} x2={W - pad.r} y1={y(g)} y2={y(g)} stroke="#efe5d8" />
          <text x={pad.l - 6} y={y(g) + 4} fontSize="10" textAnchor="end" fill="#9a8774">{g * 100}%</text>
        </g>
      ))}
      <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="#9a8774">epoch</text>
      {curve.length === 1 ? (
        <>
          <circle cx={x(1)} cy={y(shown[0].trainAcc)} r="4" fill="#c49a6c" />
          <circle cx={x(1)} cy={y(shown[0].valAcc)} r="4" fill="#8b6b4a" />
        </>
      ) : (
        <>
          <path d={line('trainAcc')} fill="none" stroke="#c49a6c" strokeWidth="2.5" strokeDasharray="5 4" />
          <path d={line('valAcc')} fill="none" stroke="#8b6b4a" strokeWidth="3" />
        </>
      )}
    </svg>
  )
}

export function ChartLegend() {
  return (
    <div className="row" style={{ justifyContent: 'center', gap: 16, fontSize: '0.85rem' }}>
      <span style={{ color: '#c49a6c' }}>- - Train</span>
      <span style={{ color: '#8b6b4a', fontWeight: 500 }}>— Validation</span>
    </div>
  )
}

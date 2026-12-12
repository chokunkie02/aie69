import { useEffect, useRef, useState } from 'react'
import type { Config, GameKey } from '../config'

export type Phase = 'lobby' | 'play' | 'training' | 'leaderboard' | 'reveal'

export interface Timer { durationMs: number; endsAt: number | null; remainingMs: number; running: boolean }
export interface GameProgress { found: boolean; attempts: number; passed: boolean; pickDeadline?: number; picked?: boolean }
export interface CurvePoint { epoch: number; trainAcc: number; valAcc: number; trainLoss: number | null; valLoss: number | null }

export interface Me {
  id: string
  name: string
  games: Record<GameKey, GameProgress>
  config: Partial<Config>
  drawerItem: string | null
  finalConfig: Config
  result: null | {
    diverged: boolean
    val: number
    curve: CurvePoint[]
    test?: number
    budgetPenalty?: number
    shiftPenalty?: number
    overfit?: number
  }
}

export interface StateResp { phase: Phase; timer: Timer; serverNow: number; me: Me | null }

export interface BoardRow {
  id: string
  name: string
  joinedAt: number
  found: number
  unlocked: number
  games: Record<GameKey, { found: boolean; attempts: number; passed: boolean; picked: boolean }>
  attemptsUsed: number
  lastActionAt: number
  config: Config | null
  val: number | null
  test: number | null
  budgetPenalty: number
  shiftPenalty: number
  overfit: number
  diverged: boolean
}
export interface BoardResp { phase: Phase; timer: Timer; serverNow: number; players: BoardRow[]; playerCount: number; db?: boolean }

export async function apiGet<T>(action: string, params: Record<string, string> = {}): Promise<T> {
  const q = new URLSearchParams({ action, ...params })
  const r = await fetch(`/api/game?${q}`, { cache: 'no-store' })
  const data = await r.json()
  if (!r.ok) throw new Error(data.error ?? 'เกิดข้อผิดพลาด')
  return data as T
}

// ส่งซ้ำอัตโนมัติถ้าเน็ตหลุด (แต่ไม่ส่งซ้ำถ้าเซิร์ฟเวอร์ตอบ error กลับมา)
export async function apiPost<T>(action: string, body: Record<string, unknown>, retries = 3): Promise<T> {
  let lastErr: unknown
  for (let i = 0; i <= retries; i++) {
    let r: Response
    try {
      r = await fetch(`/api/game?action=${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
    } catch (e) {
      lastErr = e
      await new Promise((res) => setTimeout(res, 600 * (i + 1)))
      continue
    }
    const data = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(data.error ?? 'เกิดข้อผิดพลาด')
    return data as T
  }
  throw lastErr instanceof Error ? new Error('เน็ตหลุด ลองใหม่อีกครั้ง') : new Error('เน็ตหลุด')
}

// ดึงข้อมูลซ้ำทุก ms มิลลิวินาที
export function usePoll<T>(fn: () => Promise<T>, ms: number, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const fnRef = useRef(fn)
  fnRef.current = fn
  const [tick, setTick] = useState(0)
  useEffect(() => {
    let alive = true
    let timer: ReturnType<typeof setTimeout>
    const run = async () => {
      try {
        const d = await fnRef.current()
        if (alive) { setData(d); setError(null) }
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : 'เกิดข้อผิดพลาด')
      }
      if (alive) timer = setTimeout(run, ms)
    }
    run()
    return () => { alive = false; clearTimeout(timer) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ms, tick, ...deps])
  // ตั้งค่าเองหรือสั่งโหลดใหม่ = เริ่มรอบดึงใหม่ และทิ้งคำตอบเก่าที่ยังค้างอยู่
  // (ไม่งั้นคำตอบเก่าที่มาช้าจะทับข้อมูลใหม่ เช่น เด้งกลับไปหน้าตั้งชื่อ)
  const restart = () => setTick((t) => t + 1)
  const set = (d: T) => { setData(d); restart() }
  return { data, error, refresh: restart, setData: set }
}

// นาฬิกาที่เทียบกับเวลาเซิร์ฟเวอร์
export function useNow(serverNow: number | undefined, intervalMs = 250) {
  const offsetRef = useRef(0)
  const seenRef = useRef<number | undefined>(undefined)
  if (serverNow && serverNow !== seenRef.current) {
    seenRef.current = serverNow
    offsetRef.current = serverNow - Date.now()
  }
  const [now, setNow] = useState(() => Date.now() + offsetRef.current)
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now() + offsetRef.current), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}

export function timerLeft(t: Timer | undefined, now: number): number {
  if (!t) return 0
  return t.running && t.endsAt ? Math.max(0, t.endsAt - now) : t.remainingMs
}

export function fmtTime(ms: number) {
  const s = Math.ceil(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export const pct = (x: number | null | undefined) => (x == null ? '–' : `${(x * 100).toFixed(1)}%`)

export function shuffle<T>(arr: T[], seed?: number): T[] {
  const a = [...arr]
  let s = seed ?? Math.floor(Math.random() * 1e9)
  const rand = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296)
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

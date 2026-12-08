// API เดียวของทั้งเกม: /api/game?action=...  (GET = อ่าน, POST = เขียน)
// ไฟล์นี้ตั้งใจให้อยู่ไฟล์เดียว ไม่ import ไฟล์อื่นในโปรเจกต์ เพื่อให้ Vercel build ได้แน่นอน
import { Redis } from '@upstash/redis'

/* ───────────────────────── ค่าคงที่ของเกม ───────────────────────── */

export type Phase = 'lobby' | 'play' | 'training' | 'leaderboard' | 'reveal'
export type ParamKey = 'epochs' | 'lr' | 'optimizer' | 'aug' | 'dropout'
export type GameKey = 'gradient' | 'acronym' | 'classifier' | 'humanai' | 'debug'

const GAME_TO_PARAM: Record<GameKey, ParamKey> = {
  gradient: 'lr',
  acronym: 'optimizer',
  classifier: 'aug',
  humanai: 'dropout',
  debug: 'epochs',
}
const MAX_ATTEMPTS = 5 // โจทย์มีเกมละ 5 ชุด
const PICK_SECONDS = 10 // เวลาตั้งค่าหลังผ่านเกม
const PICK_GRACE_MS = 3000 // เผื่อเน็ตช้า
const GPU_BUDGET_EPOCHS = 30 // 3 ชม. ÷ 6 นาที

const LR_OPTIONS = [1, 0.1, 0.01, 0.001, 0.0001]
const OPT_OPTIONS = ['SGD', 'Adam', 'RMSprop']
const DROPOUT_OPTIONS = [0, 0.2, 0.5, 0.8]

export interface Config {
  epochs: number
  lr: number
  optimizer: string
  aug: boolean
  dropout: number
}
// ค่าเริ่มต้น "พอใช้แต่ไม่ดี" ใช้เมื่อไม่ผ่านเกมหรือตั้งไม่ทัน
const DEFAULT_CONFIG: Config = { epochs: 5, lr: 0.1, optimizer: 'SGD', aug: false, dropout: 0 }

interface GameProgress {
  attempts: number // จำนวนชุดที่ใช้ไปแล้ว
  passed: boolean
  pickDeadline?: number // เวลาสุดท้ายที่ตั้งค่าได้
  picked?: boolean // ตั้งค่าแล้ว (หรือหมดเวลา)
}

interface Player {
  id: string
  name: string
  joinedAt: number
  games: Record<GameKey, GameProgress>
  config: Partial<Config>
  lastActionAt: number
  result?: SimResult
}

interface Timer {
  durationMs: number
  endsAt: number | null // ระหว่างเดิน
  remainingMs: number // ตอนหยุด
  running: boolean
}

interface GameState {
  phase: Phase
  timer: Timer
  revealedAt?: number
}

const INITIAL_STATE: GameState = {
  phase: 'lobby',
  timer: { durationMs: 8 * 60_000, endsAt: null, remainingMs: 8 * 60_000, running: false },
}

/* ───────────────────────── สูตรจำลองการเทรน ─────────────────────────
   ไม่ได้เทรนจริง แต่สร้างผลให้สมจริงตามโจทย์:
   - รูป 5,000 รูป + label ผิด 15%  → overfit ง่าย ต้องมี dropout / augmentation
   - เทรนแต่รูปกลางวัน แต่ test มีกลางคืน/ฝนตก → ไม่เปิด augmentation จะร่วงตอน test
   - งบ GPU 30 epochs → เกินงบโดนหัก 1% ต่อ epoch (เห็นตอนเฉลยเท่านั้น)              */

export interface SimResult {
  config: Config
  diverged: boolean
  val: number
  test: number
  budgetPenalty: number
  shiftPenalty: number
  overfit: number
  curve: { epoch: number; trainAcc: number; valAcc: number; trainLoss: number | null; valLoss: number | null }[]
}

const LR_TABLE: Record<string, Record<string, { s: number; cap: number } | 'diverge'>> = {
  Adam: { '1': 'diverge', '0.1': 'diverge', '0.01': { s: 0.35, cap: 0.88 }, '0.001': { s: 0.25, cap: 1 }, '0.0001': { s: 0.07, cap: 0.97 } },
  RMSprop: { '1': 'diverge', '0.1': 'diverge', '0.01': { s: 0.3, cap: 0.82 }, '0.001': { s: 0.23, cap: 0.98 }, '0.0001': { s: 0.065, cap: 0.96 } },
  SGD: { '1': 'diverge', '0.1': { s: 0.2, cap: 0.95 }, '0.01': { s: 0.08, cap: 0.93 }, '0.001': { s: 0.02, cap: 0.9 }, '0.0001': { s: 0.004, cap: 0.9 } },
}
const DROPOUT_BONUS: Record<string, number> = { '0': 0, '0.2': 0.03, '0.5': 0.06, '0.8': -0.05 }

function jitter(seed: string): number {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  return (((h >>> 0) % 1000) / 1000 - 0.5) * 0.008 // ±0.4%
}
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))
const lossOf = (acc: number) => +(2.3 * Math.pow(1 - acc, 1.3) + 0.05).toFixed(3)

export function simulate(c: Config): SimResult {
  const key = JSON.stringify(c)
  const entry = LR_TABLE[c.optimizer]?.[String(c.lr)] ?? 'diverge'
  const E = c.epochs

  if (entry === 'diverge') {
    const curve = Array.from({ length: E }, (_, i) => ({
      epoch: i + 1,
      trainAcc: +(0.1 + jitter(key + i) * 2).toFixed(4),
      valAcc: +(0.1 + jitter(key + 'v' + i) * 2).toFixed(4),
      trainLoss: i < 2 ? +(2.3 * Math.pow(6, i + 1)).toFixed(1) : null,
      valLoss: i < 2 ? +(2.3 * Math.pow(7, i + 1)).toFixed(1) : null,
    }))
    const val = clamp(0.1 + jitter(key), 0.08, 0.12)
    const budgetPenalty = Math.max(0, E - GPU_BUDGET_EPOCHS) * 0.01
    return { config: c, diverged: true, val, test: clamp(val - budgetPenalty, 0.02, 0.12), budgetPenalty, shiftPenalty: 0, overfit: 0, curve }
  }

  const { s, cap } = entry
  const regSlow = (c.aug ? 0.6 : 1) * (1 - 0.6 * c.dropout)
  const dropCap = c.dropout >= 0.8 ? 0.72 : c.dropout >= 0.5 ? 0.97 : 1
  const ceiling = 0.1 + (0.7 + (c.aug ? 0.08 : 0) + DROPOUT_BONUS[String(c.dropout)] - 0.1) * cap
  const onset = (3 / s) * (c.aug ? 1.8 : 1) * (1 + 1.5 * c.dropout)
  const od = 0.008 * (c.aug ? 0.5 : 1) * (1 - 0.9 * c.dropout)

  const at = (e: number) => {
    const p = 1 - Math.exp(-s * e * regSlow)
    const train = 0.1 + (0.985 * cap * dropCap - 0.1) * p
    const over = od * Math.max(0, e - onset)
    const val = clamp(0.1 + (ceiling - 0.1) * p - over, 0.09, 0.95)
    // ตอน overfit train ยังขึ้นต่อ แต่ val ตก
    const trainAcc = clamp(train + over * 1.5, 0.09, 0.995)
    return { trainAcc, val, over }
  }

  const curve = Array.from({ length: E }, (_, i) => {
    const r = at(i + 1)
    const tAcc = clamp(r.trainAcc + jitter(key + 't' + i), 0.05, 0.995)
    const vAcc = clamp(r.val + jitter(key + 'v' + i), 0.05, 0.95)
    return {
      epoch: i + 1,
      trainAcc: +tAcc.toFixed(4),
      valAcc: +vAcc.toFixed(4),
      trainLoss: lossOf(tAcc),
      valLoss: +(lossOf(vAcc) + r.over * 4).toFixed(3),
    }
  })

  const last = at(E)
  const val = clamp(last.val + jitter(key), 0.05, 0.95)
  const shiftPenalty = c.aug ? 0.02 : 0.11
  const budgetPenalty = Math.max(0, E - GPU_BUDGET_EPOCHS) * 0.01
  const test = clamp(val - shiftPenalty - last.over * 0.5 - budgetPenalty + jitter(key + 'test'), 0.02, 0.95)
  curve[curve.length - 1].valAcc = +val.toFixed(4)
  return { config: c, diverged: false, val, test, budgetPenalty, shiftPenalty, overfit: last.over, curve }
}

/* ───────────────────────── ที่เก็บข้อมูล ───────────────────────── */

const STATE_KEY = 'tym:state'
const PLAYERS_KEY = 'tym:players'

interface Store {
  getState(): Promise<GameState>
  setState(s: GameState): Promise<void>
  getPlayers(): Promise<Player[]>
  getPlayer(id: string): Promise<Player | null>
  setPlayer(p: Player): Promise<void>
  reset(): Promise<void>
}

function makeStore(): Store {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN
  if (url && token) {
    const r = new Redis({ url, token })
    return {
      async getState() { return (await r.get<GameState>(STATE_KEY)) ?? structuredClone(INITIAL_STATE) },
      async setState(s) { await r.set(STATE_KEY, s) },
      async getPlayers() { const all = await r.hgetall<Record<string, Player>>(PLAYERS_KEY); return all ? Object.values(all) : [] },
      async getPlayer(id) { return (await r.hget<Player>(PLAYERS_KEY, id)) ?? null },
      async setPlayer(p) { await r.hset(PLAYERS_KEY, { [p.id]: p }) },
      async reset() { await r.del(STATE_KEY, PLAYERS_KEY) },
    }
  }
  // รันในเครื่องโดยไม่มี Redis: เก็บในหน่วยความจำ (หายเมื่อปิดเซิร์ฟเวอร์)
  const g = globalThis as unknown as { __tymMem?: { state: GameState; players: Map<string, Player> } }
  g.__tymMem ??= { state: structuredClone(INITIAL_STATE), players: new Map() }
  const mem = g.__tymMem
  return {
    async getState() { return structuredClone(mem.state) },
    async setState(s) { mem.state = structuredClone(s) },
    async getPlayers() { return [...mem.players.values()].map((p) => structuredClone(p)) },
    async getPlayer(id) { const p = mem.players.get(id); return p ? structuredClone(p) : null },
    async setPlayer(p) { mem.players.set(p.id, structuredClone(p)) },
    async reset() { mem.state = structuredClone(INITIAL_STATE); mem.players.clear() },
  }
}

/* ───────────────────────── ตรรกะเกม ───────────────────────── */

function fullConfig(p: Player): Config {
  return { ...DEFAULT_CONFIG, ...p.config }
}

function timerRemaining(t: Timer, now: number): number {
  return t.running && t.endsAt ? Math.max(0, t.endsAt - now) : t.remainingMs
}

// ปิดช่วงเล่น: ล็อกทุกคน แล้วคำนวณผลเทรน
async function finishPlay(store: Store, state: GameState) {
  state.phase = 'training'
  state.timer = { ...state.timer, running: false, endsAt: null, remainingMs: 0 }
  await store.setState(state)
  for (const p of await store.getPlayers()) {
    p.result = simulate(fullConfig(p))
    await store.setPlayer(p)
  }
}

// ถ้าเวลาหมดระหว่างช่วงเล่น ให้ล็อกอัตโนมัติ (เช็กทุกครั้งที่มีคนเรียก API)
async function loadState(store: Store, now: number): Promise<GameState> {
  const state = await store.getState()
  if (state.phase === 'play' && state.timer.running && state.timer.endsAt && now >= state.timer.endsAt) {
    await finishPlay(store, state)
  }
  return state
}

const phaseOrder: Phase[] = ['lobby', 'play', 'training', 'leaderboard', 'reveal']
const atLeast = (p: Phase, q: Phase) => phaseOrder.indexOf(p) >= phaseOrder.indexOf(q)

function newPlayer(name: string, now: number): Player {
  const games = {} as Record<GameKey, GameProgress>
  for (const k of Object.keys(GAME_TO_PARAM) as GameKey[]) games[k] = { attempts: 0, passed: false }
  return { id: crypto.randomUUID(), name, joinedAt: now, games, config: {}, lastActionAt: now }
}

function attemptsUsed(p: Player) {
  return Object.values(p.games).reduce((a, g) => a + g.attempts, 0)
}

// ข้อมูลที่น้องเห็นของตัวเอง (ไม่ส่ง test ออกไปก่อนเฉลย)
function playerView(p: Player, phase: Phase) {
  const r = p.result
  return {
    id: p.id,
    name: p.name,
    games: p.games,
    config: p.config,
    finalConfig: fullConfig(p),
    result: r && atLeast(phase, 'training')
      ? { diverged: r.diverged, val: r.val, curve: r.curve, ...(phase === 'reveal' ? { test: r.test, budgetPenalty: r.budgetPenalty, shiftPenalty: r.shiftPenalty, overfit: r.overfit } : {}) }
      : null,
  }
}

function boardView(players: Player[], phase: Phase) {
  const rows = players.map((p) => ({
    id: p.id,
    name: p.name,
    joinedAt: p.joinedAt,
    unlocked: Object.values(p.games).filter((g) => g.passed).length,
    games: Object.fromEntries(Object.entries(p.games).map(([k, g]) => [k, { attempts: g.attempts, passed: g.passed, picked: !!g.picked }])),
    attemptsUsed: attemptsUsed(p),
    lastActionAt: p.lastActionAt,
    config: atLeast(phase, 'training') ? fullConfig(p) : null,
    val: atLeast(phase, 'training') ? p.result?.val ?? null : null,
    test: phase === 'reveal' ? p.result?.test ?? null : null,
    budgetPenalty: phase === 'reveal' ? p.result?.budgetPenalty ?? 0 : 0,
    shiftPenalty: phase === 'reveal' ? p.result?.shiftPenalty ?? 0 : 0,
    overfit: phase === 'reveal' ? p.result?.overfit ?? 0 : 0,
    diverged: atLeast(phase, 'training') ? p.result?.diverged ?? false : false,
  }))
  return rows.sort((a, b) => a.joinedAt - b.joinedAt)
}

/* ───────────────────────── handler ───────────────────────── */

interface Req { method?: string; query: Record<string, string | string[] | undefined>; body?: Record<string, unknown> }
interface Res { status(code: number): Res; json(data: unknown): void; setHeader?(k: string, v: string): void }

const bad = (res: Res, msg: string, code = 400) => res.status(code).json({ error: msg })

export default async function handler(req: Req, res: Res) {
  res.setHeader?.('Cache-Control', 'no-store')
  const store = makeStore()
  const now = Date.now()
  const action = String(req.query.action ?? '')
  const body = (req.body ?? {}) as Record<string, unknown>

  try {
    const state = await loadState(store, now)
    const common = { phase: state.phase, timer: { ...state.timer, remainingMs: timerRemaining(state.timer, now) }, serverNow: now }

    /* ── อ่าน ── */
    if (action === 'state') {
      const pid = String(req.query.pid ?? '')
      const p = pid ? await store.getPlayer(pid) : null
      return res.status(200).json({ ...common, me: p ? playerView(p, state.phase) : null })
    }
    if (action === 'board') {
      const players = await store.getPlayers()
      return res.status(200).json({ ...common, players: boardView(players, state.phase), playerCount: players.length })
    }

    /* ── น้องเข้าเกม ── */
    if (action === 'join') {
      const name = String(body.name ?? '').trim().slice(0, 20)
      if (!name) return bad(res, 'กรุณาใส่ชื่อเล่น')
      if (atLeast(state.phase, 'training')) return bad(res, 'เกมรอบนี้ปิดรับแล้ว')
      const players = await store.getPlayers()
      if (players.some((p) => p.name.toLowerCase() === name.toLowerCase())) return bad(res, 'ชื่อนี้มีคนใช้แล้ว ลองชื่ออื่นนะ')
      const p = newPlayer(name, now)
      await store.setPlayer(p)
      return res.status(200).json({ pid: p.id })
    }

    // ทุก action ต่อจากนี้ของน้องต้องมี pid
    if (['start', 'result', 'pick'].includes(action)) {
      const p = await store.getPlayer(String(body.pid ?? ''))
      if (!p) return bad(res, 'ไม่พบผู้เล่น', 404)
      if (state.phase !== 'play') return bad(res, 'ตอนนี้ยังไม่ใช่ช่วงเล่น', 409)
      const game = String(body.game ?? '') as GameKey
      const g = p.games[game]
      if (!g) return bad(res, 'ไม่รู้จักเกมนี้')

      if (action === 'start') {
        // เริ่มชุดโจทย์ใหม่ (รีเฟรชกลางเกมก็นับว่าใช้ชุดไปแล้ว)
        if (g.passed) return bad(res, 'ผ่านเกมนี้แล้ว', 409)
        if (g.attempts >= MAX_ATTEMPTS) return bad(res, 'ใช้โจทย์ครบ 5 ชุดแล้ว', 409)
        g.attempts += 1
        p.lastActionAt = now
        await store.setPlayer(p)
        return res.status(200).json({ setIndex: g.attempts - 1, me: playerView(p, state.phase) })
      }

      if (action === 'result') {
        if (g.passed) return bad(res, 'ผ่านเกมนี้แล้ว', 409)
        if (g.attempts === 0) return bad(res, 'ยังไม่ได้เริ่มเกม', 409)
        if (body.passed === true) {
          g.passed = true
          g.pickDeadline = now + PICK_SECONDS * 1000
        }
        p.lastActionAt = now
        await store.setPlayer(p)
        return res.status(200).json({ me: playerView(p, state.phase), pickDeadline: g.pickDeadline ?? null })
      }

      if (action === 'pick') {
        if (!g.passed) return bad(res, 'ต้องผ่านเกมก่อนถึงจะตั้งค่าได้', 403)
        if (g.picked) return bad(res, 'ตั้งค่านี้ไปแล้ว', 409)
        const param = GAME_TO_PARAM[game]
        g.picked = true
        p.lastActionAt = now
        if (body.timeout === true || !g.pickDeadline || now > g.pickDeadline + PICK_GRACE_MS) {
          await store.setPlayer(p)
          return res.status(200).json({ me: playerView(p, state.phase), timeout: true })
        }
        const v = body.value
        let ok = false
        if (param === 'epochs' && typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 50) { p.config.epochs = v; ok = true }
        if (param === 'lr' && typeof v === 'number' && LR_OPTIONS.includes(v)) { p.config.lr = v; ok = true }
        if (param === 'optimizer' && typeof v === 'string' && OPT_OPTIONS.includes(v)) { p.config.optimizer = v; ok = true }
        if (param === 'aug' && typeof v === 'boolean') { p.config.aug = v; ok = true }
        if (param === 'dropout' && typeof v === 'number' && DROPOUT_OPTIONS.includes(v)) { p.config.dropout = v; ok = true }
        if (!ok) { g.picked = false; return bad(res, 'ค่าที่เลือกไม่ถูกต้อง') }
        await store.setPlayer(p)
        return res.status(200).json({ me: playerView(p, state.phase), timeout: false })
      }
    }

    /* ── พี่คุมเกม ── */
    if (action === 'admin') {
      const pin = process.env.ADMIN_PIN || '1234'
      if (String(body.pin ?? '') !== pin) return bad(res, 'PIN ไม่ถูกต้อง', 401)
      const cmd = String(body.cmd ?? '')
      const t = state.timer

      switch (cmd) {
        case 'check':
          break
        case 'setMinutes': {
          const m = Number(body.minutes)
          if (!(m > 0 && m <= 120)) return bad(res, 'ใส่นาทีระหว่าง 1–120')
          t.durationMs = Math.round(m * 60_000)
          if (t.running && t.endsAt) t.endsAt = now + t.durationMs
          else t.remainingMs = t.durationMs
          break
        }
        case 'start': // เริ่มช่วงเล่น หรือเดินเวลาต่อ
          if (state.phase === 'lobby') state.phase = 'play'
          if (state.phase !== 'play') return bad(res, 'เริ่มเวลาได้เฉพาะช่วงเล่น', 409)
          if (!t.running) { t.endsAt = now + (t.remainingMs > 0 ? t.remainingMs : t.durationMs); t.running = true }
          break
        case 'pause':
          if (t.running && t.endsAt) { t.remainingMs = Math.max(0, t.endsAt - now); t.endsAt = null; t.running = false }
          break
        case 'addMinute':
          if (t.running && t.endsAt) t.endsAt += 60_000
          else t.remainingMs += 60_000
          break
        case 'endPlay':
          if (state.phase !== 'play') return bad(res, 'ไม่ได้อยู่ในช่วงเล่น', 409)
          await finishPlay(store, state)
          return res.status(200).json({ ok: true })
        case 'leaderboard':
          if (state.phase !== 'training') return bad(res, 'ต้องจบช่วงเทรนก่อน', 409)
          state.phase = 'leaderboard'
          break
        case 'reveal':
          if (state.phase !== 'leaderboard') return bad(res, 'ต้องเปิด Leaderboard ก่อน', 409)
          state.phase = 'reveal'
          state.revealedAt = now
          break
        case 'reset':
          await store.reset()
          return res.status(200).json({ ok: true })
        default:
          return bad(res, 'ไม่รู้จักคำสั่ง')
      }
      await store.setState(state)
      return res.status(200).json({ ok: true })
    }

    return bad(res, 'ไม่รู้จัก action', 404)
  } catch (e) {
    console.error(e)
    return bad(res, 'เซิร์ฟเวอร์มีปัญหา ลองใหม่อีกครั้ง', 500)
  }
}

// API เดียวของทั้งเกม: /api/game?action=...  (GET = อ่าน, POST = เขียน)
// ไฟล์นี้ตั้งใจให้อยู่ไฟล์เดียว ไม่ import ไฟล์อื่นในโปรเจกต์ เพื่อให้ Vercel build ได้แน่นอน
import postgres from 'postgres'

/* ───────────────────────── ฐาน QR (แก้ได้) ─────────────────────────
   แต่ละฐานมี QR ของตัวเอง → สแกนแล้วเปิดหน้า /station/<slug> ที่โชว์รหัส 4 หลัก
   น้องเอารหัสไปใส่ในเกมเพื่อปลดล็อกมินิเกมนั้น
   - slug: ส่วนท้ายของลิงก์ใน QR (ตั้งให้เดายาก)
   - code: รหัส 4 หลัก (ห้ามซ้ำกัน)                                                   */
const STATIONS: { game: GameKey; slug: string; code: string }[] = [
  { game: 'debug', slug: 'q8v2kd', code: '3092' },
  { game: 'blur', slug: 'm4tz7x', code: '1964' },
  { game: 'photo', slug: 'w9cn3p', code: '4821' },
  { game: 'memory', slug: 'h2rj6e', code: '5287' },
  { game: 'drawer', slug: 'y7bf5s', code: '7350' },
]

/* ภารกิจที่พี่สตาฟเป็นคนให้รหัส (น้องทำภารกิจเสร็จ → พี่สตาฟดู → บอกรหัสนี้) */
const TASK_CODES: Partial<Record<GameKey, string>> = {
  photo: '2580', // ถ่ายรูปกับพี่ peeranatz
  drawer: '6143', // หาของในลิ้นชักเจอ
}

/* ของในลิ้นชัก: แต่ละคนได้ไม่ซ้ำกัน (ถ้าคนเยอะกว่าของ ระบบจะวนให้ซ้ำน้อยที่สุด) */
export const DRAWER_ITEMS = [
  'แมวดำ', 'คีม', 'ถ่าน', 'ส้อม', 'สายชาร์จ USB-C', 'ไขควงสีเหลือง',
  'ดินสอสีแดง', 'พี่วิน', 'ยางลบ', 'รีโมทแอร์', 'หนังยาง', 'แมวน้ำ',
]

// รหัสนักศึกษาที่เข้าเล่นได้ (รายชื่อโครงการรับน้อง AI FIRST MEET) น้องล็อกอินด้วยรหัสนักศึกษาอย่างเดียว แล้วตั้งชื่อเล่นเอง
// แอดมินล็อกอินด้วย admin และรหัส = ADMIN_PIN (ค่าเริ่มต้น chokun02)
const YEAR1_IDS = [ // ชั้นปีที่ 1 (36 คน)
  '6910110036', '6910110072', '6910110110', '6910110138', '6910110151', '6910110154',
  '6910110186', '6910110193', '6910110214', '6910110283', '6910110285', '6910110287',
  '6910110299', '6910110302', '6910110324', '6910110346', '6910110369', '6910110372',
  '6910110384', '6910110404', '6910110420', '6910110437', '6910110476', '6910110483',
  '6910110498', '6910110516', '6910110543', '6910110567', '6910110587', '6910110679',
  '6910110701', '6910110709', '6910110721', '6910110777', '6910110782', '6910110795',
]
const YEAR2_IDS = [ // ชั้นปีที่ 2 (34 คน)
  '6810110005', '6810110013', '6810110038', '6810110055', '6810110066', '6810110096',
  '6810110097', '6810110102', '6810110109', '6810110111', '6810110141', '6810110163',
  '6810110179', '6810110203', '6810110223', '6810110230', '6810110242', '6810110296',
  '6810110321', '6810110324', '6810110354', '6810110396', '6810110421', '6810110433',
  '6810110448', '6810110557', '6810110566', '6810110594', '6810110603', '6810110638',
  '6810110664', '6810110709', '6810110717', '6810110755',
]
const YEAR3_IDS = [ // ชั้นปีที่ 3 (32 คน)
  '6710110028', '6710110030', '6710110033', '6710110049', '6710110055', '6710110075',
  '6710110084', '6710110138', '6710110153', '6710110196', '6710110206', '6710110289',
  '6710110294', '6710110295', '6710110306', '6710110312', '6710110373', '6710110383',
  '6710110417', '6710110435', '6710110478', '6710110494', '6710110520', '6710110528',
  '6710110529', '6710110575', '6710110580', '6710110589', '6710110650', '6710110659',
  '6710110666', '6710110686',
]
export const STUDENT_IDS: string[] = [...new Set([...YEAR1_IDS, ...YEAR2_IDS, ...YEAR3_IDS])]
const ADMIN_USER = 'admin'
const adminPin = () => process.env.ADMIN_PIN || 'chokun02'
// หมดเวลาแล้วโชว์กราฟเทรนกี่วินาที ก่อนขึ้น Leaderboard เอง
const TRAINING_SHOW_MS = 12_000

/* ───────────────────────── ค่าคงที่ของเกม ───────────────────────── */

export type Phase = 'lobby' | 'play' | 'training' | 'leaderboard' | 'reveal'
export type ParamKey = 'epochs' | 'lr' | 'optimizer' | 'aug' | 'dropout'
export type GameKey = 'debug' | 'blur' | 'photo' | 'memory' | 'drawer'

const GAME_TO_PARAM: Record<GameKey, ParamKey> = {
  debug: 'epochs',
  blur: 'aug',
  photo: 'lr',
  memory: 'dropout',
  drawer: 'optimizer',
}
const GAME_NAME: Record<GameKey, string> = {
  debug: 'Debug Me',
  blur: 'Blurry Vision',
  photo: 'Photo Mission',
  memory: 'Neuron Memory',
  drawer: 'Drawer Hunt',
}
const PICK_SECONDS = 10 // เวลาตั้งค่าหลังผ่านเกม
const PICK_GRACE_MS = 3000 // เผื่อเน็ตช้า
const MAX_WRONG_CODES = 30 // กันการสุ่มรหัส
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
  found: boolean // ใส่รหัสฐานแล้ว
  attempts: number // จำนวนรอบที่เล่น
  passed: boolean
  pickDeadline?: number
  picked?: boolean
}

interface Player {
  id: string
  name: string
  joinedAt: number
  account?: string
  games: Record<GameKey, GameProgress>
  config: Partial<Config>
  wrongCodes: number
  drawerItem?: number // ของที่ต้องหาในลิ้นชัก
  lastActionAt: number
  result?: SimResult
}

interface Timer {
  durationMs: number
  endsAt: number | null
  remainingMs: number
  running: boolean
}

interface GameState {
  phase: Phase
  timer: Timer
  revealedAt?: number
  trainingAt?: number
}

const INITIAL_STATE: GameState = {
  phase: 'lobby',
  timer: { durationMs: 10 * 60_000, endsAt: null, remainingMs: 10 * 60_000, running: false },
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

/* ───────────────────────── ที่เก็บข้อมูล (Supabase Postgres) ───────────────────────── */

interface Store {
  getState(): Promise<GameState>
  setState(s: GameState): Promise<void>
  getPlayers(): Promise<Player[]>
  getPlayer(id: string): Promise<Player | null>
  setPlayer(p: Player): Promise<void>
  reset(): Promise<void>
  kvGet<T>(k: string): Promise<T | null>
  kvPut(k: string, v: unknown): Promise<void>
  kvList<T>(prefix: string): Promise<T[]>
  kvDelPrefix(prefix: string): Promise<void>
}

type Sql = ReturnType<typeof postgres>
const g = globalThis as unknown as {
  __tymSql?: Sql
  __tymReady?: Promise<unknown>
  __tymMem?: { state: GameState; players: Map<string, Player>; kv: Map<string, unknown> }
}

// Vercel + Supabase ใส่ POSTGRES_URL ให้เอง; ตัด query string ทิ้ง (มีค่าที่ postgres.js ไม่รู้จัก)
function dbUrl(): string | null {
  const raw = process.env.POSTGRES_URL || process.env.DATABASE_URL || process.env.SUPABASE_DB_URL
  if (!raw) return null
  const u = new URL(raw)
  u.search = ''
  return u.toString()
}

function makeStore(): Store {
  const url = dbUrl()
  if (url) {
    g.__tymSql ??= postgres(url, { ssl: url.includes('localhost') || url.includes('127.0.0.1') ? false : 'require', prepare: false, max: 3, idle_timeout: 20 })
    const sql = g.__tymSql
    // สร้างตารางเองครั้งแรก และเปิด RLS กันไม่ให้ใครอ่านผ่าน Supabase API ได้
    g.__tymReady ??= sql`create table if not exists tym_kv (k text primary key, v jsonb not null, updated_at timestamptz not null default now())`
      .then(() => sql`alter table tym_kv enable row level security`)
      .catch((e) => { g.__tymReady = undefined; throw e })
    const ready = () => g.__tymReady!
    const put = async (k: string, v: unknown) => {
      await ready()
      await sql`insert into tym_kv (k, v, updated_at) values (${k}, ${sql.json(v as never)}, now())
                on conflict (k) do update set v = excluded.v, updated_at = now()`
    }
    return {
      async getState() {
        await ready()
        const rows = await sql<{ v: GameState }[]>`select v from tym_kv where k = 'state'`
        return rows[0]?.v ?? structuredClone(INITIAL_STATE)
      },
      async setState(s) { await put('state', s) },
      async getPlayers() {
        await ready()
        const rows = await sql<{ v: Player }[]>`select v from tym_kv where k like 'player:%'`
        return rows.map((r) => r.v)
      },
      async getPlayer(id) {
        await ready()
        const rows = await sql<{ v: Player }[]>`select v from tym_kv where k = ${'player:' + id}`
        return rows[0]?.v ?? null
      },
      async setPlayer(p) { await put('player:' + p.id, p) },
      async reset() { await ready(); await sql`delete from tym_kv where k = 'state' or k like 'player:%'` },
      async kvGet<T>(k: string) {
        await ready()
        const rows = await sql<{ v: T }[]>`select v from tym_kv where k = ${k}`
        return rows[0]?.v ?? null
      },
      async kvPut(k, v) { await put(k, v) },
      async kvList<T>(prefix: string) {
        await ready()
        const rows = await sql<{ v: T }[]>`select v from tym_kv where k like ${prefix + '%'}`
        return rows.map((r) => r.v)
      },
      async kvDelPrefix(prefix) { await ready(); await sql`delete from tym_kv where k like ${prefix + '%'}` },
    }
  }
  // รันในเครื่องโดยไม่มีฐานข้อมูล: เก็บในหน่วยความจำ (หายเมื่อปิดเซิร์ฟเวอร์)
  g.__tymMem ??= { state: structuredClone(INITIAL_STATE), players: new Map(), kv: new Map() }
  g.__tymMem.kv ??= new Map()
  const mem = g.__tymMem
  return {
    async getState() { return structuredClone(mem.state) },
    async setState(s) { mem.state = structuredClone(s) },
    async getPlayers() { return [...mem.players.values()].map((p) => structuredClone(p)) },
    async getPlayer(id) { const p = mem.players.get(id); return p ? structuredClone(p) : null },
    async setPlayer(p) { mem.players.set(p.id, structuredClone(p)) },
    async reset() { mem.state = structuredClone(INITIAL_STATE); mem.players.clear() },
    async kvGet<T>(k: string) { const v = mem.kv.get(k); return v === undefined ? null : (structuredClone(v) as T) },
    async kvPut(k, v) { mem.kv.set(k, structuredClone(v)) },
    async kvList<T>(prefix: string) { return [...mem.kv.entries()].filter(([k]) => k.startsWith(prefix)).map(([, v]) => structuredClone(v) as T) },
    async kvDelPrefix(prefix) { for (const k of [...mem.kv.keys()]) if (k.startsWith(prefix)) mem.kv.delete(k) },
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
  state.trainingAt = Date.now()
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
  if (state.phase === 'training' && now >= (state.trainingAt ?? 0) + TRAINING_SHOW_MS) {
    state.phase = 'leaderboard'
    await store.setState(state)
  }
  return state
}

const phaseOrder: Phase[] = ['lobby', 'play', 'training', 'leaderboard', 'reveal']
const atLeast = (p: Phase, q: Phase) => phaseOrder.indexOf(p) >= phaseOrder.indexOf(q)

function newPlayer(name: string, now: number, account?: string): Player {
  const games = {} as Record<GameKey, GameProgress>
  for (const k of Object.keys(GAME_TO_PARAM) as GameKey[]) games[k] = { found: false, attempts: 0, passed: false }
  return { id: crypto.randomUUID(), name, account, joinedAt: now, games, config: {}, wrongCodes: 0, lastActionAt: now }
}

function attemptsUsed(p: Player) {
  return Object.values(p.games).reduce((a, x) => a + x.attempts, 0)
}

// ข้อมูลที่น้องเห็นของตัวเอง (ไม่ส่ง test ออกไปก่อนเฉลย)
function playerView(p: Player, phase: Phase) {
  const r = p.result
  return {
    id: p.id,
    name: p.name,
    games: p.games,
    config: p.config,
    drawerItem: p.drawerItem !== undefined ? DRAWER_ITEMS[p.drawerItem] : null,
    finalConfig: fullConfig(p),
    result: r && atLeast(phase, 'training')
      ? { diverged: r.diverged, val: r.val, curve: r.curve, ...(phase === 'reveal' ? { test: r.test, budgetPenalty: r.budgetPenalty, shiftPenalty: r.shiftPenalty, overfit: r.overfit } : {}) }
      : null,
  }
}

function boardView(players: Player[], phase: Phase) {
  const rows = players.map((p) => ({
    id: p.id,
    name: p.name || `(${p.account ?? 'ไม่มีชื่อ'})`,
    joinedAt: p.joinedAt,
    found: Object.values(p.games).filter((x) => x.found).length,
    unlocked: Object.values(p.games).filter((x) => x.passed).length,
    games: Object.fromEntries(Object.entries(p.games).map(([k, x]) => [k, { found: x.found, attempts: x.attempts, passed: x.passed, picked: !!x.picked }])),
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

/* ───────────────────────── เกมที่ 2: Encoder–Decoder (หาคู่) ───────────────────────── */

// รหัสเข้าเกม (หน้าแรกของเว็บ)
const GAME_CODES: Record<string, 'train' | 'pair'> = { '6710110589': 'train', '6710110055': 'pair' }

// ประเภทรูป: ผู้ส่งสาร (enc) ได้รูป (ไอคอน) ส่วนผู้รับสาร (dec) ได้ feature ของรูปนั้น
export const PAIR_CATS: { key: string; name: string; features: string[] }[] = [
  { key: 'airplane', name: 'เครื่องบิน', features: ['บินได้', 'มีปีกแต่ไม่มีขน', 'ตอนขึ้นเสียงดังมาก'] },
  { key: 'car', name: 'รถยนต์', features: ['มี 4 ล้อ', 'เล็กกว่ารถบรรทุก', 'ขับไปเที่ยวกับครอบครัว'] },
  { key: 'bird', name: 'นก', features: ['บินได้', 'มีขน', 'ออกลูกเป็นไข่'] },
  { key: 'cat', name: 'แมว', features: ['มีขนนุ่ม', 'ชอบนอนกลางวัน', 'ลับเล็บกับโซฟา'] },
  { key: 'dog', name: 'หมา', features: ['มีขน', 'เฝ้าบ้าน', 'ดีใจแล้วกระดิกหาง'] },
  { key: 'ship', name: 'เรือ', features: ['ลอยน้ำ', 'ตัวใหญ่มาก', 'มีสมอ'] },
  { key: 'truck', name: 'รถบรรทุก', features: ['มีหลายล้อ', 'ขนของหนัก', 'คันใหญ่กว่ารถเก๋ง'] },
  { key: 'rabbit', name: 'กระต่าย', features: ['หูยาว', 'เคลื่อนที่แบบกระโดด', 'ชอบกินผัก'] },
  { key: 'squirrel', name: 'กระรอก', features: ['หางฟู', 'ปีนต้นไม้เก่ง', 'ชอบกินถั่ว'] },
  { key: 'turtle', name: 'เต่า', features: ['มีกระดอง', 'เดินช้า', 'อายุยืนมาก'] },
]
const PAIR_ADMIN = 'admin' // พี่แอดมินเป็นคู่ให้ เมื่อคนเป็นเลขคี่
const PAIR_ADMIN_NAME = 'พี่แอดมิน'

interface PairState {
  revealed: boolean
  adminCard?: { role: 'enc' | 'dec'; cat: string; partner: string }
  round?: number // รอบที่เท่าไหร่ (เริ่ม 1)
  startedAt?: number // เวลาที่สุ่มคู่รอบนี้ (ไว้นับว่าเริ่มไปแล้วกี่นาที)
  revealAt?: number // พี่กดเฉลยแล้ว: เฉลยจริงตอนเวลานี้ (นับถอยหลัง)
}
const REVEAL_COUNTDOWN_MS = 5_000
interface PairPlayer {
  id: string
  account: string
  name: string
  joinedAt: number
  pairId?: string
  partner?: string // id ของคู่ หรือ 'admin'
  role?: 'enc' | 'dec'
  cat?: string
  pick?: string
  pickedAt?: number
  out?: boolean // ทายผิดในรอบก่อน = ตกรอบ ไม่ได้เล่นรอบต่อไป
}

const shuffleArr = <T,>(a: T[]) => {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] }
  return b
}
const pName = (players: PairPlayer[], id?: string) => (id === PAIR_ADMIN ? PAIR_ADMIN_NAME : players.find((p) => p.id === id)?.name ?? null)

function pairMeView(p: PairPlayer, players: PairPlayer[], st: PairState) {
  const cat = PAIR_CATS.find((c) => c.key === p.cat)
  return {
    id: p.id,
    name: p.name,
    out: !!p.out,
    paired: !!p.partner,
    role: p.role ?? null,
    // ผู้ส่งสารเห็นแค่รูป ผู้รับสารเห็นแค่ feature
    cat: p.role === 'enc' ? p.cat ?? null : null,
    features: p.role === 'dec' ? cat?.features ?? null : null,
    pick: p.pick ?? null,
    pickName: pName(players, p.pick),
    result: st.revealed && p.partner
      ? {
          correct: p.pick === p.partner,
          partnerName: pName(players, p.partner),
          partnerRole: p.role === 'enc' ? 'dec' : 'enc',
          // คู่ของน้องเลือกน้องถูกไหม (พี่แอดมินถือว่าเลือกถูกเสมอ)
          partnerPickedMe: p.partner === PAIR_ADMIN ? true : players.find((q) => q.id === p.partner)?.pick === p.id,
          cat: p.cat,
          catName: cat?.name ?? '',
          features: cat?.features ?? [],
        }
      : null,
  }
}

async function handlePair(action: string, body: Record<string, unknown>, query: Record<string, unknown>, res: Res, store: Store, now: number): Promise<boolean> {
  const st = (await store.kvGet<PairState>('pair:state')) ?? { revealed: false }
  // นับถอยหลังครบแล้ว = เฉลยจริง
  if (st.revealAt && !st.revealed && now >= st.revealAt) {
    st.revealed = true
    await store.kvPut('pair:state', st)
  }
  const timing = { round: st.round ?? 1, startedAt: st.startedAt ?? null, revealAt: st.revealAt ?? null, serverNow: now }
  const players = (await store.kvList<PairPlayer>('pp:')).sort((a, b) => a.joinedAt - b.joinedAt)
  const save = (p: PairPlayer) => store.kvPut('pp:' + p.id, p)
  const named = players.filter((p) => p.name)

  if (action === 'pstate') {
    const me = players.find((p) => p.id === String(query.pid ?? ''))
    // เลือกได้เฉพาะคนที่มีคู่ในรอบนี้ (มีรหัสนักศึกษาต่อท้าย กันชื่อซ้ำหรือชื่อแปลก)
    const options = named.filter((p) => p.id !== me?.id && p.partner).map((p) => ({ id: p.id, name: p.name, sid: p.account }))
    if (st.adminCard) options.push({ id: PAIR_ADMIN, name: PAIR_ADMIN_NAME, sid: '' })
    res.status(200).json({ ...timing, revealed: st.revealed, me: me ? pairMeView(me, players, st) : null, options })
    return true
  }

  if (action === 'pboard') {
    const pairs = st.revealed ? buildPairs(players, st) : []
    res.status(200).json({
      ...timing,
      revealed: st.revealed,
      players: named.map((p) => ({ id: p.id, name: p.name, sid: p.account, paired: !!p.partner, picked: !!p.pick, out: !!p.out })),
      waiting: players.filter((p) => !p.name).length,
      unnamed: players.filter((p) => !p.name).map((p) => ({ id: p.id, sid: p.account })),
      pairs,
    })
    return true
  }

  if (action === 'psetName') {
    const p = players.find((q) => q.id === String(body.pid ?? ''))
    if (!p) { bad(res, 'ไม่พบผู้เล่น', 404); return true }
    const name = String(body.name ?? '').trim().slice(0, 20)
    if (!name) { bad(res, 'กรุณาใส่ชื่อเล่น'); return true }
    if (name === PAIR_ADMIN_NAME || players.some((q) => q.id !== p.id && q.name.toLowerCase() === name.toLowerCase())) { bad(res, 'ชื่อนี้มีคนใช้แล้ว ลองชื่ออื่นนะ'); return true }
    p.name = name
    await save(p)
    res.status(200).json({ ok: true })
    return true
  }

  if (action === 'ppick') {
    const p = players.find((q) => q.id === String(body.pid ?? ''))
    if (!p) { bad(res, 'ไม่พบผู้เล่น', 404); return true }
    if (st.revealed || st.revealAt) { bad(res, 'พี่กดเฉลยแล้ว เลือกไม่ได้', 409); return true }
    if (p.out) { bad(res, 'ตกรอบแล้ว รอดูเพื่อนนะ', 409); return true }
    if (!p.partner) { bad(res, 'ยังไม่ได้สุ่มคู่ รอพี่ก่อนนะ', 409); return true }
    if (p.pick) { bad(res, 'เลือกไปแล้ว เลือกได้ครั้งเดียว', 409); return true }
    const target = String(body.target ?? '')
    if (target === p.id || (target === PAIR_ADMIN ? !st.adminCard : !named.some((q) => q.id === target && q.partner))) { bad(res, 'เลือกคนนี้ไม่ได้'); return true }
    p.pick = target
    p.pickedAt = now
    await save(p)
    res.status(200).json({ ok: true })
    return true
  }

  if (action === 'admin' && String(body.cmd ?? '').startsWith('pair')) {
    if (String(body.pin ?? '') !== adminPin()) { bad(res, 'รหัสแอดมินไม่ถูกต้อง', 401); return true }
    const cmd = String(body.cmd)
    if (cmd === 'pairShuffle') {
      if (st.revealed || st.revealAt) { bad(res, 'เฉลยรอบนี้แล้ว กด "เริ่มรอบต่อไป" ก่อน', 409); return true }
      const free = shuffleArr(named.filter((p) => !p.partner && !p.out))
      if (free.length === 0) { bad(res, 'ไม่มีใครรอจับคู่', 409); return true }
      if (free.length % 2 === 1) { bad(res, `คนรอจับคู่มี ${free.length} คน เป็นเลขคี่ ต้องเป็นเลขคู่ เตะคนที่ค้างออก หรือรอเพื่อนอีก 1 คน`, 409); return true }
      const used = new Set(players.map((p) => p.cat).filter(Boolean) as string[])
      if (st.adminCard) used.add(st.adminCard.cat)
      const nextCat = () => {
        const fresh = PAIR_CATS.filter((c) => !used.has(c.key))
        const c = (fresh.length ? shuffleArr(fresh) : shuffleArr(PAIR_CATS))[0]
        used.add(c.key)
        return c.key
      }
      let made = 0
      while (free.length >= 2) {
        const a = free.pop()!, b = free.pop()!
        const cat = nextCat()
        const pairId = crypto.randomUUID()
        const encFirst = Math.random() < 0.5
        Object.assign(a, { pairId, partner: b.id, role: encFirst ? 'enc' : 'dec', cat })
        Object.assign(b, { pairId, partner: a.id, role: encFirst ? 'dec' : 'enc', cat })
        await save(a); await save(b)
        made++
      }
      // เริ่มจับเวลาตอนสุ่มคู่ครั้งแรกของรอบ
      if (made > 0 && !st.startedAt) { st.startedAt = now; await store.kvPut('pair:state', st) }
      res.status(200).json({ ok: true, made, left: free.length })
      return true
    }
    if (cmd === 'pairAdminCard') {
      const c = st.adminCard
      const cat = c && PAIR_CATS.find((x) => x.key === c.cat)
      res.status(200).json({ card: c && cat ? { role: c.role, cat: c.role === 'enc' ? cat.key : null, features: c.role === 'dec' ? cat.features : null } : null })
      return true
    }
    if (cmd === 'pairReveal') {
      if (!players.some((p) => p.partner)) { bad(res, 'ยังไม่ได้สุ่มคู่', 409); return true }
      if (!st.revealAt) { st.revealAt = now + REVEAL_COUNTDOWN_MS; await store.kvPut('pair:state', st) }
      res.status(200).json({ ok: true, revealAt: st.revealAt })
      return true
    }
    if (cmd === 'pairNext') { // รอบต่อไป: คนที่ทายถูกได้เล่นต่อ คนที่ทายผิดตกรอบ
      if (!st.revealed) { bad(res, 'ต้องเฉลยรอบนี้ก่อน', 409); return true }
      let stay = 0, outNow = 0
      for (const p of players) {
        if (p.partner) {
          if (p.pick === p.partner) stay++
          else { p.out = true; outNow++ }
        }
        delete p.pairId; delete p.partner; delete p.role; delete p.cat; delete p.pick; delete p.pickedAt
        await save(p)
      }
      await store.kvPut('pair:state', { revealed: false, round: (st.round ?? 1) + 1 })
      res.status(200).json({ ok: true, stay, out: outNow })
      return true
    }
    if (cmd === 'pairKick') { // เตะผู้เล่นที่ค้างในระบบ คู่ของเขากลับไปรอสุ่มใหม่
      const p = players.find((q) => q.id === String(body.target ?? ''))
      if (!p) { bad(res, 'ไม่พบผู้เล่นนี้', 404); return true }
      if (p.partner === PAIR_ADMIN) { delete st.adminCard; await store.kvPut('pair:state', st) }
      const mate = players.find((q) => q.id === p.partner)
      if (mate) { delete mate.pairId; delete mate.partner; delete mate.role; delete mate.cat; delete mate.pick; delete mate.pickedAt; await save(mate) }
      await store.kvDelPrefix('pp:' + p.id)
      res.status(200).json({ ok: true, name: p.name || p.account, mate: mate?.name ?? null })
      return true
    }
    if (cmd === 'pairRestart') { // เล่นใหม่ทุกคน: ทุกคนยังล็อกอินอยู่ ชื่อเดิม แต่ล้างคู่ ผลเลือก และการตกรอบ
      for (const p of players) {
        delete p.pairId; delete p.partner; delete p.role; delete p.cat; delete p.pick; delete p.pickedAt; delete p.out
        await save(p)
      }
      await store.kvPut('pair:state', { revealed: false, round: 1 })
      res.status(200).json({ ok: true, players: named.length })
      return true
    }
    if (cmd === 'pairReset') {
      await store.kvDelPrefix('pp:')
      await store.kvPut('pair:state', { revealed: false, round: 1 })
      res.status(200).json({ ok: true })
      return true
    }
    bad(res, 'ไม่รู้จักคำสั่ง')
    return true
  }
  return false
}

function buildPairs(players: PairPlayer[], st: PairState) {
  const seen = new Set<string>()
  const out: { cat: string; catName: string; features: string[]; members: { name: string; sid: string; role: string; correct: boolean; pickName: string | null }[] }[] = []
  for (const p of players) {
    if (!p.partner || !p.pairId || seen.has(p.pairId)) continue
    seen.add(p.pairId)
    const cat = PAIR_CATS.find((c) => c.key === p.cat)!
    const members = [{ name: p.name, sid: p.account, role: p.role!, correct: p.pick === p.partner, pickName: pName(players, p.pick) }]
    if (p.partner === PAIR_ADMIN) members.push({ name: PAIR_ADMIN_NAME, sid: '', role: st.adminCard?.role ?? 'enc', correct: true, pickName: p.name })
    else {
      const q = players.find((x) => x.id === p.partner)
      if (q) members.push({ name: q.name, sid: q.account, role: q.role!, correct: q.pick === q.partner, pickName: pName(players, q.pick) })
    }
    out.push({ cat: cat.key, catName: cat.name, features: cat.features, members })
  }
  return out
}

/* ───────────────────────── handler ───────────────────────── */

interface Req { method?: string; query: Record<string, string | string[] | undefined>; body?: Record<string, unknown> }
interface Res { status(code: number): Res; json(data: unknown): void; setHeader?(k: string, v: string): void }

const bad = (res: Res, msg: string, code = 400) => res.status(code).json({ error: msg })

export default async function handler(req: Req, res: Res) {
  res.setHeader?.('Cache-Control', 'no-store')
  const now = Date.now()
  const action = String(req.query.action ?? '')
  const body = (req.body ?? {}) as Record<string, unknown>

  // หน้าฐาน QR: ไม่ต้องแตะฐานข้อมูล
  if (action === 'station') {
    const st = STATIONS.find((s) => s.slug === String(req.query.slug ?? ''))
    if (!st) return bad(res, 'ไม่พบฐานนี้', 404)
    return res.status(200).json({ code: st.code, game: st.game, name: GAME_NAME[st.game], index: STATIONS.indexOf(st) + 1 })
  }

  // รหัสเข้าเกมหน้าแรก: ไม่ต้องแตะฐานข้อมูล
  if (action === 'gameCode') {
    const game = GAME_CODES[String(body.code ?? '').trim()]
    if (!game) return bad(res, 'รหัสเกมไม่ถูกต้อง')
    return res.status(200).json({ game })
  }

  const store = makeStore()
  try {
    if (await handlePair(action, body, req.query as Record<string, unknown>, res, store, now)) return
    const state = await loadState(store, now)
    const common = { phase: state.phase, timer: { ...state.timer, remainingMs: timerRemaining(state.timer, now) }, serverNow: now, db: !!dbUrl() }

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

    /* ── ล็อกอินด้วยรหัสนักศึกษา (หรือ admin + รหัส) ── */
    if (action === 'login') {
      const user = String(body.user ?? '').trim().toLowerCase()
      const pass = String(body.pass ?? '')
      if (!user) return bad(res, 'กรุณาใส่รหัสนักศึกษา')
      if (user === ADMIN_USER) {
        if (pass !== adminPin()) return bad(res, 'รหัสแอดมินไม่ถูกต้อง', 401)
        return res.status(200).json({ admin: true, pin: pass })
      }
      const sid = user.replace(/\D/g, '')
      if (!STUDENT_IDS.includes(sid)) return bad(res, 'ไม่พบรหัสนักศึกษานี้ในรายชื่อ ถามพี่ได้เลย', 401)
      const acc = { user: sid }
      const game = body.game === 'pair' ? 'pair' : 'train'
      const pairPlayers = await store.kvList<PairPlayer>('pp:')
      const inPair = pairPlayers.find((p) => p.account === acc.user)
      // บัญชีหนึ่งอยู่ได้เกมเดียว เปลี่ยนเกมไม่ได้
      if (game === 'pair') {
        if ((await store.getPlayers()).some((p) => p.account === acc.user)) return bad(res, 'บัญชีนี้อยู่ในอีกเกมแล้ว', 409)
        if (inPair) return res.status(200).json({ pid: inPair.id })
        const p: PairPlayer = { id: crypto.randomUUID(), account: acc.user, name: '', joinedAt: now }
        await store.kvPut('pp:' + p.id, p)
        return res.status(200).json({ pid: p.id })
      }
      if (inPair) return bad(res, 'บัญชีนี้อยู่ในอีกเกมแล้ว', 409)
      const players = await store.getPlayers()
      const mine = players.find((p) => p.account === acc.user)
      if (mine) return res.status(200).json({ pid: mine.id })
      if (atLeast(state.phase, 'training')) return bad(res, 'เกมรอบนี้ปิดรับแล้ว')
      const p = newPlayer('', now, acc.user)
      await store.setPlayer(p)
      return res.status(200).json({ pid: p.id })
    }

    /* ── น้องตั้งชื่อเล่นหลังล็อกอินครั้งแรก ── */
    if (action === 'setName') {
      const p = await store.getPlayer(String(body.pid ?? ''))
      if (!p) return bad(res, 'ไม่พบผู้เล่น', 404)
      const name = String(body.name ?? '').trim().slice(0, 20)
      if (!name) return bad(res, 'กรุณาใส่ชื่อเล่น')
      if (atLeast(state.phase, 'training') && p.name) return bad(res, 'เกมรอบนี้ปิดแล้ว เปลี่ยนชื่อไม่ได้')
      const players = await store.getPlayers()
      if (players.some((q) => q.id !== p.id && q.name.toLowerCase() === name.toLowerCase())) return bad(res, 'ชื่อนี้มีคนใช้แล้ว ลองชื่ออื่นนะ')
      p.name = name
      await store.setPlayer(p)
      return res.status(200).json({ me: playerView(p, state.phase) })
    }

    if (['code', 'start', 'result', 'pick', 'task'].includes(action)) {
      const p = await store.getPlayer(String(body.pid ?? ''))
      if (!p) return bad(res, 'ไม่พบผู้เล่น', 404)
      if (state.phase !== 'play') return bad(res, 'ตอนนี้ยังไม่ใช่ช่วงเล่น', 409)

      /* ── ใส่รหัสจากฐาน QR ── */
      if (action === 'code') {
        if (p.wrongCodes >= MAX_WRONG_CODES) return bad(res, 'ใส่รหัสผิดบ่อยเกินไป ติดต่อพี่ได้เลย', 429)
        const code = String(body.code ?? '').trim()
        const st = STATIONS.find((s) => s.code === code)
        if (!st) {
          p.wrongCodes += 1
          await store.setPlayer(p)
          return bad(res, 'รหัสไม่ถูกต้อง')
        }
        const already = p.games[st.game].found
        p.games[st.game].found = true
        // ได้ของในลิ้นชักตอนเจอฐาน: เลือกชิ้นที่มีคนได้น้อยที่สุด
        if (st.game === 'drawer' && p.drawerItem === undefined) {
          const used = DRAWER_ITEMS.map(() => 0)
          for (const o of await store.getPlayers()) if (o.drawerItem !== undefined) used[o.drawerItem] += 1
          const min = Math.min(...used)
          const choices = used.map((u, i) => (u === min ? i : -1)).filter((i) => i >= 0)
          p.drawerItem = choices[Math.floor(Math.random() * choices.length)]
        }
        p.lastActionAt = now
        await store.setPlayer(p)
        return res.status(200).json({ game: st.game, already, me: playerView(p, state.phase) })
      }

      const game = String(body.game ?? '') as GameKey
      const gp = p.games[game]
      if (!gp) return bad(res, 'ไม่รู้จักเกมนี้')
      if (!gp.found) return bad(res, 'ต้องหา QR ของเกมนี้ให้เจอก่อน', 403)

      /* ── ภารกิจ: ใส่รหัสที่พี่สตาฟให้ ── */
      if (action === 'task') {
        const expected = TASK_CODES[game]
        if (!expected) return bad(res, 'เกมนี้ไม่ใช่ภารกิจ')
        if (gp.passed) return bad(res, 'ผ่านภารกิจนี้แล้ว', 409)
        if (p.wrongCodes >= MAX_WRONG_CODES) return bad(res, 'ใส่รหัสผิดบ่อยเกินไป ติดต่อพี่ได้เลย', 429)
        gp.attempts += 1
        p.lastActionAt = now
        if (String(body.code ?? '').trim() !== expected) {
          p.wrongCodes += 1
          await store.setPlayer(p)
          return bad(res, 'รหัสไม่ถูกต้อง ลองถามพี่สตาฟอีกที')
        }
        gp.passed = true
        gp.pickDeadline = now + PICK_SECONDS * 1000
        await store.setPlayer(p)
        return res.status(200).json({ me: playerView(p, state.phase), pickDeadline: gp.pickDeadline })
      }

      if (action === 'start') {
        if (gp.passed) return bad(res, 'ผ่านเกมนี้แล้ว', 409)
        gp.attempts += 1
        p.lastActionAt = now
        await store.setPlayer(p)
        return res.status(200).json({ round: gp.attempts, me: playerView(p, state.phase) })
      }

      if (action === 'result') {
        if (gp.passed) return bad(res, 'ผ่านเกมนี้แล้ว', 409)
        if (gp.attempts === 0) return bad(res, 'ยังไม่ได้เริ่มเกม', 409)
        if (body.passed === true) {
          gp.passed = true
          gp.pickDeadline = now + PICK_SECONDS * 1000
        }
        p.lastActionAt = now
        await store.setPlayer(p)
        return res.status(200).json({ me: playerView(p, state.phase), pickDeadline: gp.pickDeadline ?? null })
      }

      if (action === 'pick') {
        if (!gp.passed) return bad(res, 'ต้องผ่านเกมก่อนถึงจะตั้งค่าได้', 403)
        if (gp.picked) return bad(res, 'ตั้งค่านี้ไปแล้ว', 409)
        const param = GAME_TO_PARAM[game]
        gp.picked = true
        p.lastActionAt = now
        if (body.timeout === true || !gp.pickDeadline || now > gp.pickDeadline + PICK_GRACE_MS) {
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
        if (!ok) { gp.picked = false; return bad(res, 'ค่าที่เลือกไม่ถูกต้อง') }
        await store.setPlayer(p)
        return res.status(200).json({ me: playerView(p, state.phase), timeout: false })
      }
    }

    /* ── พี่คุมเกม ── */
    if (action === 'admin') {
      const pin = adminPin()
      if (String(body.pin ?? '') !== pin) return bad(res, 'รหัสแอดมินไม่ถูกต้อง', 401)
      const cmd = String(body.cmd ?? '')
      const t = state.timer

      switch (cmd) {
        case 'check':
          break
        case 'accounts': { // รายชื่อรหัสนักศึกษา ใครเข้าเกมไหนแล้ว
          const players = await store.getPlayers()
          const pairPlayers = await store.kvList<PairPlayer>('pp:')
          return res.status(200).json({
            accounts: STUDENT_IDS.map((sid) => {
              const p = players.find((q) => q.account === sid) ?? pairPlayers.find((q) => q.account === sid)
              const game = players.some((q) => q.account === sid) ? 'train' : p ? 'pair' : null
              return { user: sid, used: !!p, name: p?.name || null, game }
            }),
          })
        }
        case 'stations': // สำหรับหน้าพิมพ์ QR
          return res.status(200).json({
            stations: STATIONS.map((s, i) => ({ ...s, index: i + 1, name: GAME_NAME[s.game] })),
            taskCodes: Object.entries(TASK_CODES).map(([g, code]) => ({ game: g, name: GAME_NAME[g as GameKey], code })),
            drawerItems: DRAWER_ITEMS,
          })
        case 'setMinutes': {
          const m = Number(body.minutes)
          if (!(m > 0 && m <= 120)) return bad(res, 'ใส่นาทีระหว่าง 1–120')
          t.durationMs = Math.round(m * 60_000)
          if (t.running && t.endsAt) t.endsAt = now + t.durationMs
          else t.remainingMs = t.durationMs
          break
        }
        case 'start':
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

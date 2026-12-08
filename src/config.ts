// ───────────── ตั้งค่าเกม (แก้ที่นี่ที่เดียว) ─────────────
// หมายเหตุ: รหัส 4 หลักและลิงก์ของฐาน QR อยู่ที่ api/game.ts (ฝั่งเซิร์ฟเวอร์ น้องแอบดูไม่ได้)
import {
  Bug, ScanEye, Camera, BrainCircuit, PackageSearch, Images, Sun, Tag, Timer,
  type LucideIcon,
} from 'lucide-react'

export const GAME_TITLE = 'TRAIN YOUR MODEL'
export const GAME_SUBTITLE = 'จูนโมเดลให้เก่งที่สุดก่อนหมดเวลา'

// โจทย์ที่ทุกคนได้เหมือนกัน
export const SCENARIO = {
  title: 'กล้อง AI อุทยานแห่งชาติ',
  story:
    'อุทยานแห่งชาติจะติดกล้อง AI ที่ทางเข้า เพื่อแยกสัตว์ป่าและยานพาหนะ 10 ประเภท (เครื่องบิน รถยนต์ นก แมว กวาง หมา กบ ม้า เรือ รถบรรทุก) ให้ได้แม่นที่สุด',
  facts: [
    { icon: Images, text: 'มีรูปให้เทรนแค่ 5,000 รูป' },
    { icon: Sun, text: 'ทุกรูปถ่ายตอนกลางวัน แต่กล้องจริงต้องใช้ทั้งกลางคืนและวันที่ฝนตก' },
    { icon: Tag, text: 'นักศึกษาฝึกงานติด label ผิดไปประมาณ 15%' },
    { icon: Timer, text: 'งบ GPU มี 3 ชั่วโมง เทรน 1 epoch ใช้ 6 นาที ถ้าเกินงบหัวหน้าจะตัดคะแนน' },
  ] as { icon: LucideIcon; text: string }[],
}

export type ParamKey = 'epochs' | 'lr' | 'optimizer' | 'aug' | 'dropout'
export type GameKey = 'debug' | 'blur' | 'photo' | 'memory' | 'drawer'

export interface Config {
  epochs: number
  lr: number
  optimizer: string
  aug: boolean
  dropout: number
}

export const DEFAULT_CONFIG: Config = { epochs: 5, lr: 0.1, optimizer: 'SGD', aug: false, dropout: 0 }

export const PICK_SECONDS = 10

export interface GameInfo {
  key: GameKey
  param: ParamKey
  kind: 'minigame' | 'task' // task = ภารกิจในโลกจริง พี่สตาฟให้รหัส
  icon: LucideIcon
  name: string
  paramName: string
  desc: string
  rounds: number // จำนวนข้อ/รอบต่อการเล่น 1 ครั้ง
  pass: number // ต้องถูกกี่ข้อถึงผ่าน
  seconds: number // เวลาต่อข้อ/รอบ
}

export const GAMES: GameInfo[] = [
  { key: 'debug', kind: 'minigame', param: 'epochs', icon: Bug, name: 'Debug Me', paramName: 'Epochs', desc: 'แตะบรรทัดที่มีบั๊ก', rounds: 5, pass: 4, seconds: 14 },
  { key: 'blur', kind: 'minigame', param: 'aug', icon: ScanEye, name: 'Blurry Vision', paramName: 'Data Augmentation', desc: 'ภาพค่อยๆ ชัดขึ้น ทายให้ถูกก่อนหมดเวลา', rounds: 5, pass: 4, seconds: 6 },
  { key: 'photo', kind: 'task', param: 'lr', icon: Camera, name: 'Photo Mission', paramName: 'Learning Rate', desc: 'ถ่ายรูปคู่กับพี่ peeranatz แล้วเอารูปไปให้พี่สตาฟดู พี่สตาฟจะบอกรหัส', rounds: 1, pass: 1, seconds: 0 },
  { key: 'memory', kind: 'minigame', param: 'dropout', icon: BrainCircuit, name: 'Neuron Memory', paramName: 'Dropout', desc: 'จำลำดับนิวรอนที่สว่าง แล้วแตะตามให้ถูก', rounds: 5, pass: 3, seconds: 10 },
  { key: 'drawer', kind: 'task', param: 'optimizer', icon: PackageSearch, name: 'Drawer Hunt', paramName: 'Optimizer', desc: 'หาของในลิ้นชักให้เจอ (แต่ละคนได้ไม่เหมือนกัน) แล้วเอาไปให้พี่สตาฟดู พี่สตาฟจะบอกรหัส', rounds: 1, pass: 1, seconds: 0 },
]

export const PARAM_INFO: Record<ParamKey, { name: string; hint: string }> = {
  epochs: { name: 'Epochs', hint: 'จำนวนรอบที่โมเดลดูข้อมูลครบทั้งชุด น้อยไปยังไม่ทันเรียน มากไปจำข้อสอบ (และกินงบ GPU)' },
  lr: { name: 'Learning Rate', hint: 'ขนาดก้าวตอนปรับน้ำหนัก ใหญ่ไปกระโดดข้ามจนพัง เล็กไปเดินช้าจนไม่ถึง' },
  optimizer: { name: 'Optimizer', hint: 'วิธีปรับน้ำหนัก แต่ละแบบชอบ learning rate ไม่เท่ากัน' },
  aug: { name: 'Data Augmentation', hint: 'ดัดแปลงรูปตอนเทรน เช่น หมุน ปรับแสงมืด ใส่ noise ให้โมเดลเจอรูปหลากหลายขึ้น' },
  dropout: { name: 'Dropout', hint: 'สุ่มปิดนิวรอนบางตัวตอนเทรน กันไม่ให้โมเดลจำข้อมูลแบบท่องจำ' },
}

export const LR_OPTIONS = [1, 0.1, 0.01, 0.001, 0.0001]
export const OPT_OPTIONS = ['SGD', 'Adam', 'RMSprop']
export const DROPOUT_OPTIONS = [0, 0.2, 0.5, 0.8]
export const EPOCH_RANGE = { min: 1, max: 50 }

export function formatParam(param: ParamKey, c: Config): string {
  switch (param) {
    case 'epochs': return String(c.epochs)
    case 'lr': return String(c.lr)
    case 'optimizer': return c.optimizer
    case 'aug': return c.aug ? 'เปิด' : 'ปิด'
    case 'dropout': return String(c.dropout)
  }
}

// เฉลยตอนจบ
export const BEST_CONFIG: Config = { epochs: 30, lr: 0.001, optimizer: 'Adam', aug: true, dropout: 0.5 }
export const EXPLANATIONS: { param: ParamKey; best: string; why: string }[] = [
  { param: 'epochs', best: 'ประมาณ 25–30', why: 'งบ GPU 3 ชม. ÷ 6 นาที = 30 epochs พอดี เกินกว่านี้โดนหักคะแนน แถมรูปน้อยยิ่งเทรนนานยิ่ง overfit' },
  { param: 'lr', best: '0.001', why: 'ค่ามาตรฐานของ Adam/RMSprop ถ้าใหญ่ถึง 0.1 หรือ 1 loss จะระเบิดเป็น NaN' },
  { param: 'optimizer', best: 'Adam (RMSprop ใกล้เคียง)', why: 'ปรับขนาดก้าวให้เองทีละน้ำหนัก เทรนเร็วกว่า SGD ในงบเวลาที่จำกัด' },
  { param: 'aug', best: 'เปิด', why: 'รูปเทรนมีแต่กลางวัน แต่ใช้งานจริงมีกลางคืน/ฝนตก ต้องปรับแสงและใส่ noise ให้โมเดลชินไว้ก่อน ไม่งั้นร่วงตอน test' },
  { param: 'dropout', best: '0.5', why: 'รูปน้อยและ label ผิด 15% โมเดลจะพยายามท่องจำ label ผิดๆ dropout ช่วยกัน แต่ 0.8 มากไปจนเรียนไม่ได้' },
]

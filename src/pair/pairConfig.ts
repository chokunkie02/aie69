import { Bird, Car, Cat, Dog, Plane, Rabbit, Ship, Squirrel, Truck, Turtle, type LucideIcon } from 'lucide-react'

export const PAIR_TITLE = 'ENCODER–DECODER'
export const PAIR_SUBTITLE = 'เกมหาคู่: คนหนึ่งได้รูป อีกคนได้ feature ของรูปนั้น'

// ไอคอนของแต่ละประเภท (ชื่อ key ต้องตรงกับ PAIR_CATS ใน api/game.ts)
export const PAIR_ICONS: Record<string, LucideIcon> = {
  airplane: Plane,
  car: Car,
  bird: Bird,
  cat: Cat,
  dog: Dog,
  ship: Ship,
  truck: Truck,
  rabbit: Rabbit,
  squirrel: Squirrel,
  turtle: Turtle,
}

export const ROLE_NAME = { enc: 'ผู้ส่งสาร', dec: 'ผู้รับสาร' } as const

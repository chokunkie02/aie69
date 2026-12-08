// ───────────── คลังโจทย์มินิเกม ─────────────
// แต่ละครั้งที่เล่น ระบบสุ่มโจทย์จากคลังให้ใหม่ เล่นซ้ำกี่รอบก็ได้ เพิ่มโจทย์ในคลังได้เรื่อยๆ
import {
  Cat, Dog, Bird, Fish, Rabbit, Squirrel, Turtle, Snail, Rat, Bug, Shell, Cherry, Grape, Banana, Apple, Carrot,
  Pizza, Croissant, IceCreamCone, Guitar, Headphones, Camera, Anchor, Rocket, Bike, Tractor, Umbrella, Tent,
  Lightbulb, Glasses, Key, Bell, Cake, Telescope, Microscope,
  type LucideIcon,
} from 'lucide-react'

/* Debug Me: แตะบรรทัดที่ผิด (bug = เลขบรรทัด เริ่มนับที่ 0)
   คลังโจทย์ทั้งหมด แต่ละรอบระบบสุ่มมา 5 ข้อ เพิ่มข้อได้เรื่อยๆ */
export interface DebugItem { code: string[]; bug: number }
export const DEBUG_BANK: DebugItem[] = [
  { code: ['def avg(xs):', '    total = 0', '    for x in xs:', '        total += x', '    return total / len(x)'], bug: 4 },
  { code: ['for i in range(1, 10)', '    print(i)'], bug: 0 },
  { code: ['nums = [3, 1, 2]', 'nums.sort()', 'print(nums[3])'], bug: 2 },
  { code: ['name = input("ชื่อ: ")', 'if name = "admin":', '    print("hi admin")'], bug: 1 },
  { code: ['def is_even(n):', '    return n % 2 == 1', 'print(is_even(4))  # อยากได้ True'], bug: 1 },
  { code: ['age = 18', 'msg = "อายุ " + age', 'print(msg)'], bug: 1 },
  { code: ['x = [1, 2, 3]', 'for i in range(len(x)):', '    x[i] = x[i] * 2', 'print(X)'], bug: 3 },
  { code: ['def square(n):', '    n * n', 'print(square(4))  # อยากได้ 16'], bug: 1 },
  { code: ['scores = {"a": 90, "c": 75}', 'print(scores["a"])', 'print(scores["b"])'], bug: 2 },
  { code: ['def max_of(a, b):', '    if a > b:', '        return b', '    return a'], bug: 2 },
  { code: ['words = ["ai", "ml"]', 'for w in words:', 'print(w)'], bug: 2 },
  { code: ['x = 10', 'y = 0', 'print(x / y)'], bug: 2 },
  { code: ['items = (1, 2, 3)', 'items.append(4)', 'print(items)'], bug: 1 },
  { code: ['def greet(name):', '    return "Hi " + name', 'print(greet())'], bug: 2 },
  { code: ['acc = 0.85', 'if acc > 0.9:', '    print("ดีมาก")', 'elif acc > 0.8', '    print("ดี")'], bug: 3 },
  { code: ['data = [5, 3, 8]', 'largest = data[0]', 'for d in data:', '    if d < largest:', '        largest = d'], bug: 3 },
  { code: ['total = 0', 'for i in range(1, 11):', '    total = i', 'print(total)  # อยากได้ 55'], bug: 2 },
  { code: ['text = "hello"', 'text[0] = "H"', 'print(text)'], bug: 1 },
  { code: ['import math', 'r = 2', 'area = math.pi * r ^ 2', 'print(area)'], bug: 2 },
  { code: ['nums = [1, 2, 3]', 'avg = sum(nums) / len nums', 'print(avg)'], bug: 1 },
  { code: ['labels = ["cat", "dog"]', 'print(labels[0])', 'print(labels[-3])'], bug: 2 },
  { code: ['epochs = 10', 'for e in range(epochs):', '    print("epoch", e + 1, "/", epoch)'], bug: 2 },
  { code: ['def f(x):', '    return x ** 2', 'print(f("3"))'], bug: 2 },
  { code: ['lr = 0.001', 'loss = 0.42', 'print("loss: " + loss)'], bug: 2 },
  { code: ['import numpy as np', 'a = np.array([1, 2, 3])', 'print(a.mean)  # อยากได้ 2.0'], bug: 2 },
]

/* Blurry Vision: ภาพเบลอค่อยๆ ชัด (ตัวเลือกแรกคือคำตอบถูก ระบบสลับให้เอง) */
export interface BlurItem { icon: LucideIcon; options: [string, string, string, string] }
export const BLUR_BANK: BlurItem[] = [
  { icon: Cat, options: ['แมว', 'หมา', 'กระต่าย', 'หนู'] },
  { icon: Dog, options: ['หมา', 'แมว', 'หมี', 'สิงโต'] },
  { icon: Bird, options: ['นก', 'ผีเสื้อ', 'ค้างคาว', 'เครื่องบิน'] },
  { icon: Fish, options: ['ปลา', 'วาฬ', 'ปลาหมึก', 'กุ้ง'] },
  { icon: Rabbit, options: ['กระต่าย', 'แมว', 'จิงโจ้', 'หนู'] },
  { icon: Squirrel, options: ['กระรอก', 'หนู', 'จิ้งจอก', 'แมว'] },
  { icon: Turtle, options: ['เต่า', 'กบ', 'หอยทาก', 'จระเข้'] },
  { icon: Snail, options: ['หอยทาก', 'เต่า', 'หนอน', 'หอยเชลล์'] },
  { icon: Rat, options: ['หนู', 'กระรอก', 'แมว', 'กระต่าย'] },
  { icon: Bug, options: ['แมลง', 'แมงมุม', 'ปู', 'เต่า'] },
  { icon: Shell, options: ['หอยทะเล', 'หอยทาก', 'ใบไม้', 'พัด'] },
  { icon: Cherry, options: ['เชอร์รี่', 'องุ่น', 'แอปเปิ้ล', 'มะเขือเทศ'] },
  { icon: Grape, options: ['องุ่น', 'เชอร์รี่', 'บลูเบอร์รี่', 'สตรอว์เบอร์รี่'] },
  { icon: Banana, options: ['กล้วย', 'มะม่วง', 'ข้าวโพด', 'พริก'] },
  { icon: Apple, options: ['แอปเปิ้ล', 'ส้ม', 'เชอร์รี่', 'ลูกแพร์'] },
  { icon: Carrot, options: ['แครอท', 'หัวไชเท้า', 'พริก', 'ข้าวโพด'] },
  { icon: Pizza, options: ['พิซซ่า', 'เค้ก', 'แซนด์วิช', 'ชีส'] },
  { icon: Croissant, options: ['ครัวซองต์', 'ขนมปัง', 'กล้วย', 'โดนัท'] },
  { icon: IceCreamCone, options: ['ไอศกรีม', 'เค้ก', 'คัพเค้ก', 'ลูกโป่ง'] },
  { icon: Guitar, options: ['กีตาร์', 'ไวโอลิน', 'ทรัมเป็ต', 'ไมโครโฟน'] },
  { icon: Headphones, options: ['หูฟัง', 'ลำโพง', 'ไมโครโฟน', 'แว่นตา'] },
  { icon: Camera, options: ['กล้องถ่ายรูป', 'วิทยุ', 'โทรศัพท์', 'กระเป๋า'] },
  { icon: Anchor, options: ['สมอเรือ', 'ตะขอ', 'ร่ม', 'กุญแจ'] },
  { icon: Rocket, options: ['จรวด', 'เครื่องบิน', 'ดินสอ', 'ปากกา'] },
  { icon: Bike, options: ['จักรยาน', 'มอเตอร์ไซค์', 'แว่นตา', 'รถเข็น'] },
  { icon: Tractor, options: ['รถแทรกเตอร์', 'รถบรรทุก', 'รถไฟ', 'รถเก๋ง'] },
  { icon: Umbrella, options: ['ร่ม', 'เห็ด', 'โคมไฟ', 'สมอเรือ'] },
  { icon: Tent, options: ['เต็นท์', 'บ้าน', 'ภูเขา', 'ปิรามิด'] },
  { icon: Lightbulb, options: ['หลอดไฟ', 'ลูกโป่ง', 'ไมโครโฟน', 'ไอศกรีม'] },
  { icon: Glasses, options: ['แว่นตา', 'จักรยาน', 'หูฟัง', 'กรรไกร'] },
  { icon: Key, options: ['กุญแจ', 'ไขควง', 'ช้อน', 'สมอเรือ'] },
  { icon: Bell, options: ['กระดิ่ง', 'ร่ม', 'หลอดไฟ', 'ถ้วย'] },
  { icon: Cake, options: ['เค้ก', 'ของขวัญ', 'บ้าน', 'พิซซ่า'] },
  { icon: Telescope, options: ['กล้องโทรทรรศน์', 'กล้องจุลทรรศน์', 'ปืน', 'จรวด'] },
  { icon: Microscope, options: ['กล้องจุลทรรศน์', 'กล้องโทรทรรศน์', 'โคมไฟ', 'ก๊อกน้ำ'] },
]

// ───────────── โจทย์มินิเกม: เกมละ 5 ชุด ชุดละ 5 ข้อ ─────────────
// แก้ไขหรือเพิ่มได้เลย แต่ให้แต่ละเกมมี 5 ชุดเสมอ (ชุดที่ 1 = เล่นครั้งแรก, ชุดที่ 2 = เล่นใหม่ครั้งแรก ...)

/* 🔤 Acronym Hell: แตะคำเรียงให้ครบ (มีคำหลอกปน) */
export interface AcronymItem { acronym: string; words: string[]; decoys: string[] }
export const ACRONYM_SETS: AcronymItem[][] = [
  [
    { acronym: 'CNN', words: ['Convolutional', 'Neural', 'Network'], decoys: ['Computer', 'Natural', 'Node'] },
    { acronym: 'LLM', words: ['Large', 'Language', 'Model'], decoys: ['Learning', 'Linear', 'Logic'] },
    { acronym: 'GPU', words: ['Graphics', 'Processing', 'Unit'], decoys: ['General', 'Parallel', 'Universal'] },
    { acronym: 'SGD', words: ['Stochastic', 'Gradient', 'Descent'], decoys: ['Standard', 'Generative', 'Deep'] },
    { acronym: 'AI', words: ['Artificial', 'Intelligence'], decoys: ['Automated', 'Information', 'Interface'] },
  ],
  [
    { acronym: 'RAG', words: ['Retrieval', 'Augmented', 'Generation'], decoys: ['Random', 'Graph', 'Gradient'] },
    { acronym: 'NLP', words: ['Natural', 'Language', 'Processing'], decoys: ['Neural', 'Learning', 'Program'] },
    { acronym: 'RNN', words: ['Recurrent', 'Neural', 'Network'], decoys: ['Random', 'Recursive', 'Node'] },
    { acronym: 'CPU', words: ['Central', 'Processing', 'Unit'], decoys: ['Computer', 'Program', 'Core'] },
    { acronym: 'ML', words: ['Machine', 'Learning'], decoys: ['Model', 'Logic', 'Memory'] },
  ],
  [
    { acronym: 'GAN', words: ['Generative', 'Adversarial', 'Network'], decoys: ['General', 'Graph', 'Gated'] },
    { acronym: 'GPT', words: ['Generative', 'Pre-trained', 'Transformer'], decoys: ['General', 'Processing', 'Training'] },
    { acronym: 'API', words: ['Application', 'Programming', 'Interface'], decoys: ['Artificial', 'Protocol', 'Integration'] },
    { acronym: 'MSE', words: ['Mean', 'Squared', 'Error'], decoys: ['Max', 'Standard', 'Estimate'] },
    { acronym: 'RL', words: ['Reinforcement', 'Learning'], decoys: ['Recurrent', 'Logic', 'Regression'] },
  ],
  [
    { acronym: 'LSTM', words: ['Long', 'Short-Term', 'Memory'], decoys: ['Linear', 'Model', 'Machine'] },
    { acronym: 'ReLU', words: ['Rectified', 'Linear', 'Unit'], decoys: ['Recurrent', 'Layer', 'Logic'] },
    { acronym: 'MLP', words: ['Multi-Layer', 'Perceptron'], decoys: ['Machine', 'Learning', 'Processor'] },
    { acronym: 'SVM', words: ['Support', 'Vector', 'Machine'], decoys: ['Simple', 'Variable', 'Model'] },
    { acronym: 'OCR', words: ['Optical', 'Character', 'Recognition'], decoys: ['Object', 'Code', 'Reader'] },
  ],
  [
    { acronym: 'AGI', words: ['Artificial', 'General', 'Intelligence'], decoys: ['Advanced', 'Generative', 'Interface'] },
    { acronym: 'TPU', words: ['Tensor', 'Processing', 'Unit'], decoys: ['Transformer', 'Parallel', 'Universal'] },
    { acronym: 'RMSprop', words: ['Root', 'Mean', 'Square', 'Propagation'], decoys: ['Random', 'Model', 'Standard'] },
    { acronym: 'IoT', words: ['Internet', 'of', 'Things'], decoys: ['Interface', 'Tools', 'on'] },
    { acronym: 'VAE', words: ['Variational', 'Autoencoder'], decoys: ['Vector', 'Adversarial', 'Encoder'] },
  ],
]

/* 🐱 Image Classifier: ภาพเบลอค่อยๆ ชัด เลือกคำตอบ (คำตอบแรกในตัวเลือกคือคำตอบถูก ระบบสลับให้เอง) */
export interface ClassifierItem { emoji: string; options: [string, string, string, string] }
export const CLASSIFIER_SETS: ClassifierItem[][] = [
  [
    { emoji: '🦒', options: ['ยีราฟ', 'ม้า', 'อูฐ', 'กวาง'] },
    { emoji: '🐙', options: ['ปลาหมึกยักษ์', 'แมงกะพรุน', 'ปู', 'กุ้ง'] },
    { emoji: '🍍', options: ['สับปะรด', 'ทุเรียน', 'มะม่วง', 'ขนุน'] },
    { emoji: '🚁', options: ['เฮลิคอปเตอร์', 'เครื่องบิน', 'โดรน', 'จรวด'] },
    { emoji: '🦔', options: ['เม่น', 'หนู', 'กระต่าย', 'ตัวนิ่ม'] },
  ],
  [
    { emoji: '🦩', options: ['ฟลามิงโก', 'นกกระสา', 'นกยูง', 'ไก่'] },
    { emoji: '🐢', options: ['เต่า', 'กบ', 'จิ้งจก', 'หอยทาก'] },
    { emoji: '🎸', options: ['กีตาร์', 'ไวโอลิน', 'อูคูเลเล่', 'พิณ'] },
    { emoji: '🥑', options: ['อะโวคาโด', 'ฝรั่ง', 'มะนาว', 'แตงกวา'] },
    { emoji: '🐝', options: ['ผึ้ง', 'แมลงวัน', 'ต่อ', 'ด้วง'] },
  ],
  [
    { emoji: '🦓', options: ['ม้าลาย', 'ม้า', 'ลา', 'กวาง'] },
    { emoji: '🐧', options: ['เพนกวิน', 'นกฮูก', 'เป็ด', 'ห่าน'] },
    { emoji: '🌵', options: ['กระบองเพชร', 'ต้นสน', 'ไผ่', 'ว่านหางจระเข้'] },
    { emoji: '🚜', options: ['รถแทรกเตอร์', 'รถบรรทุก', 'รถตัก', 'รถไฟ'] },
    { emoji: '🐌', options: ['หอยทาก', 'หอยเชลล์', 'เต่า', 'หนอน'] },
  ],
  [
    { emoji: '🦘', options: ['จิงโจ้', 'กระต่าย', 'กวาง', 'หมี'] },
    { emoji: '🦉', options: ['นกฮูก', 'นกแก้ว', 'อินทรี', 'นกพิราบ'] },
    { emoji: '🍉', options: ['แตงโม', 'มะละกอ', 'ฟักทอง', 'แคนตาลูป'] },
    { emoji: '🐊', options: ['จระเข้', 'ตะกวด', 'งู', 'กิ้งก่า'] },
    { emoji: '🍄', options: ['เห็ด', 'ร่ม', 'ดอกไม้', 'ต้นไม้'] },
  ],
  [
    { emoji: '🦚', options: ['นกยูง', 'ไก่ฟ้า', 'ฟลามิงโก', 'นกแก้ว'] },
    { emoji: '🦀', options: ['ปู', 'กุ้ง', 'แมงป่อง', 'ล็อบสเตอร์'] },
    { emoji: '🛸', options: ['ยูเอฟโอ', 'จานบิน', 'ดาวเทียม', 'บอลลูน'] },
    { emoji: '🐘', options: ['ช้าง', 'แรด', 'ฮิปโป', 'ควาย'] },
    { emoji: '🚲', options: ['จักรยาน', 'มอเตอร์ไซค์', 'สกู๊ตเตอร์', 'รถเข็น'] },
  ],
]

/* 🧠 Human or AI? */
export interface HumanAiItem { text: string; ai: boolean }
export const HUMANAI_SETS: HumanAiItem[][] = [
  [
    { text: 'แน่นอนครับ! นี่คือ 3 เคล็ดลับในการนอนหลับให้ดีขึ้น: 1) เข้านอนเป็นเวลา 2) งดคาเฟอีน 3) ปิดหน้าจอก่อนนอน 😊', ai: true },
    { text: 'เมื่อคืนนอนตีสามอีกละ ปั่นงานไม่ทันจริงๆ พรุ่งนี้มีควิซอีก ตายแน่ๆ 5555', ai: false },
    { text: 'ใครเห็นร่มสีเหลืองลืมไว้ตึก 3 ชั้น 2 บอกด้วยน้าาา ของแม่ให้มา 🥲', ai: false },
    { text: 'การเรียนรู้ของเครื่องเป็นสาขาหนึ่งของปัญญาประดิษฐ์ที่ช่วยให้ระบบสามารถเรียนรู้จากข้อมูลได้โดยไม่ต้องเขียนโปรแกรมอย่างชัดเจน', ai: true },
    { text: 'ข้าวมันไก่หน้ามอวันนี้ไม่เปิด ใจสลายยย ต้องไปกินมาม่าแทน', ai: false },
  ],
  [
    { text: 'โดยสรุปแล้ว การบริหารเวลาที่ดีนั้นเป็นกุญแจสำคัญสู่ความสำเร็จทั้งในด้านการเรียนและชีวิตส่วนตัว', ai: true },
    { text: 'อาจารย์สั่งงานกลุ่มตอนห้าโมงเย็น ส่งเที่ยงคืน คือ??? ใครว่างช่วยกันหน่อยย', ai: false },
    { text: 'ขอโทษด้วยครับ แต่ผมไม่สามารถให้ข้อมูลส่วนตัวของบุคคลอื่นได้ หากต้องการความช่วยเหลือด้านอื่น ยินดีให้บริการครับ', ai: true },
    { text: 'คีย์บอร์ดโน้ตบุ๊กปุ่ม E หลุด พิมพ์คำว่า "เอ" ไม่ได้ ชีวิตลำบากกว่าที่คิด', ai: false },
    { text: 'คำถามที่ดีมาก! Python เป็นภาษาที่เหมาะสำหรับผู้เริ่มต้น เนื่องจากมีไวยากรณ์ที่อ่านง่ายและมีชุมชนผู้ใช้ขนาดใหญ่', ai: true },
  ],
  [
    { text: 'ลองรัน code ของเพื่อน ติด error 47 อัน ของตัวเองติด 48 อย่างน้อยเพื่อนก็ไม่ได้ดีกว่าเยอะ', ai: false },
    { text: 'ต่อไปนี้คือขั้นตอนการติดตั้ง Python อย่างละเอียด: ขั้นตอนที่ 1 ไปที่เว็บไซต์ทางการ ขั้นตอนที่ 2 ดาวน์โหลดเวอร์ชันล่าสุด', ai: true },
    { text: 'ฝนตกหนักมากกก รองเท้าเปียกหมด เดินเข้าเรียนเสียงดังแจ๊บๆ อายมาก', ai: false },
    { text: 'การดื่มน้ำให้เพียงพอมีประโยชน์ต่อสุขภาพหลายประการ ได้แก่ ช่วยควบคุมอุณหภูมิร่างกาย ช่วยระบบย่อยอาหาร และช่วยให้ผิวพรรณสดใส', ai: true },
    { text: 'ใครมีชีทแคลปีที่แล้วบ้าง แลกขนมได้ มีเลย์ 2 ห่อ', ai: false },
  ],
  [
    { text: 'ในฐานะโมเดลภาษา ฉันไม่มีความรู้สึกส่วนตัว แต่ฉันสามารถช่วยวิเคราะห์ข้อดีข้อเสียของทั้งสองตัวเลือกให้คุณได้', ai: true },
    { text: 'แมวที่หอนอนทับการบ้านอีกแล้ว ไม่กล้าปลุก เลยไม่ได้ทำ (ข้ออ้างที่ดีที่สุดในชีวิต)', ai: false },
    { text: 'นี่คือไอเดียชื่อร้านกาแฟที่สร้างสรรค์ 5 ชื่อ: ☕ Bean There, ☕ Brew Haven, ☕ Daily Grind, ☕ Café Lumière, ☕ The Roastery', ai: true },
    { text: 'gpu แล็บว่างตอนตีสอง เทรนเสร็จตีห้า accuracy 12% นอนดีกว่า', ai: false },
    { text: 'อย่างไรก็ตาม สิ่งสำคัญที่ควรพิจารณาคือบริบทและความต้องการเฉพาะของแต่ละบุคคล ซึ่งอาจแตกต่างกันไป', ai: true },
  ],
  [
    { text: 'ช่วงนี้ฝันว่าโดน Python ไล่กัด ตื่นมาเจอ IndentationError จริงๆ', ai: false },
    { text: 'ยินดีด้วย! คุณได้ก้าวแรกสู่การเรียนรู้ AI แล้ว ต่อไปนี้คือแผนการเรียนรู้ 30 วันที่จะช่วยให้คุณเชี่ยวชาญ', ai: true },
    { text: 'ลิฟต์ตึกวิศวะเสียอีกละ เดินขึ้นชั้น 9 ถึงห้องเรียนแบบหอบ อาจารย์ถามว่าวิ่งมาเหรอ', ai: false },
    { text: 'ทั้งนี้ ปัจจัยที่ส่งผลต่อประสิทธิภาพของโมเดลประกอบด้วยคุณภาพของข้อมูล สถาปัตยกรรมของโมเดล และการปรับไฮเปอร์พารามิเตอร์', ai: true },
    { text: 'ซื้อชานมไข่มุกมาแก้ง่วง ดูดไข่มุกติดคอตอนอาจารย์เรียกตอบ', ai: false },
  ],
]

/* 🐛 Debug Me: แตะบรรทัดที่ผิด (bug = เลขบรรทัด เริ่มนับที่ 0) */
export interface DebugItem { code: string[]; bug: number }
export const DEBUG_SETS: DebugItem[][] = [
  [
    { code: ['def avg(xs):', '    total = 0', '    for x in xs:', '        total += x', '    return total / len(x)'], bug: 4 },
    { code: ['for i in range(1, 10)', '    print(i)'], bug: 0 },
    { code: ['nums = [3, 1, 2]', 'nums.sort()', 'print(nums[3])'], bug: 2 },
    { code: ['name = input("ชื่อ: ")', 'if name = "admin":', '    print("hi admin")'], bug: 1 },
    { code: ['def is_even(n):', '    return n % 2 == 1', 'print(is_even(4))  # อยากได้ True'], bug: 1 },
  ],
  [
    { code: ['age = 18', 'msg = "อายุ " + age', 'print(msg)'], bug: 1 },
    { code: ['x = [1, 2, 3]', 'for i in range(len(x)):', '    x[i] = x[i] * 2', 'print(X)'], bug: 3 },
    { code: ['def square(n):', '    n * n', 'print(square(4))  # อยากได้ 16'], bug: 1 },
    { code: ['scores = {"a": 90, "c": 75}', 'print(scores["a"])', 'print(scores["b"])'], bug: 2 },
    { code: ['def max_of(a, b):', '    if a > b:', '        return b', '    return a'], bug: 2 },
  ],
  [
    { code: ['words = ["ai", "ml"]', 'for w in words:', 'print(w)'], bug: 2 },
    { code: ['x = 10', 'y = 0', 'print(x / y)'], bug: 2 },
    { code: ['items = (1, 2, 3)', 'items.append(4)', 'print(items)'], bug: 1 },
    { code: ['def greet(name):', '    return "Hi " + name', 'print(greet())'], bug: 2 },
    { code: ['acc = 0.85', 'if acc > 0.9:', '    print("ดีมาก")', 'elif acc > 0.8', '    print("ดี")'], bug: 3 },
  ],
  [
    { code: ['data = [5, 3, 8]', 'largest = data[0]', 'for d in data:', '    if d < largest:', '        largest = d'], bug: 3 },
    { code: ['total = 0', 'for i in range(1, 11):', '    total = i', 'print(total)  # อยากได้ 55'], bug: 2 },
    { code: ['text = "hello"', 'text[0] = "H"', 'print(text)'], bug: 1 },
    { code: ['import math', 'r = 2', 'area = math.pi * r ^ 2', 'print(area)'], bug: 2 },
    { code: ['nums = [1, 2, 3]', 'avg = sum(nums) / len nums', 'print(avg)'], bug: 1 },
  ],
  [
    { code: ['labels = ["cat", "dog"]', 'print(labels[0])', 'print(labels[-3])'], bug: 2 },
    { code: ['epochs = 10', 'for e in range(epochs):', '    print("epoch", e + 1, "/", epoch)'], bug: 2 },
    { code: ['def f(x):', '    return x ** 2', 'print(f("3"))'], bug: 2 },
    { code: ['lr = 0.001', 'loss = 0.42', 'print("loss: " + loss)'], bug: 2 },
    { code: ['import numpy as np', 'a = np.array([1, 2, 3])', 'print(a.mean)  # อยากได้ 2.0'], bug: 2 },
  ],
]

/* 🎯 Gradient Descent: ฟังก์ชันที่ซ่อนอยู่ (x อยู่ในช่วง 0–10) ชุดละ 1 ภารกิจ */
export const GRADIENT_SETS: ((x: number) => number)[] = [
  (x) => (x - 6.3) ** 2 / 4 + Math.sin(x * 2.1) * 0.6,
  (x) => (x - 2.7) ** 2 / 3 + Math.cos(x * 1.7) * 0.8 + 2,
  (x) => (x - 7.8) ** 2 / 5 + Math.sin(x * 3) * 0.4,
  (x) => (x - 4.4) ** 2 / 2.5 + Math.sin(x * 1.3 + 1) * 1.2,
  (x) => (x - 8.6) ** 2 / 6 + Math.cos(x * 2.4) * 0.5 + 1,
]

# Quote Desk · Fastwork demo

Issue #1–#3: พิมพ์ขอราคาหรือเลือกข้อความตัวอย่าง แล้วดูร่างจากแคตตาล็อกสมมติ 3 ประเภท ราคามาจากแคตตาล็อกที่เลือกเท่านั้น ยังไม่ส่งใบเสนอราคา สร้างออเดอร์ หรือออก PDF

เมื่อมีคำขอราคาใหม่จากแคตตาล็อกเดิมระหว่างที่มีร่างอยู่ ระบบจะแสดงตัวเลือกก่อนแก้ไขร่าง: เพิ่มสินค้าโดยคงชื่อและเบอร์ของใบเดิม รวมจำนวนและยอดของรายการที่มี SKU และหน่วยตรงกันเมื่อคิดราคาได้ครบ (รายการที่ยังไม่ชัดเจนแยกไว้) และแสดงเลขลำดับแต่ละบรรทัด, เริ่มใบใหม่แทนร่างเดิม, หรือยกเลิกคำขอใหม่ ทั้งการเพิ่มและเริ่มใหม่ต้องยืนยันร่างอีกครั้งเมื่อข้อมูลครบ

การเปลี่ยนแคตตาล็อก ใช้ข้อความตัวอย่าง อ่านคำขอ เลือกจัดการร่าง ส่งคำตอบ และยืนยันร่าง มีปุ่มย้อนกลับการกระทำล่าสุดภายใน 5 วินาทีในเซสชันนี้ การพิมพ์ข้อความใช้ Undo ของช่องกรอกตามปกติ

หน้าเดโมใช้ shadcn/ui บน Tailwind CSS v4 ใช้โทนอุ่นตัดกับเขียวเข้ม เดสก์ท็อปแยกช่องข้อความกับร่างเป็นสองคอลัมน์ ส่วนมือถือเรียงเป็นคอลัมน์เดียว ปุ่มย้อนกลับใช้ Sonner toast ส่วนข้อความที่ต้องแก้ไขยังแสดงเป็น Alert ในหน้า

## Project structure

```text
app/
  page.js                  หน้ากรอกข้อความ เลือกแคตตาล็อก และแสดงร่าง
  clarification.js         ถามข้อมูลที่ขาดและรับคำตอบสำหรับร่างปัจจุบัน
  layout.js                โครงหน้าหลักและ Sonner Toaster
  style.css                Tailwind CSS v4, ธีม และสไตล์หน้าเดโม
  api/intake/route.js      POST: รับข้อความและรหัสแคตตาล็อก
components/ui/
  button.jsx, card.jsx, …  คอมโพเนนต์ shadcn/ui
  sonner.jsx               กล่องแจ้งเตือนและปุ่มย้อนกลับ
lib/
  intake.mjs               เรียก LLM, ตรวจผล และจับคู่สินค้า/ราคา
  quote-draft.mjs           ข้อมูลร่าง คำถามที่ขาด และเงื่อนไขยืนยัน
  catalog.mjs              แคตตาล็อกสมมติและข้อความตัวอย่าง
  digits.mjs               แปลงเลขไทยเป็นเลขอารบิก
test/
  intake.test.mjs          เกณฑ์รับคำขอและราคาด้วยตัวอ่านจำลอง
  typhoon-intake.test.mjs  ทดสอบกรณีผล LLM ผิดหรือข้อมูลไม่ครบ
  quote-draft.test.mjs     ทดสอบการเติมข้อมูลและการยืนยันร่าง
requirements-confirmed.md ขอบเขตและเกณฑ์ที่ยืนยันแล้ว
spec.md                    สเปกตัวอ่าน Typhoon และเกณฑ์ตรวจรับ
.env.example               ตัวอย่าง config (ไม่มีคีย์จริง)
```

## System architecture

```text
React browser ──POST /api/intake──> Next.js server ──> Typhoon API
       ▲                                  │           (ข้อความ → JSON)
       └──── ร่างและผลตรวจ ────────────────┴────> แคตตาล็อกในโค้ด
```

| ส่วน | เทคโนโลยี / หน้าที่ |
|---|---|
| Frontend | React 19, Next.js App Router, shadcn/ui (Radix Nova), Tailwind CSS v4 และ Sonner |
| Backend | Next.js 16 Route Handler บน Node.js 22+ ตรวจข้อมูลและคำนวณราคา |
| Database | ไม่มีใน Phase 1: แคตตาล็อกอยู่ใน `lib/catalog.mjs`; ร่างอยู่ในหน่วยความจำของหน้าเว็บและหายเมื่อรีโหลด |
| LLM | `typhoon-v2.5-30b-a3b-instruct` ผ่าน Chat Completions API ฝั่งเซิร์ฟเวอร์ ใช้ภาษาไทยเป็นหลักและทดสอบอังกฤษพื้นฐาน |
| Phase 2 | วางแผนใช้ n8n เชื่อม LINE หรือ Google Sheets ผ่าน API เดิม ยังไม่รวมใน Issue #1 |

ข้อความที่ชัดเจนว่าเป็นการเช็กสต็อกหรือตามใบเดิมจะไม่เปิดร่างและไม่เรียก LLM โดยไม่จำเป็น สำหรับข้อความอื่น เซิร์ฟเวอร์ส่งข้อความและขอ JSON ที่มีเจตนา ชื่อ เบอร์ และรายการสินค้า ใช้ temperature 0 และเพดานรอ 25 วินาที โค้ดตรวจชนิดข้อมูลและฟิลด์ที่อนุญาต ตรวจที่มาของปริมาณ/หน่วยที่ใช้คิดราคา และไม่ให้ข้อความถามสต็อกหรือถามตามใบเดิมทับร่าง คำตอบ LLM ไม่ใช่แหล่ง SKU หรือราคา หากข้อมูลไม่ชัดให้คงร่างเดิมไว้หรือแสดงรายการที่ยังไม่คิดราคา

เมื่อร่างมีข้อมูลขาด ให้ตอบคำถามที่ระบบแสดงหรือเลือกช่องที่ขาดก่อนก็ได้ คำตอบสั้นจะเติมเฉพาะช่องที่เลือกในร่างเดิมโดยไม่เรียก LLM ซ้ำ ชื่อและเบอร์โทรใช้ข้อมูลสมมติ เบอร์ตัวอย่างต้องขึ้นต้นด้วย `000` เช่น `000-000-0002` เมื่อข้อมูลครบจึงยืนยันร่างได้ การยืนยันยังไม่ออก PDF หรือส่งใบเสนอราคา การรีโหลดจะล้างร่างและคำตอบ

ตัวเลขที่แสดงใน UI ข้อความตัวอย่าง และเอกสารใช้เลขอารบิก 0–9 ทั้งหมด ระบบยังรับเลขไทยจากข้อความที่ผู้ใช้พิมพ์หรือวางได้ และแปลงเป็นเลขอารบิกโดยไม่เปลี่ยนคำภาษาไทย

## ตรวจแก้ร่าง

เปิด **ตรวจแก้ร่างสำหรับฝ่ายขาย** เมื่อมีร่าง ใช้ชื่อสมมติ แก้จำนวน เลือก SKU จากแคตตาล็อกปัจจุบัน หรือนำรายการออก รายการที่ยังไม่จับคู่จะคงอยู่โดยไม่คิดราคา ระบบใช้ราคาต่อหน่วยของ SKU เท่านั้นและไม่มีส่วนลด ยืนยันร่างได้เมื่อข้อมูลครบและทุกรายการมีราคา การแก้ร่างที่ยืนยันแล้วต้องยืนยันอีกครั้ง

## ดาวน์โหลดใบเสนอราคาตัวอย่าง

เมื่อยืนยันร่างที่มีข้อมูลลูกค้าและ SKU ครบ ให้เลือก **ดาวน์โหลด PDF ตัวอย่าง** เบราว์เซอร์สร้างไฟล์จากราคาในแคตตาล็อกโดยไม่ส่งข้อมูลหรือสร้างออเดอร์ ไฟล์ฝังฟอนต์ [Noto Sans Thai](https://github.com/notofonts/thai) ที่เผยแพร่ภายใต้ SIL Open Font License ซึ่งเก็บไว้ใน public/fonts

## Run locally

```sh
npm ci
npm test
npm run dev
```

เปิด http://localhost:3000 ใช้ข้อมูลสมมติเท่านั้น สำหรับ Typhoon ให้ตั้ง `QUOTE_EXTRACTOR=typhoon` และ `TYPHOON_API_KEY` ใน `.env.local` ที่ Git ignore ไว้ ห้ามส่งคีย์ให้เบราว์เซอร์ ถ้าต้องการรันโดยไม่เรียก API ใช้ `QUOTE_EXTRACTOR=fixture` ซึ่ง UI ระบุว่าเป็นตัวอ่านจำลอง

ยังไม่เปิดโหมด Typhoon ให้คนภายนอกใช้จนกว่าจะมีการจำกัดการเรียก API ตาม Issue #7

เมื่อแก้ชื่อ เลือก SKU เปลี่ยนจำนวน หรือนำรายการออกจากหน้าตรวจร่างของฝ่ายขาย ให้กด **ย้อนกลับ** บน toast ได้ภายใน 5 วินาทีเช่นกัน

## ลอง Undo

1. เปิดเดโมในโหมด fixture แล้วเลือกข้อความขอราคาหลายรายการ จากนั้นกดอ่านคำขอราคา
2. กดอ่านคำขออีกครั้ง แล้วเลือกเพิ่มรายการในใบเดิม ร่างยังมี 2 บรรทัด แต่ยอดเปลี่ยนจาก 330 เป็น 660 บาท
3. กด **ย้อนกลับ** บน toast ภายใน 5 วินาที ระบบจะคืนร่างยอด 330 บาทและแสดงตัวเลือกเดิมอีกครั้ง ถ้าปล่อยให้หมดเวลา ระบบจะเก็บผลของการกระทำนั้นไว้

[ภาพตัวเลือกก่อนเปลี่ยนร่าง](docs/verification/issue-3-draft-choice.png) · [ภาพรวมรายการและ Undo toast](docs/verification/issue-3-after-append.png)

## Public demo AI quota

No login is required. Only use fictional names, phone numbers, and product requests. The live extractor allows up to `DEMO_AI_MAX_CALLS_PER_HOUR` provider attempts per running server instance (default: 20 per hour; 0 disables live AI). Failed provider attempts count; invalid requests and deterministic examples do not. This is a demo setting, not a product quota or a distributed guarantee: the counter resets on restart and is not shared by multiple instances.

When the live extractor returns HTTP 429, the page keeps the current draft and offers **ดูผลตัวอย่าง (ไม่เรียก AI)**. This runs a fixed catalog sample marked **ตัวอ่านจำลอง**, never the visitor's message. The same mode available for development remains separate: `QUOTE_EXTRACTOR=fixture` uses the deterministic reader and makes no live calls.

Verification: [quota notice and sample result in Edge](docs/verification/issue-7-quota-sample.png).

# Quote Desk · Fastwork demo

Issue #1: พิมพ์ขอราคาหรือเลือกข้อความตัวอย่าง แล้วดูร่างจากแคตตาล็อกสมมติ 3 ประเภท ราคามาจากแคตตาล็อกที่เลือกเท่านั้น ยังไม่ส่งใบเสนอราคา สร้างออเดอร์ หรือออก PDF

## Project structure

```text
app/
  page.js                  หน้ากรอกข้อความ เลือกแคตตาล็อก และแสดงร่าง
  layout.js                โครงหน้าหลัก
  style.css                รูปแบบ UI
  api/intake/route.js      POST: รับข้อความและรหัสแคตตาล็อก
lib/
  intake.mjs               เรียก LLM, ตรวจผล และจับคู่สินค้า/ราคา
  catalog.mjs              แคตตาล็อกสมมติและข้อความตัวอย่าง
test/
  intake.test.mjs          เกณฑ์รับคำขอและราคาด้วยตัวอ่านจำลอง
  typhoon-intake.test.mjs  ทดสอบกรณีผล LLM ผิดหรือข้อมูลไม่ครบ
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
| Frontend | React 19, Next.js App Router และ CSS |
| Backend | Next.js 16 Route Handler บน Node.js 22+ ตรวจข้อมูลและคำนวณราคา |
| Database | ไม่มีใน Phase 1: แคตตาล็อกอยู่ใน `lib/catalog.mjs`; ร่างอยู่ในหน่วยความจำของหน้าเว็บและหายเมื่อรีโหลด |
| LLM | `typhoon-v2.5-30b-a3b-instruct` ผ่าน Chat Completions API ฝั่งเซิร์ฟเวอร์ ใช้ภาษาไทยเป็นหลักและทดสอบอังกฤษพื้นฐาน |
| Phase 2 | วางแผนใช้ n8n เชื่อม LINE หรือ Google Sheets ผ่าน API เดิม ยังไม่รวมใน Issue #1 |

ข้อความที่ชัดเจนว่าเป็นการเช็กสต็อกหรือตามใบเดิมจะไม่เปิดร่างและไม่เรียก LLM โดยไม่จำเป็น สำหรับข้อความอื่น เซิร์ฟเวอร์ส่งข้อความและขอ JSON ที่มีเจตนา ชื่อ เบอร์ และรายการสินค้า ใช้ temperature 0 และเพดานรอ 25 วินาที โค้ดตรวจชนิดข้อมูลและฟิลด์ที่อนุญาต ตรวจที่มาของปริมาณ/หน่วยที่ใช้คิดราคา และไม่ให้ข้อความถามสต็อกหรือถามตามใบเดิมทับร่าง คำตอบ LLM ไม่ใช่แหล่ง SKU หรือราคา หากข้อมูลไม่ชัดให้คงร่างเดิมไว้หรือแสดงรายการที่ยังไม่คิดราคา Workflow ถามกลับหลายเทิร์นอยู่ใน Issue #2

## Run locally

```sh
npm ci
npm test
npm run dev
```

เปิด http://localhost:3000 ใช้ข้อมูลสมมติเท่านั้น สำหรับ Typhoon ให้ตั้ง `QUOTE_EXTRACTOR=typhoon` และ `TYPHOON_API_KEY` ใน `.env.local` ที่ Git ignore ไว้ ห้ามส่งคีย์ให้เบราว์เซอร์ ถ้าต้องการรันโดยไม่เรียก API ใช้ `QUOTE_EXTRACTOR=fixture` ซึ่ง UI ระบุว่าเป็นตัวอ่านจำลอง

ยังไม่เปิดโหมด Typhoon ให้คนภายนอกใช้จนกว่าจะมีการจำกัดการเรียก API ตาม Issue #7

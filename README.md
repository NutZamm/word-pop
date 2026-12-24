# Word Pop! — เกมล่าคำศัพท์

เว็บเกมฝึกจำคำศัพท์ภาษาอังกฤษ–ไทย พร้อมห้องเรียน เกมทบทวน คลังคำศัพท์ และบันทึกความคืบหน้า ขับเคลื่อนด้วย React, Vite และ Tailwind CSS

## เริ่มต้น

- ใช้ `npm run dev` เพื่อเปิดเซิร์ฟเวอร์พัฒนา
- ใช้ `npm run build` เพื่อตรวจและสร้างไฟล์สำหรับเผยแพร่
- ใช้ปุ่ม Run ใน FreeMilk เพื่อสร้าง Preview ล่าสุด

## ฟีเจอร์ที่คงไว้

- คลังคำศัพท์ CEFR A1–C2 พร้อมคำแปล คำอ่าน IPA และตัวอย่างสองภาษา
- ล่าคำศัพท์หลายรูปแบบ การ์ดท่องจำ จับคู่ศัพท์ และเติมคำในประโยค
- ห้องเรียน 9 หมวด พร้อมแบบฝึกและสรุปผล
- ค้นหา แยกเรื่อง รายการส่วนตัว และคำที่บันทึกไว้
- หน้าแรกแสดงเป้าหมายรายวัน สตรีค บทเรียน และรายการทบทวน โดยแยกหน้าเกมออกมาให้เลือกหมวด ตั้งค่า และเปิดโหมดฝึก
- โหมดล่าคำศัพท์มีรอบปกติ 10 ข้อและโหมดนิรันดร์ที่จบเมื่อหมดเวลา; ท้าทายรายวันยังคง 10 ข้อ
- XP เป้าหมายรายวัน ระดับความจำ ตารางกิจกรรม และระบบทบทวน
- อ่านออกเสียงด้วย Web Speech API และเสียงเอฟเฟกต์จาก Web Audio API
- ความคืบหน้าบันทึกใน `localStorage` ด้วยคีย์เดิม `wordpop_state_v1`
- เมนูหลัก 5 หน้า: หน้าแรก เรียน เกม คลัง และโปรไฟล์; ใช้แถบด้านล่างบนมือถือและเมนูด้านข้างบนจอใหญ่
- รองรับ Back/Forward, หน้าจอมือถือและเดสก์ท็อป, reduced motion และ safe area

## โครงสร้าง

- `index.html` — entry point ของ Vite
- `src/App.jsx` — route state และ composition หลักของ React
- `src/pages/LegacyPages.jsx` — หน้าจอเกมเดิมที่ mount ผ่าน React ระหว่างย้าย
- `src/components/` — คอมโพเนนต์ React เช่น เมนูหลักแบบปรับตามขนาดหน้าจอ
- `src/layouts/` — โครงแอป
- `src/hooks/` — runtime lifecycle และ route synchronization
- `src/data/routes.js` — metadata และ mapping ของ routes
- `src/services/legacyRuntime.js` — โหลด markup และเริ่ม runtime ตามลำดับ
- `src/styles/main.css` — Tailwind entry point และสไตล์ loading/error
- `src/styles/legacy.css` — CSS เดิมที่คงสี ฟอนต์ การ์ด motion และ responsive layout
- `src/assets/` — asset แบบเวกเตอร์ของ Word Pop!
- `public/legacy/` — markup และ game engine เดิมที่เก็บไว้เป็น compatibility layer
- `scripts/vocabularySchema.js` — แปลงคลังคำศัพท์ต้นฉบับเป็น schema ปัจจุบัน
- `migration-backup/` — snapshot ของไฟล์ต้นฉบับก่อน migration

## Compatibility layer

React/Vite เป็น entry point และเป็นเจ้าของ navigation shell กับการซิงก์ route แต่เกมและบทเรียนยังใช้ runtime DOM เดิมผ่าน `public/legacy/` เพื่อคงฟีเจอร์ครบและไม่เปลี่ยนข้อมูลที่บันทึกไว้ การย้ายนี้เก็บ HTML/CSS/JavaScript ต้นฉบับใน `migration-backup/` และคง storage key เดิมไว้ Vite แปลงคลังคำศัพท์จาก snapshot ต้นฉบับ แล้วเสิร์ฟที่ `/legacy/vocabulary-source.json` ทั้งในโหมดพัฒนาและ build โดยไม่ใส่ข้อมูลดิบซ้ำใน bundle ของ React

## Vocabulary schema

คลังคำศัพท์ทุกระเบียนที่เสิร์ฟมี `word`, `ipa`, `pronunciation_th`, `translation`, `part_of_speech`, `level`, `category`, `definition`, `example`, `example_translation`, `synonyms`, `antonyms` และ `audio_url` ฟิลด์ `category` เป็น array เพื่อรักษาหมวดหมู่ทั้งหมดของแต่ละคำ ส่วน `pronunciation_th` และ `audio_url` เป็น `null` และ `antonyms` เป็น array ว่าง เพราะต้นฉบับไม่มีข้อมูลเหล่านี้ ไม่ได้สร้างค่าขึ้นเอง

`migration-backup/vocabulary-source.json` เก็บ snapshot ต้นฉบับไว้ ส่วน runtime ยังคำนวณ ID จากคำภาษาอังกฤษตัวพิมพ์เล็กเหมือนเดิม เพื่อให้ progress, favorites และรายการเดิมที่ผูกกับ `wordpop_state_v1` ยังตรงกับคำเดิม

## แหล่งข้อมูล

คำศัพท์ CEFR, คำแปลไทย, ตัวอย่างประโยค และ IPA มาจากชุดข้อมูลสาธารณะ [`Gamezxz/flashcard`](https://github.com/Gamezxz/flashcard) (English vocabulary data, Oxford 5000 CEFR levels) โดยนำมาแมปหมวดหมู่และใช้เป็นคลังคำของเว็บนี้

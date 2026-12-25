# Word Pop! — เกมล่าคำศัพท์

เว็บเกมฝึกจำคำศัพท์อังกฤษ–ไทย พร้อมบทเรียน เกมทบทวน คลังคำศัพท์ และบันทึกความคืบหน้า ขับเคลื่อนด้วย React, Vite และ Tailwind CSS

## เริ่มต้น

- ใช้ `npm run dev` เพื่อเปิดเซิร์ฟเวอร์พัฒนา
- ใช้ `npm run build` เพื่อตรวจและสร้างไฟล์สำหรับเผยแพร่
- ใช้ปุ่ม Run ใน FreeMilk เพื่อสร้าง Preview ล่าสุด

## ฟีเจอร์

- คลังเริ่มต้น 60 คำ พร้อมระดับ CEFR คำแปล คำอ่าน และตัวอย่างที่มีอยู่ในแอป
- บทเรียนภาษาอังกฤษระดับ A1–C2 พร้อมแบบฝึก เกมทบทวน การค้นหา และรายละเอียดคำศัพท์
- ครอบครัวคำจากชุดข้อมูล CC0 ที่ผ่านตัวกรองความปลอดภัย พร้อมเกมท้าทาย
- บันทึกส่วนตัวสำหรับจด memory cue, คำโปรด รายการคำ และความคืบหน้า
- XP เป้าหมายรายวัน สตรีค ระดับความจำ ตารางกิจกรรม และระบบทบทวน
- อ่านออกเสียงด้วย Web Speech API และเสียงเอฟเฟกต์จาก Web Audio API
- ความคืบหน้าบันทึกใน `localStorage` ด้วยคีย์เดิม `wordpop_state_v1`; ฟีเจอร์ใหม่เพิ่มข้อมูลโดยไม่แทนที่ความคืบหน้าเดิม
- เมนูหลัก 5 หน้า: หน้าแรก เรียน เกม คลัง และโปรไฟล์ พร้อมแถบล่างบนมือถือและเมนูด้านข้างบนจอใหญ่
- รองรับ Back/Forward, หน้าจอมือถือและเดสก์ท็อป, reduced motion และ safe area

## โครงสร้าง

- `index.html` — entry point ของ Vite
- `src/App.jsx` — composition หลักของ React
- `src/components/` — คอมโพเนนต์ React เช่น เมนูหลักแบบปรับตามขนาดหน้าจอ
- `src/data/routes.js` — metadata และ mapping ของ routes
- `src/services/legacyRuntime.js` — โหลด markup และเริ่ม runtime ตามลำดับ
- `src/styles/legacy.css` — สี ฟอนต์ การ์ด motion และ responsive layout ของ Word Pop!
- `public/legacy/` — markup และ game engine เดิมที่เก็บไว้เป็น compatibility layer
- `scripts/wordFamilyCatalog.js` — ตรวจและกรองข้อมูล Linguabase ในขั้น build
- `scripts/buildVocabularyDatabase.js` — สร้างฐานข้อมูลคำศัพท์กลางแบบ chunk โดยยังไม่เชื่อมกับหน้าเว็บ
- `docs/VOCABULARY_DATABASE.md` — โครงสร้าง สิทธิ์ข้อมูล และวิธีสร้างฐานข้อมูลกลาง
- `data_sources/linguabase/` — อินพุต Linguabase CC0 ที่ต้องมีสำหรับ dev/build
- `data_sources/cefr-j/` — ไฟล์อ้างอิงที่ยังไม่ถูกใช้หรือเผยแพร่ในแอป
- `migration-backup/` — snapshot ของไฟล์ก่อน migration

## ข้อมูลคำศัพท์และความคืบหน้า

Runtime ใช้คลังเริ่มต้นใน `public/legacy/words.js` และคง ID ของคำเป็นภาษาอังกฤษตัวพิมพ์เล็ก การบันทึกเดิมใน `wordpop_state_v1` ยังคงเดิม; ข้อมูล family progress เพิ่มเป็นฟิลด์ใหม่เท่านั้น

`migration-backup/vocabulary-source.json` ยังคงแยกไว้เป็น snapshot และไม่ถูกอ่านหรือคัดลอกเข้าสู่ dev server หรือ build จนกว่าจะยืนยันสิทธิ์การเผยแพร่ได้ ไฟล์นี้ยังอยู่ในโฟลเดอร์สำรองของ repository จึงไม่ควรเผยแพร่ snapshot หรือ archive ที่มีไฟล์ดังกล่าวก่อนเคลียร์สิทธิ์

## แหล่งข้อมูลและสิทธิ์

- **Linguabase core** — `word_families.core.tsv.gzip`, `vocabulary.core.tsv.gzip` และ `scores_labels.core.tsv.gzip` เผยแพร่ภายใต้ CC0 1.0 Universal: [dataset card](https://huggingface.co/datasets/linguabase/linguabase) และ [license](https://creativecommons.org/publicdomain/zero/1.0/). Build สร้าง catalog เฉพาะครอบครัวของคำใน starter deck และคงสมาชิกที่อยู่ใน vocabulary core, `content_rating = G`, `sensitivity >= 4` และ `kid_appropriate >= 4` เท่านั้น คะแนนเป็นค่าประเมินจากโมเดล และความสัมพันธ์ใน family เป็นการจัดกลุ่มเชิง heuristic ไม่ใช่ข้อยืนยันทางนิรุกติศาสตร์
- **CEFR-J / Open Language Profiles** — ไฟล์ใน `data_sources/cefr-j/` เก็บไว้เพื่ออ้างอิงเท่านั้น; เงื่อนไขที่ตรวจพบยังไม่ชัดเจนพอสำหรับการ redistribute จึงไม่ใช้ใน runtime หรือ build
- **Octanove C1/C2** — ระบุ CC BY-SA 4.0; ยังไม่ใช้ใน runtime หรือ build
- **TGAT1** — ไม่ใส่แท็ก TGAT1 จนกว่าจะมีแหล่งข้อมูลที่ตรวจสอบสิทธิ์นำมาใช้ซ้ำได้
- **Gamezxz/flashcard** — สิทธิ์ของ snapshot เดิมยังไม่ยืนยัน; ไม่ใช้ใน runtime หรือ build และไม่มีการติดต่อผู้ให้ข้อมูล

ข้อความแปล คำอธิบาย ตัวอย่าง บทเรียน และแบบฝึกที่ Word Pop เขียนขึ้นเองจะคงแยกจากแหล่งข้อมูลภายนอก ไม่มีการนำคำแปลหรือ TGAT tag ที่ไม่มีหลักฐานมาเติมเอง

# หน้า SEO ของ Ahayo

หน้าสาธารณะให้คนเจอจาก Google แล้วลองแตกประโยค

- `/ci/[คำ]` เช่น `/ci/喜欢` — ความหมาย พินอิน ระดับ HSK ตัวอักษรในคำ คำที่เกี่ยวข้อง
- `/zi/[ตัวอักษร]` เช่น `/zi/我` — ส่วนประกอบ ที่มาของตัวอักษร คำศัพท์ที่ใช้ตัวนี้
- `/sitemap.xml` และ `/robots.txt`

ทุกหน้าดึงจากข้อมูลที่ตรวจสอบได้ในแอพ (พจนานุกรม HSK, Make Me a Hanzi) และคำแปลไทยในตาราง `gloss`
**ไม่มีการเรียก AI ตอนเปิดหน้า** ช่อง "ลองแตกประโยค" จะพาไปที่แอพหลัก (`/?s=...`) ซึ่งมีระบบโควตา AI ของตัวเองอยู่แล้ว

## กฎสำคัญ: Google เห็นเฉพาะหน้าที่ตรวจแล้ว

หน้าไหนจะถูกใส่ใน sitemap และให้ Google เก็บได้ ต้องมีแถวในตาราง `gloss` ที่ `lang = 'th'` และ `reviewed = true`
หน้าที่ยังไม่ได้ตรวจยังเปิดดูได้ แต่เป็น `noindex`

### วิธีตรวจคำแปล (ใน Supabase → SQL Editor)

ดูคำที่ยังไม่ได้ตรวจ:

```sql
select kind, key, text from gloss where lang = 'th' and reviewed = false and source = 'claude:seo-seed' order by kind, key;
```

แก้คำแปลที่ผิด:

```sql
update gloss set text = 'คำแปลใหม่' where lang = 'th' and kind = 'word' and key = '喜欢';
```

อนุมัติทีละคำ หรือทั้งหมดเมื่อตรวจครบแล้ว:

```sql
update gloss set reviewed = true where lang = 'th' and kind = 'word' and key = '喜欢';
update gloss set reviewed = true where lang = 'th' and source = 'claude:seo-seed';
```

ข้อมูลชุดแรก (HSK 1 จำนวน 50 คำ + ตัวอักษร 66 ตัว) อยู่ใน `supabase/seo_seed_th_hsk1.sql`

## ก่อนเปิดให้ Google เห็นจริง

1. ตั้งโดเมนของแบรนด์ แล้วตั้ง environment variable `NEXT_PUBLIC_SITE_URL` (เช่น `https://ahayo.app`) บน Vercel
2. Merge เข้า main
3. เชื่อม Google Search Console แล้วส่ง `/sitemap.xml`

# متجر «دار الجلابة — Dar El Djellaba» الإلكتروني (COD لـ 58 ولاية)

متجر إلكتروني خفيف وسريع (`React + Vite + Tailwind CSS`) مربوط بقاعدة بيانات **Supabase** الخاصة بتطبيق الهاتف (`dar-el-djellaba-anderson.apk`) مع أسعار توصيل **أندرسن / EcoTrack** الفعلية.

---

## 1. إعداد قاعدة البيانات في Supabase (مرّة واحدة)
1. افتح لوحة **Supabase → SQL Editor → New query**.
2. انسخ محتوى الملف `supabase/website_bridge.sql` بالكامل وشغّله (**Run**).
   - ينشئ Bucket الصور `product-images`.
   - ينشئ جدول `web_product_media` وجدول `web_orders` (بـ RLS صارم).
   - ينشئ دالة `get_public_catalog` (لا تكشف سعر الشراء أو المبيعات) ودالة `submit_web_order` (ترسل الطلبية للتطبيق بحالة `new` ومصدر `website`).
3. أنشئ حساب مدير من **Authentication → Users → Add user** لاستخدامه في صفحة `/admin-media`.

---

## 2. إعداد المتغيرات البيئية (`.env`)
انسخ `.env.example` إلى `.env` واملأ القيم الخمس:

```bash
cp .env.example .env
```

- `VITE_SUPABASE_URL`: رابط المشروع من `Project Settings → API`.
- `VITE_SUPABASE_ANON_KEY`: المفتاح العام `anon public`.
- `VITE_STORE_ID`: معرّف المتجر المطابق للتطبيق (الافتراضي `dar-djellaba-bba`).
- `VITE_WHATSAPP_NUMBER`: رقم الواتساب الدولي بدون `+` (مثال `213550123456`).
- `VITE_META_PIXEL_ID`: معرّف Meta Pixel (اختياري).

---

## 3. التشغيل المحلي والنشر المجاني (Vercel / Cloudflare Pages)

```bash
npm install
npm run dev     # تشغيل محلي
npm run build   # بناء نسخة الإنتاج في dist/
```

### النشر على Vercel:
1. ارفع مجلد `dar-el-djellaba-web` إلى GitHub أو استورده في [Vercel](https://vercel.com).
2. أضف المتغيرات الخمسة في **Settings → Environment Variables**.
3. اضغط **Deploy** (ملف `vercel.json` مضبوط تلقائياً لجميع الروابط).

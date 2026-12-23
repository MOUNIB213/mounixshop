# MounixShop — Your Digital Marketplace

منصة تجارة إلكترونية للمنتجات الرقمية والخدمات والاشتراكات: متجر عربي/إنجليزي
(RTL/LTR)، كتالوج ديناميكي من مزودين قابلين للتوسع (GoodKey أولًا)، حسابات
Supabase Auth، سلة وطلبات، محفظة بسجل معاملات، دفع يدوي بإثبات ودفع إلكتروني
بـWebhook موقّع، قسائم، تسليم رقمي مشفر، لوحة إدارة، وإشعارات.

## التشغيل الفوري (وضع تجريبي)

```bash
npm install
npm run dev        # http://localhost:3000  → يحوّل إلى /ar
```

دون أي مفاتيح يعمل المتجر كاملًا ببيانات محلية: تصفح، بحث، سلة، شراء من
محفظة تجريبية (100$) وتسليم فوري. الدخول التجريبي بأي بريد وكلمة مرور
(8 أحرف+)، والمشرف التجريبي: `admin@mounixshop.local`.
جرّب كود الخصم `WELCOME10`.

## ربط Supabase (الإنتاج)

1. أنشئ مشروعًا في Supabase (الخطة المجانية تكفي للبداية).
2. نفّذ `supabase/migrations/20261223000001_init.sql` في SQL Editor —
   ينشئ الجداول الأربعة عشر وRLS ودوال المحفظة الذرية ومشغّل إنشاء الملف.
3. فعّل Email Auth وتأكيد البريد من Authentication.
4. انسخ `.env.example` إلى `.env.local` واملأ:
   `NEXT_PUBLIC_SUPABASE_URL` و`NEXT_PUBLIC_SUPABASE_ANON_KEY` و
   `SUPABASE_SERVICE_ROLE_KEY` (خادمي فقط، لا يصل المتصفح أبدًا).
5. أول مشرف: سجّل حسابك في المتجر، ثم في SQL Editor:
   `update public.profiles set role='admin' where email='بريدك';`

## ربط GoodKey

املأ في `.env.local` (خادمي فقط):
`GOODKEY_API_BASE_URL` و`GOODKEY_API_KEY` و`STORE_MARGIN_PERCENT` (هامش الربح).
ثم من لوحة الإدارة اضغط «مزامنة المورد» لجلب المنتجات والتصنيفات إلى قاعدة
البيانات. الشراء يستعمل `GET /quote` قبل الدفع و`POST /orders` مع `request_id`
ثابت يمنع الشراء المكرر، ويُحفظ `order_public_id`.

> ملاحظة: أشكال حقول GoodKey في `src/lib/providers/goodkey.ts` مبنية على
> المواصفات (quote/orders/coupons) وبقراءة دفاعية للحقول؛ راجعها مقابل وثائق
> GoodKey الحية عند وصول المفتاح وعدّل التسميات إن اختلفت.

## إضافة مزود جديد مستقبلًا

أنشئ صنفًا يطبّق `ProviderAdapter` في `src/lib/providers/` وأضفه إلى
`registry.ts`. المتجر والطلبات والمحفظة والإدارة لا تتغير.

## النشر على Vercel

1. ارفع المشروع إلى GitHub ثم استورده في Vercel (Framework: Next.js).
2. أضف متغيرات البيئة نفسها في إعدادات المشروع.
3. ولّد مفتاح تشفير التسليم: `openssl rand -base64 32` وضعه في
   `DELIVERY_ENCRYPTION_KEY`، وسر توقيع بوابة الدفع في `PAYMENT_WEBHOOK_SECRET`.
4. انشر، ثم زامِن المورد من لوحة الإدارة.

## الأمان

- مفاتيح GoodKey وService Role وWebhook على الخادم فقط.
- أسعار موثوقة من الخادم (quote جديد لكل طلب)، لا أسعار من المتصفح.
- `request_id` فريد لكل طلب: إعادة المحاولة لا تشتري مرتين.
- بيانات التسليم مشفرة AES-256-GCM ومقيدة بمالك الطلب (RLS + فحص خادمي).
- المحفظة سجل معاملات ذري (`wallet_apply`)، لا حقل رصيد قابل للتحرير.
- Webhook الدفع يتحقق من توقيع HMAC ويعالج كل حدث مرة واحدة؛ رجوع العميل
  لصفحة نجاح ليس دليل دفع.
- Zod لكل المدخلات، Rate limiting على المسارات الحساسة، سجل إداري لكل إجراء.

## حدود صريحة

- الوضع التجريبي ذاكرة مؤقتة: الطلبات والمحفظة التجريبية تُصفَّر عند إعادة
  تشغيل الخادم، ولا تصلح للإنتاج.
- رفع إثبات الدفع يحفظ اسم الملف حاليًا؛ التخزين الفعلي يحتاج Supabase
  Storage bucket خاصًا (يُضاف عند الربط).
- بوابة الدفع الإلكتروني: مسار Webhook جاهز وموقّع، وحقول الحمولة تُكيَّف
  مع وثائق البوابة المختارة (Stripe أو غيرها) عند التعاقد.
- إشعارات البريد: الإشعارات داخل المنصة جاهزة؛ إرسال البريد يحتاج مزودًا
  (Resend/SMTP) يُربط في `src/lib/services/notifications.ts`.
- Rate limiting داخل الذاكرة لكل نسخة خادم؛ عند التوسع الكبير انقله إلى Redis.
- الصور مولدة أصلية للمشروع في `public/images/` وتتفاعل مع السكرول
  (GSAP ScrollTrigger parallax) مع احترام تقليل الحركة.

## البنية

```
src/app/[locale]/     صفحات ar/en: الرئيسية، المنتجات، السلة، الدفع، الحساب، الإدارة
src/app/api/          products, quote, orders, wallet, payments, coupons, admin
src/lib/providers/    ProviderAdapter + GoodKey + Demo + registry
src/lib/services/     catalog, orders, wallet, coupons, notifications
src/lib/supabase/     عملاء الخادم والمتصفح والإدارة
supabase/migrations/  SQL كامل مع RLS
public/images/        خلفيات مولدة أصلية
```

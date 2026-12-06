# المرجع التقني

ازاي كل جزء اتعمل في المشروع شغال، وفين ملفاته. سجل التغييرات في [CHANGELOG.md](CHANGELOG.md)، والوضع الحالي في [STATUS.md](STATUS.md).

## نظرة عامة

| الجزء | التقنية | الاستضافة |
|---|---|---|
| `front/` | Next.js 15 (App Router) + next-intl (ar/en) + Tailwind v4 + SCSS | Vercel: `mimo-flame.vercel.app` |
| `back/` | Express + Mongoose (المدخل `back/api/index.js`) | Vercel: `mimo-back.vercel.app` |
| قاعدة البيانات | MongoDB Atlas (إنتاج) / MongoDB محلي (تطوير) | — |
| الصور | Cloudinary | — |

- أي push على `main` في GitHub بينزّل الاتنين تلقائيًا على Vercel (حوالي دقيقة ونص).
- كل طلبات `/api` لازم يكون فيها header اسمه `lang` (`ar` أو `en`).
- كل `/api/dashboard/*` محمي بـ JWT (`Authorization: Bearer <accessToken>`)، والتوكن بييجي من `POST /api/auth/login`.

---

## التشغيل المحلي

```bash
npm run install:all   # مرة واحدة: يسطّب الباك والفرونت
npm run seed          # مرة واحدة: بيانات تجريبية في MongoDB المحلي
npm run dev           # يشغّل MongoDB + الباك (5000) + الفرونت
```

- `npm run dev` بيشغّل التلاتة مع بعض بـ `concurrently` (`package.json` في الفولدر الرئيسي).
- MongoDB المحلي متسطّب في `%USERPROFILE%\mongodb-9`، وبياناته في `%USERPROFILE%\mongodb-data`.
- أدمن البيانات التجريبية: `admin` / `admin123`. **محلي فقط**، وبيتعمل بـ `back/scripts/seedLocal.js`.
- محافظة الزائر محليًا: Vercel مش بيبعت headers الموقع، فالقيمة بتيجي من متغير `DEV_REGION` في `front/.env`. لو مش موجود بتبقى الغربية.
- `back/lib/db.js`: محليًا على ويندوز بيستخدم DNS ‎8.8.8.8/1.1.1.1 عشان `mongodb+srv://` يشتغل. الإعداد ده مش بيتطبق على Vercel.

---

## المحافظات (Regions)

**الأكواد:** 27 محافظة بأكواد ISO 3166-2:EG، زي `C` القاهرة و`GH` الغربية و`ALX` الإسكندرية. وهي نفس الأكواد اللي Vercel بيبعتها في `x-vercel-ip-country-region`.

| الملف | الدور |
|---|---|
| `back/lib/regions.js` | القائمة + `normalizeRegion` + `parseRegions` + `parseRegionExpenses` |
| `front/src/utils/regions.ts` | نفس القائمة للفرونت، و**لازم تفضل مطابقة لملف الباك** + `DEFAULT_REGION = 'GH'` + اسم الكوكي `region` |
| `front/src/utils/visitorRegion.ts` | تحديد محافظة الزائر على السيرفر |
| `front/src/context/RegionContext.tsx` | بيوصّل المحافظة لمكونات الـ client |
| `front/src/components/RegionFilter.tsx` | قائمة الاختيار ببحث اللي فوق الباقات |
| `back/routes/regionRoutes.js` | `GET /api/regions` |

**ترتيب تحديد محافظة الزائر** (`getVisitorRegion`):
1. كوكي `region`: الزائر اختارها بنفسه، وبتتحفظ سنة.
2. headers الـ IP من Vercel، بشرط إن الدولة مصر.
3. `DEV_REGION`، وده في التطوير بس.
4. الافتراضي: الغربية `GH`.

**الباقة:**
- الحقل `regions: [String]`. لو فاضي، الباقة لكل المحافظات.
- `GET /api/home/packages?region=GH` بيرجّع الباقات العامة وباقات المحافظة.
- من غير `region` بيرجّع كل الباقات النشطة، ودي اللي الـ sitemap بيستخدمها.

---

## مصروفات المحافظات

**التخزين:** الحقل `regionExpenses` في `back/models/Package.js`، ونوعه Map من كود المحافظة لرقم. مثال: `{ "GH": 150, "C": 200 }`. المحافظة اللي مش موجودة فيه أو قيمتها 0 مفيش عليها مصروفات.

**الداش بورد:**
- **ملفات الواجهة:** `PackageModal.tsx` و`dash-packages/page.tsx`.
- **الإرسال:** بيبعت `regionExpenses` كـ JSON في FormData.
- **اللي بيتبعت:**
  - القيم الأكبر من 0 بس.
  - للمحافظات اللي الباقة ظاهرة فيها بس.
- **السيرفر:**
  - `parseRegionExpenses` بيتأكد من الأكواد والأرقام.
  - القيمة السالبة أو الكود الغلط بيرجّعوا 400.
  - الصفر بيتشال.
- **الحقل القديم:** `expenses` (القيمة الواحدة) بيتمسح من الباقة أول ما تتحفظ بالنظام الجديد.

**الزائر:** الدالة `toPublic(pkg, regionCode)` في `back/routes/home/packageRoutes.js`:
- `price` بيتحسب كده: السعر الأصلي + مصروفات محافظة الزائر.
- `regionExpenses` و`expenses` بيتمسحوا من الرد، فمستحيل يوصلوا للمتصفح.
- `offer` فاضل خصم زي ما هو، والسعر المعروض = `price - offer`.

**مين بيبعت المحافظة:**

| المكان | الطريقة |
|---|---|
| الرئيسية و"كل الباقات" | `?region=<code>` (فلترة + سعر) |
| تفاصيل الباقة `[slug]/page.tsx` | `region` في body طلب `POST /api/home/packages/details` |
| فورم الحجز `BookingForm.tsx` | `?priceRegion=<code>` (سعر بس، من غير فلترة) |
| الـ sitemap والطلبات من غير محافظة | السعر الأصلي من غير مصروفات |

---

## تخفيف الصور

- **وقت الرفع (`back/middleware/cloudinaryUpload.js`):**
  - `createUploadMiddleware` بقى بيستخدم storage مخصوص (`CompressedCloudinaryStorage`) بدل `multer-storage-cloudinary`، ونفس الـ `file.path` = رابط Cloudinary، فالـ routes متغيرتش.
  - `compressImage(buffer)` بـ `sharp`: لو الملف ≤ `MAX_IMAGE_BYTES` (750KB) بيرجع زي ما هو؛ غير كده resize (2000 ← 1600 ← 1280 ← 1024) × جودة WebP (85 ← 45) لحد ما يبقى ≤ 750KB.
  - `uploadBufferToCloudinary` بيضغط برضو.
  - المسموح: `image/jpeg`، `image/png`، `image/webp`.
- **`back/lib/imageUrl.js`:**
  - `optimizeImage(url)` بيضيف `c_limit,w_2000,h_2000,q_auto:eco,f_webp/` بعد `/image/upload/` في روابط Cloudinary.
  - الرابط اللي عليه تحويل أصلًا أو اللي مش من Cloudinary بيرجع زي ما هو.
- **اتطبق على الـ endpoints العامة بس:**
  - الباقات: `/api/home/packages` و`/details`.
  - السلايدر: `/api/home/sliders`، ما عدا `?all=true`.
  - صور الباقات المخصصة: `showHome`.
  - الشركاء `/api/partners`، اللوجو `/api/logos`، التعليقات `/api/comments`.
- **الداش بورد** لسه بيستلم الرابط الأصلي، والصورة الأصلية على Cloudinary زي ما هي.
- **في الفرونت:**
  - `quality={80}` بدل 100.
  - `priority` على أول سلايد بس، وأول 3 كروت في "كل الباقات".
  - الأيقونة `front/public/small.png` بقت 192×192.

---

## ترتيب السلايدر بالسحب

- **الواجهة:** `front/src/app/[locale]/(dashboard)/slider/page.tsx`، والسحب معمول بـ HTML5 Drag & Drop من غير مكتبة.
  - العنصر اللي بيتسحب (`draggable`) هو الصورة بس، وصورة السحب (`setDragImage`) هي الصف كله.
  - `dragover` بيعلّم الصف المستهدف (`overId`) من غير ما يغيّر الترتيب.
  - `drop` على صف بيعمل **تبديل** بين الصفين (swap) ويحفظ؛ لو الحفظ فشل الترتيب بيرجع. الإفلات برّه الجدول أو Esc = مفيش تغيير.
- **الـ API:** `PUT /api/dashboard/sliders/reorder` في `back/routes/dashboard/sliderRoutes.js`:
  - الـ body: `{ "ids": ["<id>", ...] }` بترتيب العرض.
  - لازم يكون فيه **كل** السلايدرات ومن غير تكرار. لو لأ، بيرجع 400 ("قائمة السلايدر تغيّرت…").
  - بيعمل `bulkWrite` ويحط `sort` من 1 لـ N، ويرجّع القائمة الجديدة.
  - متعرّف قبل `PUT /:id` عشان كلمة `reorder` متتقريش على إنها id.

---

## إحصائيات الداش بورد

- **`GET /api/dashboard/stats`:** في `back/routes/dashboard/statsRoutes.js`، ومحمي بتسجيل الدخول. بيرجّع:
  - **`packages`:**
    - الأعداد: `total`، `active`، `mostseller`، `withOffer`، `withExpenses`، `nationwide`.
    - الأسعار: `minPrice`، `maxPrice`، `avgPrice` (بعد الخصم).
    - `byRegion`: عدد الباقات النشطة اللي زائر كل محافظة يشوفها.
  - **`sliders`:** `total` و`active`.
  - **`comments`:**
    - الأعداد: `total`، `published`، `pending`، `avgRate`.
    - `rates`: عدد كل تقييم، من 1 لـ 5 نجوم.
    - `monthly`: عدد التعليقات في آخر 6 شهور.
    - `recent`: آخر 5 تعليقات.
  - **`partners`** و**`customSections`**.
- **الواجهة:** `front/src/app/[locale]/(dashboard)/dash-home/page.tsx`.

---

## SEO

- **`front/src/utils/seo.ts`:** فيه `SITE_URL` و`pageAlternates(locale, path)`، ودي بتعمل canonical وhreflang (ar/en/x-default) لكل صفحة.
- **`front/src/app/sitemap.ts`:** الصفحات الثابتة + الباقات، والروابط العربي بالـ slug الصحيح.
- **`front/src/app/robots.ts`:** بيمنع `/ar/mimo` و`/en/mimo` (تسجيل الدخول) و`/*/dash-`.

---

## الـ Endpoints اللي اتضافت أو اتغيرت

| Method | المسار | الحماية | الوصف |
|---|---|---|---|
| GET | `/api/regions` | عام | قائمة المحافظات |
| GET | `/api/home/packages?region=&priceRegion=` | عام | الباقات، فلترة وسعر بالمحافظة |
| POST | `/api/home/packages/details` | عام | `{ packageId, region? }` |
| POST/PUT | `/api/dashboard/packages[/:id]` | أدمن | بيقبل `regions` و`regionExpenses` (JSON) |
| PUT | `/api/dashboard/sliders/reorder` | أدمن | حفظ ترتيب السلايدر |
| GET | `/api/dashboard/stats` | أدمن | إحصائيات الصفحة الرئيسية للداش بورد |

# خبرنام | Khabarnam

نسخه 1.0.0 — خبرخوان فارسی راست‌به‌چپ و قابل نصب (PWA)، روی Cloudflare Workers به همراه Static Assets.

## امکانات
- دریافت و تجمیع خبرهای RSS فارسی از BBC Persian و DW Persian
- API خبری در مسیر `/api/news` با اجرای مستقیم در Worker
- دسته‌بندی اولیه، جست‌وجوی تیتر و خلاصه، خبر فوری
- ذخیره خبرها و ثبت پربازدیدها در همان مرورگر
- پوسته روشن/تاریک، طراحی واکنش‌گرا و PWA

## استقرار
این مخزن برای **Cloudflare Workers** تنظیم شده است، نه Cloudflare Pages.
تنظیمات پروژه در `wrangler.toml` قرار دارد:
- ورودی Worker: `src/index.js`
- فایل‌های ثابت: پوشه `public/`
- binding فایل‌های ثابت: `ASSETS`
- مسیر API: `/api/news`

در پروژه Worker متصل به GitHub، شاخه تولید `main` باشد و فرمان انتشار `npx wrangler deploy` اجرا شود. فرمان build لازم نیست. از آنجا که Worker از قبل در حساب Cloudflare با نام `khabarnam` ساخته شده، همین نام در تنظیمات حفظ شده است.

## اجرای محلی
```bash
npm install --save-dev wrangler
npx wrangler dev
```

## ساختار
- `src/index.js`: Worker و API تجمیع RSS
- `public/index.html`, `public/styles.css`, `public/app.js`: رابط کاربری
- `public/manifest.webmanifest`, `public/sw.js`, `public/icon.svg`: PWA
- `wrangler.toml`: تنظیمات استقرار Workers و Static Assets

## نکات
- اگر یکی از منابع RSS از دسترس خارج شود، خبرهای منبع دیگر حفظ می‌شوند.
- اگر هر دو منبع پاسخ معتبر ندهند، API پاسخ 503 و وضعیت منابع را برمی‌گرداند.
- دسته‌بندی با کلیدواژه انجام می‌شود و ممکن است دقیق نباشد.
- پربازدید و ذخیره‌ها محلی و مخصوص همان مرورگر هستند.
- خبرنام متن کامل مطالب را بازنشر نمی‌کند و برای مطالعه کامل به منبع اصلی پیوند می‌دهد.
- این نسخه به API پولی، کلید مخفی یا اطلاعات کارت بانکی نیاز ندارد.

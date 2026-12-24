# خبرنام | Khabarnam

نسخه آزمایشی **0.0.1** — یک خبرخوان فارسی راست‌به‌چپ و قابل نصب (PWA)، مناسب انتشار روی Cloudflare Pages.

## امکانات
- نمایش خبرهای RSS فارسی از BBC Persian و DW Persian
- دسته‌بندی اولیه خبرها، جست‌وجوی عنوان/خلاصه و نوار خبر فوری
- ذخیره خبرها و ثبت پربازدیدهای محلی در مرورگر
- پوسته روشن/تاریک و طراحی واکنش‌گرا
- Service Worker برای cache فایل‌های اصلی و تجربه بهتر هنگام قطع اینترنت

## استقرار رایگان روی Cloudflare Pages
1. در Cloudflare وارد **Workers & Pages** شوید.
2. **Create application → Pages → Connect to Git** را انتخاب کنید.
3. مخزن GitHub با نام `sardardiiba-cyber/khabarnam` را متصل کنید.
4. Framework preset را روی **None** بگذارید.
5. Build command را خالی بگذارید و Build output directory را روی `.` (ریشه مخزن) قرار دهید.
6. Deploy را اجرا کنید. مسیر `functions/api/news.js` به صورت Pages Function روی `/api/news` منتشر می‌شود.

## اجرای محلی
با Wrangler:
```bash
npm install --save-dev wrangler
npx wrangler pages dev .
```

## نکات نسخه آزمایشی
- منابع RSS ممکن است گاهی کند، محدود یا از دسترس خارج شوند؛ تابع API در صورت خطای یکی از منابع، نتایج منبع دیگر را نگه می‌دارد.
- برچسب دسته‌بندی فعلاً با قواعد کلیدواژه‌ای تعیین می‌شود و ممکن است اشتباه باشد.
- «پربازدید» فقط تعداد بازکردن لینک در همان مرورگر است و آمار سراسری کاربران نیست.
- ذخیره‌ها و تنظیم پوسته در حافظه محلی همان مرورگر نگهداری می‌شوند.
- این نسخه محتوای کامل خبر را بازنشر نمی‌کند؛ برای متن کامل به سایت منبع پیوند می‌دهد.
- این پروژه API پولی، کلید مخفی یا اطلاعات کارت بانکی نیاز ندارد. شرایط و سهمیه رایگان سرویس‌های ثالث ممکن است تغییر کند.

## ساختار
- `index.html`, `styles.css`, `app.js`: رابط کاربری
- `functions/api/news.js`: تجمیع RSS در Cloudflare Pages Function
- `manifest.webmanifest`, `sw.js`, `icon.svg`: قابلیت نصب PWA


## انتشار خودکار
هر commit روی شاخه `main` باید در صورت فعال بودن Git integration یک deployment جدید در Cloudflare Pages ایجاد کند. وضعیت نهایی را در داشبورد Cloudflare بخش Deployments بررسی کنید.

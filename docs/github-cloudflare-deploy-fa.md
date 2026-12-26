# راه‌اندازی انتشار خودکار خبرنام در Cloudflare

این راهنما فقط برای مخزن `sardardiiba-cyber/khabarnam` است.

## ۱. ساخت API Token در Cloudflare

1. وارد داشبورد Cloudflare شوید: https://dash.cloudflare.com/profile/api-tokens
2. گزینه **Create Token** را انتخاب کنید.
3. از قالب **Custom token** استفاده کنید.
4. مجوز زیر را اضافه کنید:
   - **Account** → **Workers Scripts** → **Edit**
5. در بخش Account Resources فقط حساب Cloudflare مربوط به خبرنام را انتخاب کنید.
6. توکن را بسازید و مقدار آن را همان لحظه کپی کنید. این مقدار محرمانه است؛ آن را در چت یا کد پروژه قرار ندهید.

اگر Cloudflare هنگام انتشار مجوز دیگری را صریحاً گزارش کرد، فقط همان مجوز لازم را به توکن اضافه کنید؛ از توکن Global API Key استفاده نکنید.

## ۲. پیدا کردن Account ID

1. وارد داشبورد Cloudflare شوید: https://dash.cloudflare.com/
2. حساب موردنظر را باز کنید.
3. در صفحه Overview، مقدار **Account ID** را از بخش API یا مشخصات حساب کپی کنید.

## ۳. ثبت دو مقدار در GitHub

به این صفحه بروید:
https://github.com/sardardiiba-cyber/khabarnam/settings/secrets/actions

در بخش **Repository secrets**، گزینه **New repository secret** را بزنید و این دو Secret را جداگانه بسازید:

| Name | Secret |
|---|---|
| `CLOUDFLARE_API_TOKEN` | توکن ساخته‌شده در Cloudflare |
| `CLOUDFLARE_ACCOUNT_ID` | شناسه حساب Cloudflare |

نام‌ها باید دقیقاً همین باشند. مقدارها را در فایل، Issue یا چت منتشر نکنید.

## ۴. اجرای انتشار

پس از ثبت هر دو Secret، به این صفحه بروید:
https://github.com/sardardiiba-cyber/khabarnam/actions/workflows/cloudflare-deploy.yml

گزینه **Run workflow** را انتخاب کنید و شاخه `main` را اجرا کنید. همچنین تغییرات بعدی در `src/` یا `public/` به‌صورت خودکار انتشار را اجرا می‌کنند.

Workflow در صورت نبودن هرکدام از Secretها اکنون با خطای واضح متوقف می‌شود؛ دیگر اجرای سبزِ گمراه‌کننده با پیام «انتشار رد شد» نخواهیم داشت.

## ۵. بررسی انتشار

پس از موفقیت Workflow، این نشانی‌ها را باز کنید:

- https://khabarnam.sardardiiba.workers.dev/version.json
- https://khabarnam.sardardiiba.workers.dev/api/health

نسخه و پاسخ سلامت باید با آخرین تغییرات مطابقت داشته باشند. موفقیت Workflow به‌تنهایی جای بررسی پاسخ زنده Worker را نمی‌گیرد.


## روش جایگزین بدون API Token (پیشنهادی)

اگر واردکردن API Token در GitHub Secrets مشکل دارد، از اتصال مستقیم Git در خود Cloudflare Workers استفاده کنید. این روش به `CLOUDFLARE_API_TOKEN` و `CLOUDFLARE_ACCOUNT_ID` در GitHub Secrets نیاز ندارد؛ Cloudflare با اپ رسمی GitHub به مخزن متصل می‌شود.

1. وارد داشبورد Cloudflare شوید و به **Workers & Pages** بروید.
2. Worker موجود با نام دقیق `khabarnam` را باز کنید.
3. به **Settings → Builds** بروید.
4. در بخش Git Repository روی **Connect** بزنید.
5. GitHub را انتخاب و اپ **Cloudflare Workers & Pages** را مجاز کنید.
6. دسترسی اپ را فقط به مخزن `sardardiiba-cyber/khabarnam` محدود کنید (Only select repositories).
7. شاخه `main` را انتخاب کنید. ریشه پروژه همان ریشه مخزن است؛ فایل `wrangler.toml` در همان مسیر قرار دارد.
8. دستور Deploy را `npx wrangler deploy` قرار دهید و تنظیمات را ذخیره کنید.
9. پس از اتصال، هر commit روی `main` به‌صورت خودکار build و deploy می‌شود.

نام Worker در داشبورد باید دقیقاً `khabarnam` باشد. اتصال را به‌عنوان Worker موجود انجام دهید؛ Worker تازه‌ای با نام دیگر نسازید تا آدرس فعلی تغییر نکند. پس از build، نسخه را از `/version.json` و سلامت سرویس را از `/api/health` بررسی کنید.

مستندات رسمی:
- https://developers.cloudflare.com/workers/ci-cd/builds/
- https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/

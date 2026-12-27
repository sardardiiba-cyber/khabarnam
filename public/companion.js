const $=s=>document.querySelector(s);
const issueKey="khabarnam:companion:issues:v1";
function readIssues(){try{const x=JSON.parse(localStorage.getItem(issueKey)||"[]");return Array.isArray(x)?x:[]}catch{return[]}}
function renderIssues(){const list=readIssues();$("#issueList").innerHTML=list.length?list.map(x=>'<div class="issue"><b>'+escapeHtml(x.text)+'</b><small>'+escapeHtml(x.severityLabel)+' · '+new Date(x.createdAt).toLocaleString("fa-IR")+'</small></div>').join(""):'<p class="muted">هنوز گزارشی ثبت نشده است.</p>'}
function escapeHtml(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
async function check(){const btn=$("#runCheck"),out=$("#results"),status=$("#checkStatus"),dot=$("#statusDot");btn.disabled=true;btn.textContent="در حال بررسی…";out.innerHTML="";status.textContent="در حال خواندن نسخه و وضعیت سرویس…";dot.className="status-dot";
const checks=[];
try{const [healthRes,versionRes]=await Promise.all([fetch("/api/health",{cache:"no-store"}),fetch("/version.json",{cache:"no-store"})]);if(!healthRes.ok)throw new Error("Health API پاسخ موفق نداد: "+healthRes.status);if(!versionRes.ok)throw new Error("فایل نسخه پاسخ موفق نداد: "+versionRes.status);const health=await healthRes.json(),version=await versionRes.json();
checks.push({title:"پاسخ سرویس",ok:true,detail:"Health API با کد "+healthRes.status+" پاسخ داد."});
checks.push({title:"هماهنگی نسخه",ok:String(health.version)===String(version.version),detail:"نسخه API: "+health.version+" · نسخه فایل PWA: "+version.version});
checks.push({title:"دسترسی هوش مصنوعی",ok:!!health.aiAvailable,detail:health.aiAvailable?"اتصال AI در محیط Worker موجود است.":"اتصال AI در محیط Worker شناسایی نشد."});
checks.push({title:"پایگاه داده",ok:!!health.databaseAvailable,detail:health.databaseAvailable?"اتصال D1 شناسایی شد.":"اتصال D1 شناسایی نشد؛ امکانات وابسته ممکن است غیرفعال باشند."});
checks.push({title:"منابع تعریف‌شده",ok:Number(health.feedCount)>0,detail:"تعداد فیدهای تعریف‌شده: "+health.feedCount+" · منابع تأییدشده: "+health.approvedSourceCount});
dot.className="status-dot "+(checks.every(x=>x.ok)?"ok":"bad");status.textContent="بررسی در "+new Date().toLocaleString("fa-IR")+" انجام شد. این نتیجه فقط سلامت پایه را می‌سنجد، نه صحت تک‌تک خبرها یا پخش ویدئو.";
}catch(e){checks.push({title:"دریافت وضعیت سرویس",ok:false,detail:e.message||String(e)});dot.className="status-dot bad";status.textContent="بررسی کامل نشد؛ خطای ارتباط یا پاسخ سرور رخ داد."}
out.innerHTML=checks.map(x=>'<div class="result"><b>'+(x.ok?"✓ ":"⚠ ")+escapeHtml(x.title)+'</b><small>'+escapeHtml(x.detail)+'</small></div>').join("");btn.disabled=false;btn.textContent="↻ اجرای دوباره بررسی"}
$("#runCheck").addEventListener("click",check);
$("#saveIssue").addEventListener("click",()=>{const text=$("#issueText").value.trim();if(!text){$("#issueStatus").textContent="ابتدا شرح ایراد را بنویسید.";return}const severity=$("#issueSeverity").value,labels={critical:"بحرانی",high:"زیاد",medium:"متوسط",low:"کم"};const list=readIssues();list.unshift({text,severity,severityLabel:labels[severity],createdAt:new Date().toISOString()});try{localStorage.setItem(issueKey,JSON.stringify(list.slice(0,100)));$("#issueText").value="";$("#issueStatus").textContent="گزارش روی همین دستگاه ذخیره شد؛ هنوز به سرور یا مخزن ارسال نشده است.";renderIssues()}catch{$("#issueStatus").textContent="فضای ذخیره‌سازی دستگاه در دسترس نیست."}});
renderIssues();
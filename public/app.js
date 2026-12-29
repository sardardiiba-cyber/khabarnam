const $=s=>document.querySelector(s);
const stored=(key,fallback)=>{try{const value=JSON.parse(localStorage.getItem(key));return value??fallback;}catch{return fallback;}};
const state={homeOrder:stored("khabarnam:homeOrder",["all","iran","world","tech","economy","sport"]),reorderMode:false,items:[],category:"all",query:"",view:"home",saved:new Set((Array.isArray(stored("khabarnam:saved",[]))?stored("khabarnam:saved",[]):[])),clicks:stored("khabarnam:clicks",{}),read:new Set((Array.isArray(stored("khabarnam:read",[]))?stored("khabarnam:read",[]):[])),article:null,messageType:null,messageItems:[],messageChannels:[],messageLoading:false,messageError:"",nextCursor:0,hasMore:false,loadingMore:false,featured:[],user:null,displayMode:localStorage.getItem("khabarnam:viewMode")||"single",hiddenSources:new Set(JSON.parse(localStorage.getItem("khabarnam:hiddenSources")||"[]")),retryCount:0,retryAt:0};
const categories={iran:"ایران",world:"جهان",tech:"فناوری",economy:"اقتصاد",sport:"ورزش",general:"عمومی"};
const homeCategoryOptions=[["all","همه"],["iran","ایران"],["world","جهان"],["tech","فناوری"],["economy","اقتصاد"],["sport","ورزش"]];
function renderCategoryTabs(){
 const nav=$("#categoryTabs");if(!nav)return;
 const allowed=new Set(homeCategoryOptions.map(x=>x[0]));
 let order=Array.isArray(state.homeOrder)?state.homeOrder.filter((x,i,a)=>allowed.has(x)&&a.indexOf(x)===i):[];
 for(const [key] of homeCategoryOptions)if(!order.includes(key))order.push(key);
 state.homeOrder=order;
 const tab=(key,label,view="home")=>'<span class="tab-wrap"><button type="button" class="tab '+((state.view===view&&(view!=="home"||state.category===key))?"active":"")+'" data-category="'+key+'"'+(view!=="home"?' data-view="'+view+'"':'')+'>'+label+'</button>'+(state.reorderMode&&view==="home"?'<span class="tab-order-controls"><button type="button" data-order-move="up" data-order-key="'+key+'" aria-label="انتقال '+label+' به بالا" '+(order.indexOf(key)===0?'disabled':'')+'>↑</button><button type="button" data-order-move="down" data-order-key="'+key+'" aria-label="انتقال '+label+' به پایین" '+(order.indexOf(key)===order.length-1?'disabled':'')+'>↓</button></span>':'')+'</span>';
 nav.innerHTML='<button type="button" class="tab featured-tab '+(state.view==="featured"?"active":"")+'" data-category="all" data-view="featured">✦ اخبار برگزیده</button>'+order.map(key=>{const item=homeCategoryOptions.find(x=>x[0]===key);return tab(item[0],item[1]);}).join("")+tab("all","ذخیره‌ها","saved")+'<button type="button" class="tab home-layout-toggle '+(state.reorderMode?"active":"")+'" data-home-layout-toggle>'+(state.reorderMode?"پایان چیدمان":"چیدمان")+'</button>';
}

const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const faText=value=>String(value??"").normalize("NFC").replace(/[يى]/g,"ی").replace(/ك/g,"ک").replace(/ـ/g,"").replace(/[\u200B\u200E\u200F\uFEFF]/g,"").replace(/[ \t]+/g," ").trim();
function decodeEntities(value){const el=document.createElement("textarea");let out=String(value??"");for(let i=0;i<5;i++){el.innerHTML=out;const next=el.value;if(next===out)break;out=next;}return out;}
function timeAgo(v){const t=Date.parse(v||"");if(!Number.isFinite(t))return"تازه";const m=Math.max(0,Math.floor((Date.now()-t)/60000));return m<60?m+" دقیقه پیش":m<1440?Math.floor(m/60)+" ساعت پیش":Math.floor(m/1440)+" روز پیش";}
const receivedTimesKey="khabarnam:firstReceivedAt:v1";
function stampReceived(items){
 let saved={};try{saved=JSON.parse(localStorage.getItem(receivedTimesKey)||"{}");if(!saved||typeof saved!=="object"||Array.isArray(saved))saved={};}catch{}
 const now=Date.now();
 for(const item of items){if(!item||!item.id)continue;let first=Number(saved[item.id]);if(!Number.isFinite(first)||first<=0){const serverTime=Date.parse(item.receivedAt||"");first=Number.isFinite(serverTime)?serverTime:now;saved[item.id]=first;}item.khabarnamReceivedAt=new Date(first).toISOString();}
 const entries=Object.entries(saved).sort((a,b)=>Number(b[1])-Number(a[1])).slice(0,5000);
 try{localStorage.setItem(receivedTimesKey,JSON.stringify(Object.fromEntries(entries)));}catch{}
 return items;
}
function byKhabarnamReceipt(items){return [...items].sort((a,b)=>(Date.parse(b.khabarnamReceivedAt||b.receivedAt)||0)-(Date.parse(a.khabarnamReceivedAt||a.receivedAt)||0));}
const messageSections={
 eitaa:{title:"اخبار ایتا",subtitle:"خبرها و مطالب کانال‌های منتخب ایتا",icon:"✉"},
 rubika:{title:"اخبار روبیکا",subtitle:"خبرها و مطالب کانال‌های منتخب روبیکا",icon:"◈"},
 bale:{title:"اخبار بله",subtitle:"خبرها و مطالب کانال‌های منتخب بله",icon:"●"},
 cooking:{title:"آشپزی",subtitle:"دستور پخت، آموزش و نکته‌های آشپزی",icon:"♨"},
 virasty:{title:"ویراستی‌ها",subtitle:"نوشته‌ها و دیدگاه‌های منتخب ویراستی",icon:"✎"}
};
async function loadEitaaMessages(){if(state.messageLoading)return;state.messageLoading=true;state.messageError="";renderMessengerHub();try{const r=await fetch("/api/messages/eitaa?refresh="+Date.now(),{cache:"no-store",signal:AbortSignal.timeout(65000)});const d=await r.json();if(!r.ok)throw new Error(d.error||"دریافت مطالب ایتا ناموفق بود");state.messageItems=d.items||[];state.messageChannels=d.channels||[];state.messageFetchedAt=Date.now();if(!state.messageItems.length&&!state.messageChannels.some(c=>c.ok))throw new Error("دریافت از کانال‌ها ممکن نشد");}catch(e){state.messageError=String(e.message||e);}finally{state.messageLoading=false;renderMessengerHub();}}
function openEitaaArticle(id){
 const item=state.messageItems.find(x=>x.id===id);if(!item)return;
 pushPanel("article");state.read.add(id);try{localStorage.setItem("khabarnam:read",JSON.stringify([...state.read]));}catch{}
 state.article={...item,text:item.summary||item.description||"",description:item.summary||item.description||"",fullText:item.fullText||item.description||"",originalUrl:item.url,notice:"این مطلب از کانال ایتا دریافت شده است. متن کامل در خبرنام نمایش داده می‌شود.",hasVideo:!!(item.hasVideo||item.video||item.mediaType==="video"||(Array.isArray(item.attachments)&&item.attachments.some(x=>x&&(/video/i.test(x.type||x.mimeType||"")||x.kind==="video")))),comments:[],platform:item.platform||"eitaa"};
 $("#articlePanel").hidden=false;document.body.classList.add("modal-open");renderArticle();$("#articleContent").scrollTop=0;
}
function renderMessengerHub(){
 const hub=$("#messengerHub");if(!hub)return;
 const selected=state.messageType||"all";
 const tabs=[["all","همه پیام‌ها"],["eitaa","ایتا"],["rubika","روبیکا"],["bale","بله"]];
 if((selected==="all"||selected==="eitaa")&&!state.messageLoading&&!state.messageError&&(!state.messageItems.length||Date.now()-(state.messageFetchedAt||0)>60000))loadEitaaMessages();
 const tabsHtml='<div class="messenger-tabs" role="tablist" aria-label="فیلتر پیام‌رسان‌ها">'+tabs.map(([key,label])=>'<button type="button" role="tab" aria-selected="'+(selected===key)+'" class="messenger-tab '+(selected===key?'active':'')+'" data-message-type="'+key+'">'+label+'</button>').join("")+'</div>';
 let content="";
 if(selected==="rubika"||selected==="bale"){
  const label=selected==="rubika"?"روبیکا":"بله";
  content='<div class="messenger-empty messenger-unavailable"><p>دریافت پیام از '+label+' هنوز به خبرنام متصل نشده است.</p></div>';
 }else if(state.messageLoading){
  content='<div class="messenger-empty">در حال دریافت پیام‌ها…</div>';
 }else if(state.messageError){
  content='<div class="messenger-empty"><p>'+esc(state.messageError)+'</p><button type="button" data-eitaa-retry>تلاش دوباره</button></div>';
 }else{
  const posts=state.messageItems.map(x=>{
   const icon='<span class="messenger-post-icon messenger-post-icon-eitaa" aria-hidden="true">e</span>';
   const video=x.hasVideo?'<span class="messenger-video-note">این پیام دارای ویدئو است؛ برای تماشای آن به کانال ایتا مراجعه کنید. <b>↗</b></span>':"";
   return '<button type="button" class="messenger-post" data-eitaa-open="'+esc(x.id)+'">'+icon+'<span class="messenger-post-content"><span class="messenger-post-top"><b>'+esc(x.source||"کانال ایتا")+'</b><span class="messenger-post-menu" aria-hidden="true">⋮</span></span><strong class="messenger-post-title">'+esc(faText(x.title))+'</strong><span class="messenger-post-summary">'+esc(x.summary||x.description||"برای خواندن متن کامل، این پیام را باز کنید.")+'</span>'+video+'<span class="messenger-post-time">کانال ایتا</span></span></button>';
  }).join("");
  content=(state.messageChannels.length?'<div class="messenger-channel-status">'+state.messageChannels.map(c=>'<span>'+esc(c.name)+' · '+(c.ok?c.count+' پیام':'خطا: '+esc(c.error||"دریافت ناموفق"))+'</span>').join("")+'</div>':"")+'<div class="messenger-post-list">'+posts+(posts?"":'<div class="messenger-empty"><p>در حال حاضر پیام قابل‌نمایشی دریافت نشد.</p></div>')+'</div>';
 }
 hub.innerHTML='<div class="messenger-screen-heading"><span class="messenger-screen-icon">➤</span><h2>پیام‌رسان‌ها</h2><button type="button" class="messenger-screen-refresh" data-eitaa-retry aria-label="تازه‌سازی">↻</button></div>'+tabsHtml+content;
}
function render(){
 const messengerMode=state.view==="messages";document.body.classList.toggle("messenger-mode",messengerMode);$("#messengerHub").hidden=!messengerMode;
 if(messengerMode){renderMessengerHub();$("#feedTitle").textContent=state.messageType?messageSections[state.messageType].title:"پیام‌رسان‌ها";$("#status").textContent=state.messageType?"مطالب کانال‌ها و وضعیت دریافت":"یکی از بخش‌های زیر را انتخاب کن.";return;}
 let items=[...new Map(byKhabarnamReceipt(stampReceived([...(state.view==="featured"?state.featured:state.view==="saved"?[...state.items,...state.featured]:state.items)])).map(x=>[x.id,x])).values()];if(state.category!=="all")items=items.filter(x=>x.category===state.category);items=items.filter(x=>!state.hiddenSources.has(x.source));if(state.query)items=items.filter(x=>(x.title+" "+(x.description||"")).toLowerCase().includes(state.query));if(state.view==="saved")items=items.filter(x=>state.saved.has(x.id));if(state.view==="popular")items.sort((a,b)=>(state.clicks[b.id]||0)-(state.clicks[a.id]||0));
 $("#feedTitle").textContent=state.view==="saved"?"خبرهای ذخیره‌شده":state.view==="popular"?"خبرهای پربازدید":state.view==="featured"?"اخبار برگزیده":"تازه‌ترین خبرها";$("#newsGrid").classList.toggle("single-mode",state.displayMode==="single");document.querySelectorAll("[data-display-mode]").forEach(b=>b.classList.toggle("active",b.dataset.displayMode===state.displayMode));
 $("#newsGrid").innerHTML=items.map(x=>'<article class="news-card '+(state.read.has(x.id)?'is-read':'')+'" data-card-id="'+esc(x.id)+'" role="button" tabindex="0" aria-label="باز کردن خبر: '+esc(faText(x.title))+'"><div class="card-image" aria-hidden="true"><img loading="lazy" src="'+esc(x.image||"/khabarnam-placeholder.svg")+'" alt="" onerror="this.src=\'/khabarnam-placeholder.svg\'">'+((x.video||x.hasVideo)?'<span class="card-video-badge" aria-label="دارای ویدیو">▶</span>':'')+'</div><h3>'+esc(faText(x.title))+'</h3><div class="card-status-row"><span class="card-source-name" title="ناشر خبر">'+esc(faText(x.publisher||x.sourceName||x.feedName||x.sourceLabel||x.source||"منبع نامشخص"))+'</span><span class="read-indicator" '+(state.read.has(x.id)?'':'hidden')+'>خوانده‌شده</span><button type="button" class="save-btn '+(state.saved.has(x.id)?'saved':'')+'" data-save="'+esc(x.id)+'" aria-label="'+(state.saved.has(x.id)?'حذف از ذخیره‌ها':'ذخیره خبر')+'" aria-pressed="'+(state.saved.has(x.id)?'true':'false')+'">'+(state.saved.has(x.id)?'★':'☆')+'</button></div></article>').join("");$("#emptyState").hidden=items.length>0;$("#status").textContent=items.length+" خبر نمایش داده می‌شود";$("#scrollSentinel").hidden=state.view==="featured"||state.view==="saved"||state.view==="popular"||!state.hasMore;
}
function renderBreakingTicker(){
 const node=$("#breakingText");if(!node)return;
 const candidates=[...(Array.isArray(state.featured)?state.featured:[]),...(Array.isArray(state.items)?state.items:[])];
 const cleanHeadline=value=>{
  let title=String(value??"").normalize("NFKC").replace(/[\u200B-\u200F\uFEFF\u2066-\u2069]/g,"").trim();
  const ordinal=title.match(/^[0-9۰-۹٠-٩]{1,4}/u);
  if(ordinal&&/^\s/.test(title.slice(ordinal[0].length)))title=title.slice(ordinal[0].length).trim();
  title=title.replace(/^(?:خبر\s+)?شماره\s*[0-9۰-۹٠-٩]+\s*/u,"").replace(/^[:：،؛.)\]}|–—-]+\s*/u,"").trim();
  return title;
 };
 const unique=[...new Map(candidates.filter(x=>x&&x.title).map(x=>{
  const title=cleanHeadline(x.title);
  const key=title.normalize("NFKC").replace(/[\s\p{P}\p{S}]/gu,"").toLowerCase();
  return[key,{...x,displayTitle:title}];
 }).filter(([key])=>key)).values()].slice(0,20);
 if(!unique.length){node.innerHTML='<span class="breaking-empty">در حال حاضر خبر مهمی در دسترس نیست.</span>';return;}
 const labels=unique.map(x=>'<span class="breaking-headline">'+esc(x.displayTitle||x.title)+'</span>').join('<i class="breaking-separator" aria-hidden="true">◆</i>');
 node.innerHTML='<div class="breaking-marquee"><div class="breaking-track">'+labels+labels+'</div></div>';
}
function diversifySources(items,maxStreak=1,priority=null){
 const queues=new Map();
 const timestamp=item=>Date.parse(item.publishedAt||item.receivedAt||"")||0;
 const rank=priority||timestamp;
 for(const item of [...items].sort((a,b)=>rank(b)-rank(a))){
  const key=String(item.source||item.sourceName||item.publisher||"منبع نامشخص").normalize("NFKC").replace(/[\\s\\u200c]+/g," ").trim().toLowerCase();
  if(!queues.has(key))queues.set(key,[]);
  queues.get(key).push(item);
 }
 const output=[];let last="",streak=0;
 while(output.length<items.length){
  let candidateKey="",candidate=null;
  for(const [key,queue] of queues){
   if(!queue.length||(key===last&&streak>=maxStreak))continue;
   if(!candidate||rank(queue[0])>rank(candidate)){candidate=queue[0];candidateKey=key;}
  }
  if(!candidate){for(const [key,queue] of queues){if(queue.length&&(!candidate||rank(queue[0])>rank(candidate))){candidate=queue[0];candidateKey=key;}}}
  if(!candidate)break;
  queues.get(candidateKey).shift();output.push(candidate);
  streak=candidateKey===last?streak+1:1;last=candidateKey;
 }
 return output;
}
function deduplicateHeadlines(items){
 const normalize=value=>String(value||"").normalize("NFKC").toLowerCase().replace(/[يى]/g,"ی").replace(/ك/g,"ک").replace(/[\\u064B-\\u065F\\u0670]/g,"").replace(/[^\\p{L}\\p{N}]+/gu," ").trim();
 const tokens=value=>new Set(normalize(value).split(/\\s+/).filter(x=>x.length>2&&!["خبر","گزارش","امروز","اعلام","شد","کرد","برای","این","آن","های","با","از","در","به","که"].includes(x)));
 const kept=[],exact=new Set();
 for(const item of items){
  const title=normalize(item.title);if(title.length<12||title.length>220)continue;
  if(exact.has(title))continue;exact.add(title);
  const words=tokens(title);let duplicate=false;
  for(const prior of kept){
   const other=tokens(prior.title);if(words.size<4||other.size<4)continue;
   let common=0;for(const word of words)if(other.has(word))common++;
   const similarity=common/Math.max(words.size,other.size);
   if(similarity>=0.88){duplicate=true;break;}
  }
  if(!duplicate)kept.push(item);
 }
 return kept;
}
async function load(append=false,forceRefresh=false){if(state.loadingMore||(!state.hasMore&&append))return;state.loadingMore=true;$("#status").textContent=append?"در حال دریافت خبرهای بعدی…":"در حال دریافت خبرهای تازه…";try{
 const cursor=append?state.nextCursor:0;
 const requestBatch=async batch=>{const suffix=forceRefresh?"&refresh=1":"";const response=await fetch("/api/news?batch="+batch+suffix,{headers:{"Accept":"application/json"},cache:"no-store",signal:AbortSignal.timeout(30000)});if(!response.ok)throw Error("HTTP "+response.status+" در بسته "+(batch+1));return response.json();};
 const initialBatchCount=10;
 const batchResults=await Promise.allSettled(Array.from({length:initialBatchCount},(_,index)=>requestBatch(index)));
 const firstSuccess=batchResults.find(result=>result.status==="fulfilled");
 if(!firstSuccess)throw new Error("هیچ‌یک از بسته‌های خبری پاسخ موفق ندادند.");
 const first=firstSuccess.value;
 const batchCount=Math.max(1,Math.min(initialBatchCount,Number(first.batchCount)||1));
 const parts=batchResults.slice(0,batchCount).flatMap(result=>result.status==="fulfilled"?[result.value]:[]);
 const failedBatches=batchResults.slice(0,batchCount).flatMap((result,index)=>result.status==="rejected"?[{source:"بسته خبری "+(index+1),ok:false,count:0,error:String(result.reason?.message||result.reason)}]:[]);
 const feedStatus=[...parts.flatMap(part=>Array.isArray(part.feedStatus)?part.feedStatus:[]),...failedBatches];
 const raw=parts.flatMap(part=>Array.isArray(part.items)?part.items:[]);
 const unique=deduplicateHeadlines([...new Map(raw.map(item=>[item.id,item])).values()]);
 const imageKeys=new Set();for(const item of unique){if(!item.image)continue;const key=String(item.image).split("#")[0].split("?")[0].toLowerCase();if(imageKeys.has(key))item.image="";else imageKeys.add(key);}
 const all=diversifySources(unique.map(item=>({...item,receivedAt:item.receivedAt||new Date().toISOString()})),1);
 const score=item=>{const title=(item.title+" "+(item.description||"")).toLowerCase();let value=0;const rules=[/فوری|فوق.?العاده|هم.?اکنون|لحظاتی پیش/,/حمله|انفجار|زلزله|سیل|آتش.?سوزی|حادثه|ترور|درگذشت|کشته|مفقود/,/رئیس.?جمهور|رهبر|وزیر|مجلس|دولت|انتخابات|مذاکرات|تحریم/,/نرخ ارز|دلار|تورم|بورس|قیمت بنزین|نفت|اقتصاد/,/جنگ|آتش.?بس|موشک|امنیت|بحران/];for(let i=0;i<rules.length;i++)if(rules[i].test(title))value+=[5,4,3,3,4][i];const age=Date.parse(item.receivedAt);if(Number.isFinite(age))value+=Math.max(0,3-(Date.now()-age)/3600000);return value;};
 const featured=diversifySources([...all].map(item=>({...item,importanceScore:score(item)})),1,item=>item.importanceScore*1000000000000+(Date.parse(item.publishedAt||item.receivedAt)||0)).slice(0,20);
 const activeSources=feedStatus.filter(item=>item.ok).map(item=>item.source);
 const pendingSources=(first.totalApprovedSources?Array.from(new Set(feedStatus.map(item=>item.source))):[]); 
 const total=Number(first.totalApprovedSources)||feedStatus.length;
 const page=all.slice(cursor,cursor+30);
 const data={items:page,featured,totalItems:all.length,nextCursor:cursor+page.length,hasMore:cursor+page.length<all.length,activeSources,pendingSources:[],totalApprovedSources:total};
 state.items=byKhabarnamReceipt(append?[...state.items,...stampReceived(page).filter(item=>!state.items.some(old=>old.id===item.id))]:stampReceived(page));
 state.nextCursor=data.nextCursor;state.hasMore=data.hasMore;state.retryCount=0;state.retryAt=0;
 state.featured=append?state.featured:byKhabarnamReceipt(stampReceived(featured));
 try{localStorage.setItem("khabarnam:newsCache",JSON.stringify({items:state.items,featured:state.featured,nextCursor:state.nextCursor,hasMore:state.hasMore,savedAt:Date.now()}));}catch{}
 const active=activeSources.length;const pending=Math.max(0,total-active);
 $("#sourceStatus").textContent=active+" منبع از "+total+" منبع فعال هستند؛ "+pending+" منبع در انتظار اتصال.";
 renderBreakingTicker();$("#status").textContent="آخرین دریافت: "+new Date().toLocaleTimeString("fa-IR")+" · "+all.length+" خبر در دسترس";render();
 }catch(e){$("#status").textContent=state.items.length?"اتصال برقرار نشد؛ خبرهای ذخیره‌شده نمایش داده می‌شوند.":"دریافت خبرها ناموفق بود. تلاش دوباره انجام می‌شود…";state.retryAt=Date.now()+5000;if(state.retryCount<2){state.retryCount++;setTimeout(()=>{if(!document.hidden&&Date.now()>=state.retryAt)load(append,forceRefresh);},5200);}}finally{state.loadingMore=false;render();if(state.hasMore&&state.view==="home"&&!state.query)setTimeout(maybeLoadMore,180);}}

function localKey(k){return"khabarnam:"+k;}
function readLocal(k){try{return JSON.parse(localStorage.getItem(localKey(k))||"{}");}catch{return{};}}
function writeLocal(k,v){localStorage.setItem(localKey(k),JSON.stringify(v));}
async function openArticle(id,replaceCurrent=false){const item=state.items.find(x=>x.id===id)||state.featured.find(x=>x.id===id);if(!item)return;if(!replaceCurrent)pushPanel("article");state.read.add(id);try{localStorage.setItem("khabarnam:read",JSON.stringify([...state.read]));}catch{}state.clicks[id]=(state.clicks[id]||0)+1;localStorage.setItem("khabarnam:clicks",JSON.stringify(state.clicks));render();$("#articlePanel").hidden=false;document.body.classList.add("modal-open");let cachedArticle=null;try{cachedArticle=JSON.parse(localStorage.getItem("khabarnam:article:v2:"+id)||"null");}catch{}if(cachedArticle){state.article=cachedArticle;renderArticle();}else $("#articleContent").innerHTML='<div class="article-loading"><div class="loader"></div><p>در حال دریافت متن و تصویر خبر…</p></div>';if(item.intelligenceFeed){state.article={...item,text:item.description||item.fullText||"",fullText:item.fullText||item.description||"",originalUrl:item.url,notice:"این خبر از موتور تجمیع خبرنام دریافت شده است. متن و ادعاها به ناشر یا کانال درج‌شده منتسب‌اند؛ خبرنام صرفاً گردآوری و نمایش یکجا را انجام می‌دهد.",comments:[]};try{localStorage.setItem("khabarnam:article:v2:"+id,JSON.stringify(state.article));}catch{}renderArticle();loadComments();return;}try{const encoded=btoa(encodeURIComponent(item.url)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");const r=await fetch("/api/article/"+encoded+"?v=1.3.144"+(item.video?"&video="+encodeURIComponent(item.video):""),{cache:"no-store"});const data=await r.json();if(!r.ok)throw Error(data.error||"دریافت خبر ناموفق بود");state.article={...item,...data,image:item.image||"",title:faText(data.title||item.title),publishedAt:data.publishedAt||item.publishedAt,comments:[]};try{localStorage.setItem("khabarnam:article:v2:"+id,JSON.stringify(state.article));}catch{}renderArticle();loadComments();}catch(e){state.article={...item,text:item.description||"خلاصه‌ای از این خبر در دسترس است.",fullText:item.description||"",originalUrl:item.url,notice:"متن کامل این خبر در حال حاضر از منبع قابل دریافت نیست؛ چکیده خبر را می‌خوانید. برای ادامه، منبع اصلی را باز کنید.",comments:[]};renderArticle();}}

const RELATED_STOP=new Set(["برای","است","این","آن","های","ها","با","از","در","به","که","را","یک","تا","بر","شد","کرد","می","شود","کرده","دارد","هم","اما","اگر","پس","هر","چه","همه","روی","خود","گفت","اعلام","خبر","گزارش","کردند","خواهد","شدند","داشت","بوده","هستند","نیز","دیگر","بیشتر","کمتر","امروز","دیروز","فردا","ساعت","دقیقه","منبع","تصویر","عکس","مطلب"]);
function relatedTokens(value){return new Set(String(value||"").toLowerCase().replace(/[يى]/g,"ی").replace(/[ك]/g,"ک").replace(/[\u064B-\u065F\u0670]/g,"").replace(/[^\p{L}\p{N}\s]/gu," ").split(/\s+/).filter(w=>w.length>=3&&!RELATED_STOP.has(w)));}
function findRelatedNews(article){
 const pool=[...state.items,...state.featured].filter((x,i,a)=>x&&x.id!==article.id&&a.findIndex(y=>y.id===x.id)===i);
 const base=relatedTokens((article.title||"")+" "+(article.description||"")+" "+(article.text||""));
 if(!base.size)return [];
 const currentTime=Date.parse(article.publishedAt||"");
 return pool.map(item=>{
  const tokens=relatedTokens((item.title||"")+" "+(item.description||""));
  let overlap=0;for(const token of tokens)if(base.has(token))overlap++;
  const sameCategory=!!article.category&&item.category===article.category;
  const oldTime=Date.parse(item.publishedAt||"");
  const isPast=!Number.isFinite(currentTime)||!Number.isFinite(oldTime)||oldTime<=currentTime;
  return {...item,_score:overlap*3+(sameCategory?1:0),_overlap:overlap,_past:isPast};
 }).filter(x=>x._past&&x._overlap>=1&&(x._overlap>=2||x._score>=4))
 .sort((a,b)=>b._score-a._score||((Date.parse(b.publishedAt||"")||0)-(Date.parse(a.publishedAt||"")||0)))
 .slice(0,6);
}
function relatedMarkup(article){
 const related=findRelatedNews(article);
 if(!related.length)return '<section class="related-news related-empty"><h2>خبرهای مرتبط</h2><p>در خبرهای بارگیری‌شده هنوز خبر مشابه کافی پیدا نشد. با دریافت خبرهای بیشتر، این فهرست کامل‌تر می‌شود.</p></section>';
 return '<section class="related-news"><h2>خبرهای مرتبط</h2><p class="related-intro">خبرهای قبلی با موضوع یا واژه‌های مهم مشترک</p><div class="related-list">'+related.map(x=>'<button type="button" class="related-item" data-related="'+esc(x.id)+'"><span class="related-item-title">'+esc(faText(x.title))+'</span><span class="related-item-meta">'+esc(x.source||"منبع خبری")+' · '+esc(timeAgo(x.publishedAt||x.receivedAt||x.registeredAt))+'</span><span class="related-arrow">←</span></button>').join("")+'</div></section>';
}

function attachArticleHls(){
 const players=[...document.querySelectorAll("#articleContent video[data-hls]")];if(!players.length)return;
 const start=()=>{for(const video of players){const src=video.dataset.hls;if(video.canPlayType("application/vnd.apple.mpegurl")){video.src=src;continue;}if(window.Hls&&window.Hls.isSupported()){const hls=new window.Hls({enableWorker:true,lowLatencyMode:false});hls.loadSource(src);hls.attachMedia(video);hls.on(window.Hls.Events.ERROR,(_,data)=>{if(data&&data.fatal){const note=video.closest(".source-video-card")?.querySelector(".video-source-note");if(note)note.textContent="پخش این جریان ویدئویی از مرورگر ممکن نشد؛ صفحه اصلی خبر را باز کنید.";hls.destroy();}});}else{const note=video.closest(".source-video-card")?.querySelector(".video-source-note");if(note)note.textContent="مرورگر امکان پخش این قالب ویدئو را ندارد؛ صفحه اصلی خبر را باز کنید.";}}};
 if(window.Hls){start();return;}if(window.__khabarnamHlsLoading)return;window.__khabarnamHlsLoading=true;const script=document.createElement("script");script.src="https://cdn.jsdelivr.net/npm/hls.js@1.5.18/dist/hls.min.js";script.onload=()=>{window.__khabarnamHlsLoading=false;start();};script.onerror=()=>{window.__khabarnamHlsLoading=false;for(const video of players){const note=video.closest(".source-video-card")?.querySelector(".video-source-note");if(note)note.textContent="بارگذاری پخش‌کننده ویدئو ناموفق بود؛ صفحه اصلی خبر را باز کنید.";}};document.head.appendChild(script);
}
function renderArticle(){const a=state.article;if(!a)return;const videoUnavailable=a.hasVideo?'<p class="article-notice video-unavailable-notice">این پیام دارای ویدیو است؛ پخش آن ممکن است به‌دلیل محدودیت فنی پیام‌رسان یا در دسترس نبودن پیوند اصلی انجام نشود. برای تماشای ویدیو، کانال یا پیام اصلی را باز کنید: <a href="'+esc(a.originalUrl||a.url||"#")+'" target="_blank" rel="noopener noreferrer">مشاهده ویدیو در پیام‌رسان ↗</a></p>':"";const reactions=readLocal("reactions:"+a.id);const reacts=["👍","❤️","😮","😢","😡"];const commentMarkup=(state.user?'<form id="commentForm"><textarea id="commentText" maxlength="1200" required placeholder="دیدگاهت درباره این خبر…"></textarea><button type="submit">ارسال برای بررسی</button></form>':'<div class="comment-gate"><p>برای ثبت دیدگاه، ابتدا وارد حساب کاربری شو یا ثبت‌نام کن.</p><button type="button" class="auth-placeholder" id="needLogin">ورود / ثبت‌نام</button></div>')+'<div class="comment-list">'+(a.comments||[]).map(c=>'<div class="comment"><p>'+esc(c.body)+'</p><small>'+esc(c.username)+' · '+esc(c.created_at||"") +'</small></div>').join("")+'</div>';let video="";if(a.video){try{const u=new URL(a.video);if(u.protocol==="https:"||u.protocol==="http:"){const direct=/\.(mp4|webm|ogg|mov|m4v)$/i.test(u.pathname),hls=/\.m3u8$/i.test(u.pathname);video='<section class="source-video-card"><div class="source-video-heading"><span class="source-video-icon">▶</span><div><strong>ویدئوی منتشرشده در منبع اصلی</strong><small>پخش مستقیم از سایت ناشر؛ بدون ذخیره‌سازی در خبرنام</small></div></div>'+(direct?'<video class="article-video" controls playsinline preload="metadata" poster="'+esc(a.image||"")+'" src="'+esc(u.href)+'"></video>':hls?'<video class="article-video" controls playsinline preload="metadata" poster="'+esc(a.image||"")+'" data-hls="'+esc(u.href)+'"></video>':'<div class="video-frame"><iframe src="'+esc(u.href)+'" title="پخش ویدیو از سایت ناشر" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>')+'<p class="video-source-note">اگر ویدیو پخش نشد، ممکن است پیوند پخش در سایت اصلی تغییر کرده یا دسترسی آن محدود شده باشد؛ همچنین ممکن است محدودیت فنی خبرنام مانع پخش شود. برای مشاهده، صفحه اصلی خبر را باز کنید.</p><div class="source-video-footer"><span>میزبانی ویدیو: '+esc(a.publisher||a.source||"سایت خبری")+'</span><a href="'+esc(a.originalUrl||a.url||u.href)+'" target="_blank" rel="noopener noreferrer">صفحه اصلی خبر ↗</a></div></section>';}}catch{}}if(a.hasVideo&&!a.video){video='<p class="video-source-note">این خبر ویدئو دارد، اما پیوند پخش آن از صفحه ناشر دریافت نشد. ممکن است لینک ویدئو در سایت اصلی تغییر کرده باشد یا محدودیت فنی خبرنام مانع دریافت آن شود. برای تماشا، صفحه اصلی خبر را باز کنید.</p>';}$("#articleContent").innerHTML='<button class="article-close" id="closeArticle">× بستن</button>'+(a.image?'<img class="article-hero" src="'+esc(a.image)+'" alt="'+esc(faText(a.title))+'" onerror="this.style.display=\'none\'">':'<img class="article-hero" src="/khabarnam-placeholder.svg" alt="خبرنام">')+'<div class="article-meta"><span>'+esc(a.publisher||a.source||"منبع خبری")+'</span><span>'+esc(timeAgo(a.receivedAt||a.registeredAt||a.publishedAt))+'</span></div><h1>'+esc(faText(a.title))+'</h1><p class="article-byline">'+(a.author?"«"+esc(a.author)+"» در "+esc(a.publisher||a.source||"این رسانه")+" نوشت:":esc(a.publisher||a.source||"منبع خبر")+" گزارش داد:")+'</p><div class="ai-label">'+(a.intelligenceFeed?"✦ متن دریافت‌شده از موتور خبرنام":"✦ خلاصه هوشمند خبرنام")+'</div><div class="article-summary">'+esc(faText(decodeEntities(a.text||a.description||"خلاصه‌ای در دسترس نیست.")))+'</div><p class="article-notice">'+esc(a.notice||"خلاصه خبر با کمک هوش مصنوعی تهیه شده است.")+'</p>'+video+'<section class="full-article"><h2>متن خبر</h2><div class="article-body">'+(a.error?'<p>'+esc(a.error)+'</p>':esc(faText(decodeEntities(a.fullText||a.text||a.description))).replace(/\\n\\n/g,"</p><p>").replace(/\\n/g,"</p><p>"))+'</div></section>'+videoUnavailable+'<a class="original-link" href="'+esc(a.originalUrl||a.url)+'" target="_blank" rel="noopener noreferrer">مشاهده منبع اصلی و نسخه منتشرشده ↗</a>'+(Array.isArray(a.sourceUrls)&&a.sourceUrls.length>1?'<section class="source-links"><h2>منابع منتشرکننده</h2><ul>'+a.sourceUrls.map(s=>'<li><a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.name||"منبع خبری")+' ↗</a></li>').join("")+'</ul></section>':"")+relatedMarkup(a)+'<section class="reaction-area"><h3>واکنش به خبر</h3><div class="reaction-list">'+reacts.map(x=>'<button class="reaction '+(reactions[x]?"reacted":"")+'" data-reaction="'+x+'"><span>'+x+'</span></button>').join("")+'</div></section><section class="comment-area"><h3>دیدگاه‌ها</h3>'+commentMarkup+'<p class="local-note">دیدگاه‌ها پس از تأیید مدیر منتشر می‌شوند.</p></section><section class="share-area"><h3>به اشتراک بگذار</h3><div class="share-actions"><button id="shareArticle">اشتراک خبر ↗</button><button id="makeStory">ساخت استوری خبرنام ▣</button></div></section>';attachArticleHls();}

async function loadComments(){const a=state.article;if(!a)return;try{const r=await fetch("/api/comments?articleId="+encodeURIComponent(a.id));const data=await r.json();if(r.ok){a.comments=Array.isArray(data.comments)?data.comments:[];renderArticle();}}catch{}}
async function loadUser(){try{const r=await fetch("/api/auth/me");const data=await r.json();state.user=data.user||null;$("#accountBtn").textContent=state.user?state.user.username:"ورود / ثبت‌نام";if(state.article)renderArticle();}catch{}}
function openAccount(){if($("#accountPanel").hidden)pushPanel("account");$("#accountPanel").hidden=false;document.body.classList.add("modal-open");$("#accountStatus").textContent=state.user?"وارد شده‌ای.":"برای ثبت دیدگاه، وارد حساب کاربری شو یا ثبت‌نام کن.";$("#accountForms").hidden=!!state.user;$("#accountLoggedIn").hidden=!state.user;if(state.user){$("#accountIdentity").textContent="وارد شده با نام کاربری: "+state.user.username;if(state.user.role==="admin"){ $("#adminQueue").hidden=false;loadAdminQueue();}}}
async function authSubmit(form,mode){const values=Object.fromEntries(new FormData(form).entries());const path=mode==="register"?"/api/auth/register":"/api/auth/login";const r=await fetch(path,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(values)});const data=await r.json();if(!r.ok){$("#accountStatus").textContent=data.error||"ورود یا ثبت‌نام انجام نشد.";return;}state.user=data.user;$("#accountBtn").textContent=state.user.username;$("#accountStatus").textContent="ورود با موفقیت انجام شد.";$("#accountForms").hidden=true;$("#accountLoggedIn").hidden=false;$("#accountIdentity").textContent="وارد شده با نام کاربری: "+state.user.username;if(state.user.role==="admin"){$("#adminQueue").hidden=false;loadAdminQueue();}if(state.article)renderArticle();}
async function loadAdminQueue(){if(!state.user||state.user.role!=="admin")return;const r=await fetch("/api/admin/comments");const data=await r.json();if(!r.ok){$("#pendingComments").textContent=data.error||"دریافت دیدگاه‌ها ناموفق بود.";return;}$("#pendingComments").innerHTML=(data.comments||[]).map(c=>'<article class="pending-comment"><p>'+esc(c.body)+'</p><small>'+esc(c.username)+' · '+esc(c.article_id)+'</small><div><button data-review="approved" data-id="'+esc(c.id)+'">تأیید و انتشار</button><button data-review="rejected" data-id="'+esc(c.id)+'">رد</button></div></article>').join("")||"دیدگاه در انتظار بررسی وجود ندارد.";}
async function reviewComment(id,status){const r=await fetch("/api/admin/comments/"+encodeURIComponent(id),{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({status})});const data=await r.json();if(!r.ok){alert(data.error||"عملیات انجام نشد.");return;}loadAdminQueue();}
function closeArticle(fromPop=false){if(!fromPop&&panelStack.at(-1)==="article"){history.back();return;}$("#articlePanel").hidden=true;document.body.classList.remove("modal-open");state.article=null;if(fromPop&&panelStack.at(-1)==="article")panelStack.pop();}
function addReaction(emoji){const a=state.article;if(!a)return;const key="reactions:"+a.id;const r=readLocal(key);r[emoji]=(r[emoji]||0)+1;writeLocal(key,r);renderArticle();}
async function addComment(text){const a=state.article;if(!a||!text.trim())return;const r=await fetch("/api/comments",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({articleId:a.id,body:text.trim()})});const data=await r.json();if(!r.ok){alert(data.error||"ارسال دیدگاه ممکن نشد.");return;}alert(data.message||"دیدگاه برای بررسی مدیر ارسال شد.");$("#commentText").value="";}
async function shareArticle(){const a=state.article;if(!a)return;const url=location.origin+"/?story="+encodeURIComponent(a.id);const payload={title:a.title,text:a.title+" | خبرنام",url};if(navigator.share){try{await navigator.share(payload);return;}catch(e){if(e.name==="AbortError")return;}}if(navigator.clipboard){await navigator.clipboard.writeText(url);alert("پیوند خبر کپی شد.");}else{prompt("پیوند خبر:",url);}}
async function makeStory(){const a=state.article;if(!a)return;try{const canvas=document.createElement("canvas");canvas.width=1080;canvas.height=1920;const ctx=canvas.getContext("2d");const g=ctx.createLinearGradient(0,0,1080,1920);g.addColorStop(0,"#101a2d");g.addColorStop(.55,"#243b55");g.addColorStop(1,"#7c263f");ctx.fillStyle=g;ctx.fillRect(0,0,1080,1920);ctx.fillStyle="#ff5367";ctx.fillRect(80,100,12,100);ctx.fillStyle="#fff";ctx.font="bold 62px sans-serif";ctx.textAlign="right";ctx.fillText("خبرنام",970,175);ctx.font="32px sans-serif";ctx.fillStyle="#ffb5bd";ctx.fillText("روایت خبر، یک‌جا",970,230);let y=420;if(a.image){try{const im=new Image();im.crossOrigin="anonymous";im.src=a.image;await new Promise((res,rej)=>{im.onload=res;im.onerror=rej;setTimeout(()=>rej(Error("image timeout")),7000)});const ratio=Math.max(900/im.width,500/im.height);ctx.save();ctx.beginPath();ctx.roundRect(80,300,920,500,28);ctx.clip();ctx.drawImage(im,80,300,im.width*ratio,im.height*ratio);ctx.restore();y=880;}catch{y=470;}}ctx.fillStyle="#ffb5bd";ctx.font="30px sans-serif";ctx.fillText((a.publisher||a.source||"خبر")+(a.author?" · "+a.author:""),970,y);y+=95;ctx.fillStyle="#fff";ctx.font="bold 52px sans-serif";const words=a.title.split(/\s+/);let line="",lines=[];for(const w of words){const test=line?line+" "+w:w;if(ctx.measureText(test).width>900){lines.push(line);line=w;}else line=test;}if(line)lines.push(line);lines.slice(0,6).forEach(l=>{ctx.fillText(l,970,y);y+=76;});ctx.fillStyle="#f1dfe4";ctx.font="32px sans-serif";ctx.fillText("برای خواندن روایت کامل، خبرنام را باز کن",970,1660);ctx.fillStyle="#ff5367";ctx.fillRect(80,1740,920,4);ctx.fillStyle="#fff";ctx.font="28px sans-serif";ctx.fillText("khabarnam.sardardiiba.workers.dev",970,1810);const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("ساخت تصویر ممکن نشد")),"image/png"));const fileName="khabarnam-story.png";const native=nativePlugins;if(native?.Filesystem&&native?.Share){const base64=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(",")[1]);reader.onerror=reject;reader.readAsDataURL(blob)});const saved=await native.Filesystem.writeFile({path:fileName,data:base64,directory:"CACHE"});await native.Share.share({title:"استوری خبرنام",text:a.title,url:"https://khabarnam.sardardiiba.workers.dev",files:[saved.uri],dialogTitle:"اشتراک‌گذاری استوری خبرنام"});return;}const file=new File([blob],fileName,{type:"image/png"});if(navigator.canShare?.({files:[file]})&&navigator.share){await navigator.share({files:[file],title:"استوری خبرنام"});return;}const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download=fileName;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);$("#storyStatus")?.replaceChildren(document.createTextNode("تصویر استوری ساخته شد؛ در صورت باز نشدن پنجره اشتراک‌گذاری، فایل را از دانلودها بردار."));}catch(e){alert("ساخت یا اشتراک‌گذاری استوری ناموفق بود: "+(e.message||"خطای ناشناخته"));}}

function experimentTokens(value){const stop=new Set(["برای","است","این","آن","های","با","از","در","به","که","را","یک","تا","بر","شد","کرد","می","شود","کرده","دارد","هم","اما","اگر","پس","هر","چه","همه","روی","پس","خود","گفت","اعلام","خبر","گزارش"]);return String(value||"").toLowerCase().replace(/[يى]/g,"ی").replace(/[ك]/g,"ک").replace(/[^\p{L}\p{N}\s]/gu," ").split(/\s+/).filter(w=>w.length>=4&&!stop.has(w));}
function showExperiment(type){
 const out=$("#experimentOutput");if(!out)return;out.hidden=false;
 const pool=[...state.items,...state.featured].filter((x,i,a)=>a.findIndex(y=>y.id===x.id)===i);
 if(type==="diversity"){
  const counts=new Map();pool.forEach(x=>counts.set(x.source,(counts.get(x.source)||0)+1));
  const rows=[...counts].sort((a,b)=>b[1]-a[1]);const max=Math.max(1,...rows.map(x=>x[1]));
  out.innerHTML='<div class="experiment-output-head"><b>گزارش تنوع منابع</b><button type="button" data-experiment-close>بستن ×</button></div><p>سهم رسانه‌ها در '+pool.length+' خبر بارگیری‌شده:</p>'+rows.map(([name,count])=>'<div class="source-bar"><div><span>'+esc(name)+'</span><b>'+count+' خبر</b></div><span class="source-bar-track"><i style="width:'+Math.round(count/max*100)+'%"></i></span></div>').join("")||"خبری برای تحلیل وجود ندارد.";
 }else if(type==="sources"){
  const names=[...new Set(pool.map(x=>x.source).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"fa"));
  out.innerHTML='<div class="experiment-output-head"><b>منابع دلخواه من</b><button type="button" data-experiment-close>بستن ×</button></div><p>منابعی را که نمی‌خواهید در خبرخوان ببینید خاموش کنید. انتخاب شما روی همین دستگاه ذخیره می‌شود.</p><div class="source-prefs">'+names.map(name=>'<label><input type="checkbox" data-source-toggle="'+esc(name)+'" '+(!state.hiddenSources.has(name)?"checked":"")+'> '+esc(name)+'</label>').join("")+'</div>';
 }else{
  const entries=pool.slice(0,40).map(x=>({...x,tokens:new Set(experimentTokens(x.title+" "+(x.description||"")))}));
  const parent=entries.map((_,i)=>i);const root=i=>parent[i]===i?i:(parent[i]=root(parent[i]));const join=(a,b)=>{a=root(a);b=root(b);if(a!==b)parent[b]=a;};
  for(let i=0;i<entries.length;i++)for(let j=i+1;j<entries.length;j++){let overlap=0;for(const token of entries[i].tokens)if(entries[j].tokens.has(token))overlap++;if(overlap>=2&&entries[i].source!==entries[j].source)join(i,j);}
  const groups=new Map();entries.forEach((x,i)=>{const k=root(i);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x);});
  const clusters=[...groups.values()].filter(g=>g.length>1&&new Set(g.map(x=>x.source)).size>1).sort((a,b)=>new Set(b.map(x=>x.source)).size-new Set(a.map(x=>x.source)).size).slice(0,8);
  out.innerHTML='<div class="experiment-output-head"><b>پوشش چندمنبعی رویدادها</b><button type="button" data-experiment-close>بستن ×</button></div><p>خبرهای هم‌موضوع از رسانه‌های متفاوت، بر اساس اشتراک واژه‌های تیتر و توضیح کنار هم قرار گرفته‌اند.</p>'+(clusters.length?clusters.map((g,index)=>'<section class="coverage-cluster"><div class="coverage-cluster-head"><b>رویداد آزمایشی '+(index+1)+'</b><small>'+new Set(g.map(x=>x.source)).size+' منبع مستقل</small></div><ul>'+g.map(x=>'<li><button type="button" class="coverage-open" data-coverage-open="'+esc(x.id)+'"><span>'+esc(faText(x.title))+'</span><small>'+esc(x.source)+' · انتشار '+esc(timeAgo(x.publishedAt||x.receivedAt))+'</small></button></li>').join("")+'</ul></section>').join(""):'<p class="experiment-empty">در خبرهای فعلی، رویداد مشترک کافی از چند رسانه پیدا نشد. پس از بارگیری خبرهای بیشتر دوباره امتحان کنید.</p>');
 }
 out.scrollIntoView({behavior:"smooth",block:"nearest"});
}
$("#experimentGrid")?.addEventListener("click",e=>{const b=e.target.closest("[data-experiment]");if(b)showExperiment(b.dataset.experiment);});
$("#experimentOutput")?.addEventListener("click",e=>{if(e.target.closest("[data-experiment-close]")){$("#experimentOutput").hidden=true;return;}const coverage=e.target.closest("[data-coverage-open]");if(coverage){openArticle(coverage.dataset.coverageOpen);return;}});
$("#experimentOutput")?.addEventListener("change",e=>{const c=e.target.closest("[data-source-toggle]");if(!c)return;const name=c.dataset.sourceToggle;if(c.checked)state.hiddenSources.delete(name);else state.hiddenSources.add(name);localStorage.setItem("khabarnam:hiddenSources",JSON.stringify([...state.hiddenSources]));render();});

$("#categoryTabs").addEventListener("click",e=>{
 const move=e.target.closest("[data-order-move]");
 if(move){const key=move.dataset.orderKey,index=state.homeOrder.indexOf(key),next=index+(move.dataset.orderMove==="up"?-1:1);if(index>=0&&next>=0&&next<state.homeOrder.length){[state.homeOrder[index],state.homeOrder[next]]=[state.homeOrder[next],state.homeOrder[index]];localStorage.setItem("khabarnam:homeOrder",JSON.stringify(state.homeOrder));renderCategoryTabs();}return;}
 if(e.target.closest("[data-home-layout-toggle]")){state.reorderMode=!state.reorderMode;renderCategoryTabs();return;}
 const b=e.target.closest("[data-category]");if(!b)return;
 state.category=b.dataset.category;state.view=b.dataset.view==="featured"?"featured":b.dataset.view==="saved"?"saved":"home";
 document.querySelectorAll(".nav-item").forEach(x=>x.classList.toggle("selected",x.dataset.view==="home"));
 renderCategoryTabs();render();
});
$("#searchInput").addEventListener("input",e=>{state.query=e.target.value.trim().toLowerCase();render();});$("#clearSearch").addEventListener("click",()=>{$("#searchInput").value="";state.query="";render();});$("#refreshBtn").addEventListener("click",()=>load(false,true));document.querySelectorAll("[data-display-mode]").forEach(b=>b.addEventListener("click",()=>{state.displayMode=b.dataset.displayMode;localStorage.setItem("khabarnam:viewMode",state.displayMode);render();}));
$("#newsGrid").addEventListener("keydown",e=>{const card=e.target.closest(".news-card[data-card-id]");if(card&&(e.key==="Enter"||e.key===" ")){e.preventDefault();openArticle(card.dataset.cardId);}});$("#newsGrid").addEventListener("click",e=>{const save=e.target.closest("[data-save]");if(save){e.preventDefault();e.stopPropagation();const id=save.dataset.save;state.saved.has(id)?state.saved.delete(id):state.saved.add(id);localStorage.setItem("khabarnam:saved",JSON.stringify([...state.saved]));render();return;}const card=e.target.closest(".news-card[data-card-id]");if(!card)return;e.preventDefault();const read=e.target.closest("[data-read]");openArticle(read?read.dataset.read:card.dataset.cardId);},true);
$("#messengerHub")?.addEventListener("click",e=>{const post=e.target.closest("[data-eitaa-open]");if(post){openEitaaArticle(post.dataset.eitaaOpen);return;}const back=e.target.closest("[data-message-back]");if(back){state.messageType=null;render();window.scrollTo(0,0);return;}if(e.target.closest("[data-eitaa-retry]")){state.messageError="";state.messageItems=[];loadEitaaMessages();return;}const choice=e.target.closest("[data-message-type]");if(choice){state.messageType=choice.dataset.messageType;render();window.scrollTo(0,0);}});
document.querySelectorAll(".nav-item").forEach(b=>b.addEventListener("click",()=>{const view=b.dataset.view;if(view==="refresh"){if(state.view==="messages"&&state.messageType==="eitaa"){state.messageItems=[];state.messageError="";loadEitaaMessages();}else load(false,true);return;}if(view==="admin")return;state.view=view;state.messageType=null;if(view==="messages"&&!state.messageItems.length)state.messageError="";state.category="all";document.querySelectorAll(".nav-item").forEach(x=>x.classList.toggle("selected",x===b));document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x.dataset.view==="featured"?state.view==="featured":x.dataset.category==="all"&&state.view==="home"));render();if(state.view==="messages")window.scrollTo(0,0);}));
let themeMode=localStorage.getItem("khabarnam:themeMode")||"auto";
function applyTheme(){const hour=new Date().getHours();const dark=themeMode==="dark"||(themeMode==="auto"&&(hour>=19||hour<7));document.documentElement.classList.toggle("light",!dark);$("#themeBtn").textContent=themeMode==="auto"?"◐":themeMode==="light"?"☀":"☾";$("#themeBtn").title=themeMode==="auto"?"پوسته خودکار":themeMode==="light"?"پوسته روشن":"پوسته تاریک";const metaTheme=document.querySelector('meta[name="theme-color"]');if(metaTheme)metaTheme.content=dark?"#101827":"#f5f6fa";}
$("#themeBtn").addEventListener("click",()=>{themeMode=themeMode==="auto"?"light":themeMode==="light"?"dark":"auto";localStorage.setItem("khabarnam:themeMode",themeMode);applyTheme();});
applyTheme();setInterval(applyTheme,60000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)applyTheme();});
$("#articlePanel").addEventListener("click",e=>{if(e.target.id==="articlePanel"||e.target.id==="closeArticle")closeArticle();const r=e.target.closest("[data-reaction]");if(r)addReaction(r.dataset.reaction);});
$("#articleContent").addEventListener("submit",e=>{if(e.target.id==="commentForm"){e.preventDefault();addComment($("#commentText").value);}if(e.target.id==="loginForm"){e.preventDefault();authSubmit(e.target,"login");}if(e.target.id==="registerForm"){e.preventDefault();authSubmit(e.target,"register");}});
$("#articleContent").addEventListener("click",e=>{const related=e.target.closest("[data-related]");if(related){openArticle(related.dataset.related,true);return;}if(e.target.id==="shareArticle")shareArticle();if(e.target.id==="makeStory")makeStory();if(e.target.id==="needLogin")openAccount();});$("#accountBtn").addEventListener("click",openAccount);$("#accountPanel").addEventListener("submit",e=>{if(e.target.id==="loginForm"){e.preventDefault();authSubmit(e.target,"login");}if(e.target.id==="registerForm"){e.preventDefault();authSubmit(e.target,"register");}});$("#closeAccount").addEventListener("click",()=>closeAccount());$("#accountPanel").addEventListener("click",e=>{if(e.target.id==="accountPanel")closeAccount();const b=e.target.closest("[data-review]");if(b)reviewComment(b.dataset.id,b.dataset.review);});$("#logoutBtn").addEventListener("click",async()=>{await fetch("/api/auth/logout",{method:"POST"});state.user=null;$("#accountBtn").textContent="ورود / ثبت‌نام";$("#accountPanel").hidden=true;$("#accountForms").hidden=false;$("#accountLoggedIn").hidden=true;});
$("#today").textContent=new Intl.DateTimeFormat("fa-IR",{weekday:"long",day:"numeric",month:"long"}).format(new Date());
function maybeLoadMore(){if(state.loadingMore||!state.hasMore||Date.now()<state.retryAt||state.view!=="home"||state.query)return;const sentinel=$("#scrollSentinel");if(!sentinel||sentinel.hidden)return;const rect=sentinel.getBoundingClientRect();if(rect.top<=window.innerHeight+1800)load(true);}
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}));
if("IntersectionObserver"in window){const moreObserver=new IntersectionObserver(entries=>{if(entries.some(x=>x.isIntersecting))maybeLoadMore();},{rootMargin:"1800px 0px"});moreObserver.observe($("#scrollSentinel"));}
let scrollCheck=0;const onScrollCheck=()=>{if(scrollCheck)return;scrollCheck=requestAnimationFrame(()=>{scrollCheck=0;maybeLoadMore();});};window.addEventListener("scroll",onScrollCheck,{passive:true});window.addEventListener("resize",onScrollCheck,{passive:true});
const panelStack=[];function pushPanel(name){panelStack.push(name);history.pushState({khabarnamPanel:name},"","#"+name);}function closeAccount(fromPop=false){if(!fromPop&&panelStack.at(-1)==="account"){history.back();return;}$("#accountPanel").hidden=true;document.body.classList.remove("modal-open");if(fromPop&&panelStack.at(-1)==="account")panelStack.pop();}window.addEventListener("popstate",()=>{const p=panelStack.at(-1);if(p==="article")closeArticle(true);else if(p==="account")closeAccount(true);});const cap=window.Capacitor;const nativePlugins=cap?.isNativePlatform?.()&&cap.registerPlugin?{App:cap.registerPlugin("App"),Filesystem:cap.registerPlugin("Filesystem"),Share:cap.registerPlugin("Share")}:null;const appPlugin=nativePlugins?.App;if(appPlugin?.addListener)appPlugin.addListener("backButton",()=>{if(panelStack.length)history.back();else if(history.state)history.back();else appPlugin.exitApp?.();});try{const saved=JSON.parse(localStorage.getItem("khabarnam:newsCache")||"null");if(saved&&Array.isArray(saved.items)){state.items=byKhabarnamReceipt(stampReceived(saved.items));state.featured=byKhabarnamReceipt(stampReceived(saved.featured||[]));state.nextCursor=saved.nextCursor||state.items.length;state.hasMore=!!saved.hasMore;render();$("#status").textContent="نمایش خبرهای ذخیره‌شده؛ در حال به‌روزرسانی…";}}catch{}const storyId=new URLSearchParams(location.search).get("story");renderCategoryTabs();loadUser();loadEitaaMessages();load(false,true).then(()=>{if(storyId){const item=state.items.find(x=>x.id===storyId);if(item)openArticle(storyId);}});

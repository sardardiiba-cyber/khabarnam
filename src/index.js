const APP_VERSION = "1.3.153";
const SOURCES = ["ایرنا","ایسنا","خبرگزاری مهر","تسنیم","فارس","ایلنا","باشگاه خبرنگاران جوان","خبرگزاری دانشجو","صداوسیما","میزان","برنا","خبرگزاری آنا","ایکنا","شبستان","دفاع‌پرس","خانه ملت","خبرگزاری حوزه","رسا","ابنا","خبرآنلاین","تابناک","عصر ایران","انتخاب","فرارو","همشهری آنلاین","شرق","اعتماد","دنیای اقتصاد","اقتصادنیوز","اقتصادآنلاین","خراسان","جوان","کیهان","مشرق","جهان‌نیوز","الف","آفتاب‌نیوز","جماران","رجانیوز","پارسینه","شانا","ایتنا","دیجیاتو","ورزش سه","فرهیختگان","روزنامه ایران","خبرفوری","آخرین خبر","سازندگی","آرمان امروز"];

const HOSTS=["eitaa.com","irna.ir","isna.ir","mehrnews.com","tasnimnews.com","tasnimnews.ir","farsnews.ir","farsnews.com","ilna.ir","yjc.ir","snn.ir","iribnews.ir","irib-news.ir","mizanonline.ir","borna.news","ana.ir","iqna.ir","shabestan.news","defapress.ir","icana.ir","hawzahnews.com","rasanews.ir","abna24.com","khabaronline.ir","tabnak.ir","asriran.com","entekhab.ir","fararu.com","hamshahrionline.ir","sharghdaily.com","etemadonline.com","donya-e-eqtesad.com","eghtesadnews.com","eghtesadonline.com","khorasannews.com","javanonline.ir","kayhan.ir","mashreghnews.ir","jahannews.com","alef.ir","aftabnews.ir","jamaran.news","rajanews.com","parsine.com","shana.ir","itna.ir","digiato.com","varzesh3.com","farhikhtegandaily.com","iran-newspaper.com","khabarfoori.com","akharinkhabar.ir","sazandeginews.com","armanmeli.ir"];
function decode(value=""){let out=String(value).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1");const named={"nbsp":" ","zwnj":"‌","zwj":"‍","laquo":"«","raquo":"»","hellip":"…","ndash":"–","mdash":"—","lsquo":"‘","rsquo":"’","ldquo":"“","rdquo":"”","bull":"•","copy":"©","reg":"®","trade":"™","amp":"&","quot":'"',"apos":"'","lt":"<","gt":">"};for(let pass=0;pass<5;pass++){const before=out;out=out.replace(/&#(x[\da-f]+|\d+);/gi,(_,c)=>{const n=c[0].toLowerCase()==="x"?parseInt(c.slice(1),16):parseInt(c,10);try{return Number.isFinite(n)?String.fromCodePoint(n):_;}catch{return _;}}).replace(/&([a-z][a-z0-9]+);/gi,(m,n)=>Object.prototype.hasOwnProperty.call(named,n.toLowerCase())?named[n.toLowerCase()]:m);if(out===before)break;}return out;}
function tagValue(xml,tag){const wanted=tag.split(":").pop().toLowerCase();const matches=[...xml.matchAll(/<([\w.-]+)(?:\s[^>]*)?>([\s\S]*?)<\/\1\s*>/gi)];const found=matches.find(m=>m[1].split(":").pop().toLowerCase()===wanted);return found?found[2]:"";}
function attrValue(xml,name){const re=new RegExp(name+"=(?:\"|')([^\"']+)(?:\"|')","i");const m=xml.match(re);return m?decode(m[1]):"";}
function itemLink(item){const tags=[...item.matchAll(/<(?:[\w.-]+:)?link\b([^>]*)>([\s\S]*?)<\/(?:[\w.-]+:)?link\s*>/gi)];for(const t of tags){const href=attrValue(t[1],"href"),rel=attrValue(t[1],"rel");if(href&&(!rel||rel==="alternate"))return href;const v=clean(t[2]);if(v)return v;}const g=clean(tagValue(item,"guid"));return /^https?:\/\//i.test(g)?g:"";}
function itemVideo(item){
 const tags=[...item.matchAll(/<(?:media:)?content\b[^>]*>/gi)];
 for(const m of tags){const type=attrValue(m[0],"type"),medium=attrValue(m[0],"medium"),url=safeUrl(attrValue(m[0],"url"));if(url&&(/video/i.test(type)||medium==="video"))return url;}
 const enclosure=item.match(/<enclosure\b[^>]*>/i);if(enclosure&&/video/i.test(attrValue(enclosure[0],"type")))return safeUrl(attrValue(enclosure[0],"url"));
 const html=tagValue(item,"description")||tagValue(item,"encoded")||tagValue(item,"content");
 const source=html.match(/<(?:video|source)\b[^>]*(?:src|data-src)=["']([^"']+)["'][^>]*>/i);
 if(source)return safeVideo(source[1]);
 const frame=html.match(/<iframe\b[^>]*(?:src|data-src)=["']([^"']+)["'][^>]*>/i);
 if(frame)return safeVideo(frame[1]);
 const structured=html.match(/["'](?:contentUrl|embedUrl|videoUrl)["']\s*:\s*["']([^"']+)["']/i);
 return structured?safeVideo(structured[1]):"";
}
function itemImage(item){const media=item.match(/<(?:media:)?(?:thumbnail|content)\b[^>]*>/i);if(media){const u=attrValue(media[0],"url");if(u)return u;}const enclosure=item.match(/<enclosure\b[^>]*>/i);if(enclosure){const u=attrValue(enclosure[0],"url");if(u&&/image/i.test(attrValue(enclosure[0],"type")))return u;}const html=tagValue(item,"description")||tagValue(item,"encoded")||tagValue(item,"content");const img=html.match(/<img\b[^>]*>/i);if(img){const u=attrValue(img[0],"src")||attrValue(img[0],"data-src");if(u)return u;}return"";}
function categoryOf(v){if(/فوتبال|ورزش|تیم ملی|المپیک|لیگ/.test(v))return"sport";if(/اقتصاد|بورس|دلار|تورم|بازار|نفت|بانک/.test(v))return"economy";if(/فناوری|هوش مصنوعی|اینترنت|موبایل|گوگل|اپل|ربات/.test(v))return"tech";if(/ایران|تهران|ایرانی|مجلس|دولت|وزیر/.test(v))return"iran";return"world";}
function makeId(v){let h=2166136261;for(let i=0;i<v.length;i++){h^=v.charCodeAt(i);h=Math.imul(h,16777619);}return(h>>>0).toString(36);}
function safeUrl(v){try{const u=new URL(v);return u.protocol==="https:"||u.protocol==="http:"?u.href:"";}catch{return"";}}
function hostAllowed(v){try{const h=new URL(v).hostname.toLowerCase();return HOSTS.some(x=>h===x||h.endsWith("."+x));}catch{return false;}}

function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"public, max-age=60, s-maxage=180","x-content-type-options":"nosniff"}});}
function privateJson(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"private, no-store","x-content-type-options":"nosniff"}});}
function meta(html,key){const q="(?:\"|')";const patterns=[new RegExp("<meta[^>]+(?:property|name)="+q+key+q+"[^>]+content="+q+"([^\"']+)"+q+"[^>]*>","i"),new RegExp("<meta[^>]+content="+q+"([^\"']+)"+q+"[^>]+(?:property|name)="+q+key+q+"[^>]*>","i")];for(const p of patterns){const m=html.match(p);if(m)return decode(m[1]);}return"";}
function stripHtml(html){return clean(html.replace(/<(script|style|nav|header|footer|aside|form|noscript|svg)\b[^>]*>[\s\S]*?<\/\1>/gi," "));}
function articleBody(html,pageTitle=""){
 if(/transferring to the website|در حال انتقال به سایت مورد نظر هستید/i.test(html))return "";
 const normalize=value=>decode(String(value||"")).replace(/<[^>]*>/g," ").toLowerCase().replace(/[يى]/g,"ی").replace(/[ك]/g,"ک").replace(/[\u064B-\u065F\u0670]/g,"").replace(/[^\p{L}\p{N}]+/gu," ").trim();
 const wanted=normalize(pageTitle);
 const matchesTitle=value=>{if(!wanted)return false;const candidate=normalize(value);if(!candidate)return false;if(candidate.includes(wanted)||wanted.includes(candidate))return true;const words=wanted.split(/\s+/).filter(x=>x.length>2);const hits=words.filter(x=>candidate.includes(x)).length;return words.length>0&&hits/words.length>=0.65;};
 const cleanCandidate=value=>stripHtml(String(value||"").replace(/<(script|style|noscript|iframe|svg|nav|header|footer|aside|form|button|ul|ol)\b[^>]*>[\s\S]*?<\/\1>/gi," "));
 const paragraphs=value=>[...String(value||"").matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map(m=>cleanCandidate(m[1])).map(x=>x.replace(/\s+/g," ").trim()).filter(x=>x.length>=45&&!/^(?:کد مطلب|مطالب مرتبط|اخبار مرتبط|خبرهای مرتبط|نظر شما|دیدگاه|منبع:|عکس:|تبلیغات)/.test(x)&&!/^\d{1,2}\s+[آ-ی]+\s+\d{4}/.test(x)&&!/^https?:\/\//i.test(x));
 const makeText=fragment=>{let cleaned=String(fragment||"").replace(/<(script|style|noscript|iframe|svg|nav|header|footer|aside|form|button|ul|ol)\b[^>]*>[\s\S]*?<\/\1>/gi," ");let ps=paragraphs(cleaned);if(ps.length){const unique=[];for(const p of ps)if(!unique.includes(p))unique.push(p);return unique.join("\n\n");}return cleanCandidate(cleaned).replace(/\s+/g," ").trim();};
 const candidates=[];
 const walk=(node,depth=0)=>{if(!node||depth>8)return;if(Array.isArray(node)){for(const x of node)walk(x,depth+1);return;}if(typeof node!=="object")return;if(typeof node.articleBody==="string"&&node.articleBody.length>120){const headline=node.headline||node.name||node.alternativeHeadline||"";const body=cleanCandidate(node.articleBody);if(!wanted||!headline||matchesTitle(headline))candidates.push({text:body,rank:headline&&matchesTitle(headline)?1000:100,kind:"jsonld"});}for(const key of ["@graph","mainEntity","hasPart","mainEntityOfPage","article"])if(node[key])walk(node[key],depth+1);};
 for(const script of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){try{walk(JSON.parse(decode(script[1])));}catch{}}
 const voidTags=new Set(["area","base","br","col","embed","hr","img","input","link","meta","param","source","track","wbr"]);
 const stack=[],tokens=/<\/?([a-z][\w:-]*)\b[^>]*>/gi;let m;
 while((m=tokens.exec(html))){const raw=m[0],tag=m[1].toLowerCase(),closing=raw.startsWith("</");if(!closing){if(voidTags.has(tag)||/\/>$/.test(raw))continue;stack.push({tag,start:tokens.lastIndex,attrs:raw.slice(tag.length+1,-1)});continue;}let idx=-1;for(let i=stack.length-1;i>=0;i--)if(stack[i].tag===tag){idx=i;break;}if(idx<0)continue;const node=stack[idx];stack.length=idx;const attrs=node.attrs||"";const identity=((attrs.match(/\b(?:class|id|itemprop|data-testid|role)=["']([^"']+)["']/i)||[])[1]||"").toLowerCase();const isArticle=tag==="article";const isBody=/itemprop=["']articleBody["']/i.test(attrs)||/(?:^|[\s_-])(?:article[-_ ]?body|article[-_ ]?content|news[-_ ]?body|news[-_ ]?content|story[-_ ]?body|post[-_ ]?content|entry[-_ ]?content)(?:$|[\s_-])/.test(identity);if(!isArticle&&!isBody)continue;const fragment=html.slice(node.start,m.index);const titleMatch=matchesTitle(fragment);const text=makeText(fragment);if(text.length<180)continue;const pCount=(text.match(/\n\n/g)||[]).length+1;const rank=(isArticle?600:400)+(titleMatch?1000:0)+Math.min(pCount,12)*20+Math.min(text.length,5000)/1000;candidates.push({text,rank,kind:isArticle?"article":"body"});}
 const valid=candidates.filter(x=>x.text.length>=180).sort((a,b)=>b.rank-a.rank);if(valid.length)return valid[0].text.slice(0,24000);
 return "";
}
function authorFrom(html){const value=meta(html,"author")||meta(html,"article:author")||meta(html,"parsely-author");if(value)return value;const m=html.match(/"author"\s*:\s*(\{[\s\S]*?\}|"[^"]+")/i);if(m){try{const a=JSON.parse(m[1]);return typeof a==="string"?a:(a.name||"");}catch{}}return"";}
function sourceFrom(html,url){const s=meta(html,"og:site_name")||meta(html,"application-name");if(s)return s;try{return new URL(url).hostname.replace(/^www\./,"");}catch{return"منبع اصلی";}}
function safeVideo(value,baseUrl=""){
 try{
  const raw=String(value||"").trim();if(!raw)return "";
  const u=new URL(raw,baseUrl||"https://invalid.local/");
  if(u.protocol!=="https:"&&u.protocol!=="http:")return "";
  const host=u.hostname.toLowerCase(),path=u.pathname.toLowerCase();
  if(/\.(mp4|webm|ogg|mov|m4v|m3u8)$/i.test(path))return u.href;
  if(host==="youtu.be"){const id=u.pathname.split("/").filter(Boolean)[0];return id?"https://www.youtube-nocookie.com/embed/"+encodeURIComponent(id):"";}
  if(host==="youtube.com"||host.endsWith(".youtube.com")){const id=u.searchParams.get("v")||u.pathname.split("/").filter(Boolean).pop();return id?"https://www.youtube-nocookie.com/embed/"+encodeURIComponent(id):"";}
  if(host==="vimeo.com"||host.endsWith(".vimeo.com")){const id=u.pathname.split("/").filter(Boolean).pop();return id?"https://player.vimeo.com/video/"+encodeURIComponent(id):"";}
  if(host==="aparat.com"||host.endsWith(".aparat.com"))return u.href;
  return u.href;
 }catch{return "";}
}
function extractVideo(html,pageUrl=""){
 const source=String(html||"");
 const metas=[meta(source,"og:video:secure_url"),meta(source,"og:video"),meta(source,"og:video:url"),meta(source,"twitter:player:stream"),meta(source,"twitter:player")];
 for(const value of metas){const url=safeVideo(value,pageUrl);if(url)return url;}
 const patterns=[
  /<(?:video|source)\b[^>]*(?:src|data-src|data-original|data-file|data-video|data-hls)=["']([^"']+)["'][^>]*>/i,
  /<(?:iframe|embed)\b[^>]*(?:src|data-src|data-url)=["']([^"']+)["'][^>]*>/i,
  /<(?:div|section)\b[^>]*class=["'][^"']*(?:video|player)[^"']*["'][^>]*(?:data-src|data-url|data-file|data-video|data-hls)=["']([^"']+)["']/i,
  /["'](?:file|src|source|videoUrl|video_url|hls|mp4)["']\s*:\s*["']([^"']+)["']/i,
  /["'](?:contentUrl|embedUrl|videoUrl|video_url|file)["']\s*:\s*["']([^"']+)["']/i,
  /(?:videoUrl|video_url|playerUrl|player_url)\s*[:=]\s*["']([^"']+)["']/i
 ];
 for(const pattern of patterns){const match=source.match(pattern);if(match){const url=safeVideo(match[1],pageUrl);if(url)return url;}}
 const walk=(node,depth=0)=>{if(!node||depth>7)return "";if(Array.isArray(node)){for(const child of node){const found=walk(child,depth+1);if(found)return found;}return "";}if(typeof node!=="object")return "";if(/VideoObject/i.test(String(node["@type"]||""))){for(const key of ["contentUrl","embedUrl","url"]){const found=safeVideo(node[key],pageUrl);if(found)return found;}}for(const value of Object.values(node)){if(value&&typeof value==="object"){const found=walk(value,depth+1);if(found)return found;}}return "";};
 for(const script of source.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){try{const found=walk(JSON.parse(decode(script[1])));if(found)return found;}catch{}}
 return "";
}
async function extractVideoFromPage(html,pageUrl){
 const direct=extractVideo(html,pageUrl);if(direct)return direct;
 const scripts=[...String(html||"").matchAll(/<script\b[^>]*src=["']([^"']+)["'][^>]*>/gi)].map(x=>x[1]).filter(x=>/video|player|embed|play/i.test(x)).slice(0,4);
 for(const src of scripts){try{
  const url=new URL(decode(src),pageUrl);if(url.origin!==new URL(pageUrl).origin)continue;
  const response=await fetch(url.href,{headers:{"User-Agent":"Mozilla/5.0 Khabarnam/1.3.119","Accept":"text/javascript,application/javascript,text/html,*/*"},signal:AbortSignal.timeout(7000)});
  if(!response.ok)continue;const body=await response.text();
  const found=extractVideo(body,pageUrl);if(found)return found;
  const candidates=[...body.matchAll(/(?:file|src|source|videoUrl|contentUrl)\s*[:=]\s*["']([^"']+)["']/gi)];
  for(const match of candidates){const value=safeVideo(decode(match[1]),pageUrl);if(value&&/\.(?:mp4|webm|ogg|mov|m4v|m3u8)(?:[?#]|$)/i.test(value))return value;}
 }catch{}}
 return "";
}
async function articleResponse(request,env){const requestUrl=new URL(request.url);let requested=requestUrl.searchParams.get("url")||"";const encodedPath=requestUrl.pathname.startsWith("/api/article/")?requestUrl.pathname.slice("/api/article/".length):"";if(encodedPath){try{const base64=encodedPath.replace(/-/g,"+").replace(/_/g,"/").padEnd(Math.ceil(encodedPath.length/4)*4,"=");requested=decodeURIComponent(atob(base64));}catch{return json({error:"پیوند خبر نامعتبر است."},400);}}const target=safeUrl(requested);if(!target||!hostAllowed(target))return json({error:"دامنه خبر در فهرست منابع مجاز نیست."},400);try{const response=await fetch(target,{headers:{"User-Agent":"Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Mobile Safari/537.36","Accept":"text/html,application/xhtml+xml,application/xhtml+xml;q=0.9,*/*;q=0.8","Accept-Language":"fa-IR,fa;q=0.9,en-US;q=0.7,en;q=0.6","Cache-Control":"no-cache","Pragma":"no-cache"},redirect:"follow",signal:AbortSignal.timeout(20000)});if(!response.ok)throw new Error("HTTP "+response.status);if(!hostAllowed(response.url||target))throw new Error("منبع به دامنه‌ای خارج از فهرست مجاز هدایت شد.");const html=await response.text();const rawTitle=meta(html,"og:title")||meta(html,"twitter:title")||(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)||[])[1]||"خبر";const title=clean(rawTitle).replace(/\s*[،,|·]\s*(?:گروه\s+(?:سیاسی|اقتصادی|اجتماعی|بین.?الملل)[^،|·]{0,50}[،,|·]\s*)?[۰-۹0-9]{1,2}\s+[آ-ی]+\s+[۰-۹0-9]{4}[\s\S]*$/u,"").replace(/\s*[،,|·]\s*(?:نظر|دیدگاه|در صف انتشار|تکراری|غیرقابل انتشار)[\s\S]*$/u,"").trim();const image=safeUrl(meta(html,"og:image")||meta(html,"twitter:image")||meta(html,"twitter:image:src"));const video=await extractVideoFromPage(html,response.url||target)||safeVideo(requestUrl.searchParams.get("video")||"",response.url||target);const description=meta(html,"og:description")||meta(html,"description");const extractedText=articleBody(html,decode(title));const hasFullText=extractedText.length>=180;const text=hasFullText?extractedText:clean(description);if(!text)throw new Error("محتوای قابل نمایش در دسترس نیست.");const foundAuthor=authorFrom(html);const rawAuthor=foundAuthor&&!foundAuthor.includes("@")?foundAuthor:"";const attribution=(text+" "+description).slice(0,900).match(/(?:به گزارش|به نقل از)\s*(?:خبرگزاری\s*)?(تسنیم|ایسنا|ایرنا|مهر|فارس|ایلنا|خبرآنلاین|تابناک|عصر ایران|آنا|صداوسیما|خبرگزاری دانشجو|باشگاه خبرنگاران جوان|الجزیره|گاردین|فرانس اینفو)/)||text.trimStart().match(/^(تسنیم|ایسنا|ایرنا|مهر|فارس|ایلنا|خبرآنلاین|تابناک|عصر ایران|آنا|صداوسیما|خبرگزاری دانشجو|باشگاه خبرنگاران جوان|الجزیره|گاردین|فرانس اینفو)\s*[\/|:]/);const publisher=attribution?({"تسنیم":"خبرگزاری تسنیم","مهر":"خبرگزاری مهر","فارس":"خبرگزاری فارس","آنا":"خبرگزاری آنا"}[attribution[1]]||attribution[1]):sourceFrom(html,target);const siteName=sourceFrom(html,target);const genericAuthor=/^(خبرفوری|خبر فوری|آخرین خبر|برترین‌ها|خبرگزاری مهر|خبرگزاری تسنیم|ایرنا|ایسنا|ایلنا|خبرآنلاین|تابناک|عصر ایران|خبرگزاری آنا|Mehr News Agency)$/i.test(rawAuthor);const author=rawAuthor&&!genericAuthor&&!rawAuthor.includes("@")&&rawAuthor!==siteName?rawAuthor:"";const publishedAt=meta(html,"article:published_time")||meta(html,"datePublished");let summary="";let aiGenerated=false;if(text.length>180&&env.AI&&typeof env.AI.run==="function"){try{const result=await Promise.race([env.AI.run("@cf/zai-org/glm-4.7-flash",{messages:[{role:"system",content:"تو دبیر تحریریه خبرنام هستی. فقط بر اساس متن ورودی، فارسی روان و بی‌طرف بنویس. هیچ واقعیت، نقل‌قول، نام، عدد، تاریخ، علت یا جزئیاتی را که صریحاً در متن نیامده اضافه نکن. هیچ چیزی را حدس نزن و جزئیات معمول خبری مانند روند دستگیری، تحقیقات یا تحویل به مراجع قضایی را مگر آنکه صریحاً در منبع آمده باشد ننویس. هر عدد باید دقیقاً در متن منبع وجود داشته باشد. اگر داده‌ها مبهم یا متناقض‌اند، آن‌ها را با نسبت دادن به منبع بیان کن یا حذف کن. متن را بازنویسی و خلاصه کن، نه اینکه عین متن را کپی کنی. خروجی 2 تا 4 جمله کوتاه باشد؛ اگر متن کوتاه است فقط همان مقدار را خلاصه کن."},{role:"user",content:"عنوان: "+decode(title)+"\nتوضیح: "+decode(description)+"\nمتن منبع:\n"+text.slice(0,12000)}],max_completion_tokens:500,temperature:0,chat_template_kwargs:{enable_thinking:false}})]);summary=String(result?.response||result?.choices?.[0]?.message?.content||result?.result?.response||"").trim();const sourceNumbers=new Set((text.match(/[۰-۹0-9]+/g)||[]));const summaryNumbers=summary.match(/[۰-۹0-9]+/g)||[];if(summaryNumbers.some(n=>!sourceNumbers.has(n)))summary="";if(summary.length>text.length)summary="";aiGenerated=!!summary;}catch{}}if(!summary){summary=text.slice(0,650).trim();if(summary.length<text.length)summary+="…";}return json({title:clean(title),image,video,hasVideo:!!video||/(?:<video\b|<source\b[^>]*type=["']video\/|<iframe\b[^>]*(?:player|video)|class=["'][^"']*\b(?:video|player)\b|data-(?:video|file|src)=)/i.test(html),description:clean(description),text:summary,fullText:text,author:clean(author),publisher:clean(publisher),publishedAt,originalUrl:response.url||target,aiGenerated,notice:!hasFullText?"متن اصلی این خبر از صفحه ناشر استخراج نشد؛ برای مطالعه متن کامل، منبع اصلی را باز کنید.":aiGenerated?"این متن با کمک هوش مصنوعی خبرنام بازنویسی و خلاصه شده است؛ برای جزئیات کامل به منبع اصلی مراجعه کنید.":"این گزیده از متن منتشرشده در منبع اصلی تهیه شده است."});}catch(e){return json({error:"دریافت متن خبر ممکن نشد: "+String(e.message||e)},502);}}
function importanceScore(item){const title=(item.title+" "+(item.description||"")).toLowerCase();let score=0;const rules=[/فوری|فوق.?العاده|هم.?اکنون|لحظاتی پیش/,/حمله|انفجار|زلزله|سیل|آتش.?سوزی|حادثه|ترور|درگذشت|کشته|مفقود/,/رئیس.?جمهور|رهبر|وزیر|مجلس|دولت|انتخابات|مذاکرات|تحریم/,/نرخ ارز|دلار|تورم|بورس|قیمت بنزین|نفت|اقتصاد/,/جنگ|آتش.?بس|موشک|امنیت|بحران/];for(let i=0;i<rules.length;i++)if(rules[i].test(title))score+=[5,4,3,3,4][i];const age=Date.parse(item.receivedAt);if(Number.isFinite(age))score+=Math.max(0,3-(Date.now()-age)/3600000);return score;}

async function publishedFeedResponse(request,kind="news",env={}){
 const url=new URL(request.url),limit=Math.max(1,Math.min(100,Number(url.searchParams.get("limit")||100))),before=url.searchParams.get("before")||"";
 const feedKind=kind==="messenger"?"messenger":"news";
 const cacheKey=new Request("https://khabarnam.internal/published-feed-v3-"+feedKind+"-"+limit+"-"+(before||"latest"));
 if(!url.searchParams.has("refresh")){try{const hit=await caches.default.match(cacheKey);if(hit)return hit;}catch{}}
 let payload=null,usedSnapshot=false,liveError="";
 // The intelligence Worker is the canonical feed. Fetch it first so a stale
 // GitHub snapshot cannot hide newly reviewed/published stories.
 try{
  const endpoint=new URL("https://khabarnam-intelligence.sardardiiba.workers.dev/api/feed");
  endpoint.searchParams.set("limit",String(limit));
  endpoint.searchParams.set("kind",feedKind);
  if(before)endpoint.searchParams.set("before",before);
  const makeLiveRequest=target=>new Request(target,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(12000)});
  let response=null,bindingError="";
  if(env.INTELLIGENCE&&typeof env.INTELLIGENCE.fetch==="function"){
   try{
    const internalEndpoint=new URL("https://khabarnam-intelligence.internal/api/feed");
    internalEndpoint.searchParams.set("limit",String(limit));
    internalEndpoint.searchParams.set("kind",feedKind);
    if(before)internalEndpoint.searchParams.set("before",before);
    response=await env.INTELLIGENCE.fetch(makeLiveRequest(internalEndpoint.toString()));
   }catch(error){bindingError=String(error.message||error);}
  }
  if(!response||!response.ok){
   const publicResponse=await fetch(endpoint.toString(),{headers:{Accept:"application/json"},signal:AbortSignal.timeout(12000),cf:{cacheTtl:45,cacheEverything:true}});
   if(publicResponse.ok)response=publicResponse;
   else throw new Error((bindingError?"Service Binding: "+bindingError+"; ":"")+(response?"Service Binding HTTP "+response.status+"; ":"")+"Public endpoint HTTP "+publicResponse.status);
  }
  const live=await response.json();
  if(!live||!Array.isArray(live.items))throw new Error("ساختار خوراک زنده نامعتبر است");
  payload=live;
 }catch(error){liveError=String(error.message||error);}
 // If the live feed is temporarily unavailable or has no published items,
 // use only a recent prepared snapshot as a continuity fallback (max 6 hours).
 if((!payload||payload.items.length===0)&&!before){
  try{
   const snapshotUrl="https://raw.githubusercontent.com/sardardiiba-cyber/khabarnam/news-snapshots/feeds/"+feedKind+".json";
   const snapshotResponse=await fetch(snapshotUrl,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(10000),cf:{cacheTtl:45,cacheEverything:true}});
   if(snapshotResponse.ok){
    const snapshot=await snapshotResponse.json();
    const generated=Date.parse(snapshot?.generatedAt||"");
    const fresh=Number.isFinite(generated)&&Date.now()-generated<=6*60*60*1000&&generated<=Date.now()+5*60*1000;
    if(snapshot&&snapshot.schemaVersion===1&&snapshot.kind===feedKind&&Array.isArray(snapshot.items)&&snapshot.items.length>0&&fresh){
     payload=snapshot;usedSnapshot=true;
    }
   }
  }catch{}
 }
 if(!payload)throw new Error("خوراک منتشرشده موتور خبرنام در دسترس نیست"+(liveError?": "+liveError:""));
 const rows=Array.isArray(payload.items)?payload.items:[];
 const items=rows.map(row=>{const names=Array.isArray(row.source_names)?row.source_names:[],links=(Array.isArray(row.source_urls)?row.source_urls:[]).map(x=>({name:String(x.name||""),url:safeUrl(x.url||"")})).filter(x=>x.name&&x.url&&hostAllowed(x.url));const body=String(row.body||row.summary||"").trim(),title=String(row.title||"").trim();if(title.length<8||body.length<30||!links.length)return null;const first=links[0];return{id:(feedKind==="messenger"?"messenger-":"intelligence-")+String(row.id||makeId(title+body)),title,description:String(row.summary||body).slice(0,900),summary:String(row.summary||body).slice(0,900),fullText:body,text:body,url:first.url,originalUrl:first.url,source:first.name,sourceName:first.name,publisher:first.name,sourceNames:names,sourceUrls:links,image:safeUrl(row.image_url||row.image||""),video:"",hasVideo:false,publishedAt:row.published_at||"",receivedAt:row.first_seen_at||row.published_at||"",category:categoryOf(title),intelligenceFeed:true,intelligenceId:String(row.id||""),platform:feedKind==="messenger"?"eitaa":undefined};}).filter(Boolean).slice(0,limit);
 const channels=feedKind==="messenger"?EITAA_CHANNELS.map(channel=>({name:channel.name,url:channel.url,ok:true,count:items.filter(item=>item.sourceNames.includes(channel.name)||item.source===channel.name).length})):undefined;
 const data={ok:true,version:APP_VERSION,items,nextCursor:payload.nextCursor||null,generatedAt:payload.generatedAt||new Date().toISOString(),feedStatus:[{source:usedSnapshot?"نسخه پشتیبان آماده GitHub Actions":"خوراک زنده موتور هوشمندی خبرنام",ok:true,count:items.length,error:liveError||null}],totalApprovedSources:feedKind==="news"?SOURCES.length:2,...(channels?{channels}:{})};
 const out=json(data,200);try{await caches.default.put(cacheKey,out.clone());}catch{}return out;
}
async function newsResponse(request,env){try{return await publishedFeedResponse(request,"news",env);}catch(error){return json({ok:false,error:String(error.message||error),items:[],feedStatus:[],nextCursor:null},503);}}
async function eitaaMessagesResponse(request,env){try{return await publishedFeedResponse(request,"messenger",env);}catch(error){return json({ok:false,error:String(error.message||error),items:[],feedStatus:[],nextCursor:null},503);}}

const EITAA_CHANNELS=[{username:"irane_bidar",name:"ایران بیدار",url:"https://eitaa.com/irane_bidar"},{username:"bidariymelat",name:"بیداری ملت",url:"https://eitaa.com/bidariymelat"}];

const SESSION_COOKIE="kn_session";
const encoder=new TextEncoder();
function toHex(bytes){return [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,"0")).join("");}
async function digest(value){return toHex(await crypto.subtle.digest("SHA-256",encoder.encode(value)));}
function randomToken(){const b=crypto.getRandomValues(new Uint8Array(32));return btoa(String.fromCharCode(...b)).replace(/\\+/g,"-").replace(/\\//g,"_").replace(/=+$/,"");}
async function hashPassword(password,salt){const key=await crypto.subtle.importKey("raw",encoder.encode(password),"PBKDF2",false,["deriveBits"]);const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt:Uint8Array.from(salt.match(/../g),x=>parseInt(x,16)),iterations:150000,hash:"SHA-256"},key,256);return toHex(bits);}
function cookieValue(request,name){const header=request.headers.get("Cookie")||"";const match=header.match(new RegExp("(?:^|;\\s*)"+name+"=([^;]+)"));return match?match[1]:"";}
async function currentUser(request,env){if(!env.DB)return null;const token=cookieValue(request,SESSION_COOKIE);if(!token)return null;const row=await env.DB.prepare("SELECT u.id,u.username,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>datetime('now')").bind(await digest(token)).first();return row||null;}
function authCookie(token,maxAge=2592000){return SESSION_COOKIE+"="+token+"; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age="+maxAge;}
async function authApi(request,env,path){if(!env.DB)return json({error:"پایگاه داده حساب‌های کاربری هنوز به سرویس متصل نشده است."},503);if(path==="/api/auth/me"){const user=await currentUser(request,env);return privateJson({user});}if(path==="/api/auth/logout"){const token=cookieValue(request,SESSION_COOKIE);if(token)await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await digest(token)).run();return new Response(JSON.stringify({ok:true}),{headers:{"content-type":"application/json; charset=utf-8","set-cookie":authCookie("",0)}});}if(request.method!=="POST")return json({error:"روش درخواست مجاز نیست."},405);let body;try{body=await request.json();}catch{return json({error:"درخواست نامعتبر است."},400);}if(path==="/api/auth/register"){const username=String(body.username||"").trim();const email=String(body.email||"").trim().toLowerCase();const password=String(body.password||"");if(!/^[\\p{L}\\p{N}_-]{3,24}$/u.test(username)||password.length<10)return json({error:"نام کاربری باید ۳ تا ۲۴ نویسه و گذرواژه دست‌کم ۱۰ نویسه باشد."},400);const salt=toHex(crypto.getRandomValues(new Uint8Array(16)));const id=crypto.randomUUID();try{await env.DB.prepare("INSERT INTO users(id,username,email,password_hash,password_salt,role) VALUES(?,?,?,?,?,'user')").bind(id,username,email||null,await hashPassword(password,salt),salt).run();}catch{return json({error:"این نام کاربری یا ایمیل قبلاً ثبت شده است."},409);}const token=randomToken();await env.DB.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,datetime('now','+30 days'))").bind(await digest(token),id).run();return new Response(JSON.stringify({user:{id,username,role:"user"}}),{headers:{"content-type":"application/json; charset=utf-8","set-cookie":authCookie(token)}});}if(path==="/api/auth/login"){const login=String(body.login||"").trim();const password=String(body.password||"");const user=await env.DB.prepare("SELECT id,username,email,password_hash,password_salt,role FROM users WHERE username=? COLLATE NOCASE OR email=? COLLATE NOCASE LIMIT 1").bind(login,login).first();if(!user||await hashPassword(password,user.password_salt)!==user.password_hash)return json({error:"نام کاربری یا گذرواژه نادرست است."},401);const token=randomToken();await env.DB.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,datetime('now','+30 days'))").bind(await digest(token),user.id).run();return new Response(JSON.stringify({user:{id:user.id,username:user.username,role:user.role}}),{headers:{"content-type":"application/json; charset=utf-8","set-cookie":authCookie(token)}});}return json({error:"مسیر حساب کاربری پیدا نشد."},404);}
async function commentsApi(request,env,url){if(!env.DB)return json({error:"سامانه دیدگاه هنوز آماده اتصال نیست."},503);if(request.method==="GET"){const articleId=url.searchParams.get("articleId")||"";const rows=await env.DB.prepare("SELECT id,username,body,created_at FROM comments WHERE article_id=? AND status='approved' ORDER BY created_at DESC LIMIT 100").bind(articleId).all();return json({comments:rows.results||[]});}if(request.method==="POST"){const user=await currentUser(request,env);if(!user)return json({error:"برای ثبت دیدگاه ابتدا وارد حساب کاربری شوید."},401);let body;try{body=await request.json();}catch{return json({error:"درخواست نامعتبر است."},400);}const articleId=String(body.articleId||"").slice(0,100),comment=String(body.body||"").trim();if(!articleId||comment.length<3||comment.length>1200)return json({error:"متن دیدگاه باید بین ۳ تا ۱۲۰۰ نویسه باشد."},400);const id=crypto.randomUUID();await env.DB.prepare("INSERT INTO comments(id,article_id,user_id,username,body,status) VALUES(?,?,?,?,?,'pending')").bind(id,articleId,user.id,user.username,comment).run();return privateJson({ok:true,status:"pending",message:"دیدگاه برای بررسی مدیر ارسال شد."},201);}return json({error:"روش درخواست مجاز نیست."},405);}
async function adminCommentsApi(request,env,url){if(!env.DB)return json({error:"پایگاه داده مدیریت متصل نیست."},503);const user=await currentUser(request,env);if(!user||user.role!=="admin")return json({error:"دسترسی مدیر لازم است."},403);if(request.method==="GET"){const rows=await env.DB.prepare("SELECT id,article_id,username,body,created_at FROM comments WHERE status='pending' ORDER BY created_at ASC LIMIT 200").all();return privateJson({comments:rows.results||[]});}if(request.method==="PATCH"){let body;try{body=await request.json();}catch{return json({error:"درخواست نامعتبر است."},400);}const id=decodeURIComponent(url.pathname.split("/").pop()||"");const status=body.status==="approved"?"approved":body.status==="rejected"?"rejected":"";if(!id||!status)return json({error:"وضعیت بررسی نامعتبر است."},400);await env.DB.prepare("UPDATE comments SET status=?,reviewed_at=CURRENT_TIMESTAMP,reviewed_by=? WHERE id=? AND status='pending'").bind(status,user.id,id).run();return privateJson({ok:true,status});}return privateJson({error:"روش درخواست مجاز نیست."},405);}
function clean(value=""){return decode(value).replace(/<(script|style|nav|header|footer|aside|form|noscript|svg)\b[^>]*>[\s\S]*?<\/\1>/gi," ").replace(/<br\s*\/?>/gi,"\n").replace(/<\/(p|div|li|h[1-6]|blockquote)\s*>/gi,"\n\n").replace(/<[^>]*>/g," ").replace(/[ \t\f\v]+/g," ").replace(/\n[ \t]+/g,"\n").replace(/\n{3,}/g,"\n\n").trim();}
export default{async fetch(request,env){const url=new URL(request.url);if(url.pathname.startsWith("/api/auth/"))return authApi(request,env,url.pathname);if(url.pathname==="/api/comments")return commentsApi(request,env,url);if(url.pathname==="/api/admin/comments"||url.pathname.startsWith("/api/admin/comments/"))return adminCommentsApi(request,env,url);if(url.pathname==="/api/messages/eitaa"){if(request.method!=="GET")return new Response("Method Not Allowed",{status:405});return eitaaMessagesResponse(request,env);}if(url.pathname==="/api/news"){if(request.method!=="GET"&&request.method!=="HEAD")return new Response("Method Not Allowed",{status:405,headers:{allow:"GET, HEAD"}});const response=await newsResponse(request,env);return request.method==="HEAD"?new Response(null,{status:response.status,headers:response.headers}):response;}if(url.pathname==="/api/health"){return privateJson({version:APP_VERSION,aiAvailable:!!env.AI,feedCount:0,approvedSourceCount:SOURCES.length,databaseAvailable:!!env.DB});}if(url.pathname==="/api/article"||url.pathname.startsWith("/api/article/")){if(request.method!=="GET")return new Response("Method Not Allowed",{status:405,headers:{allow:"GET"}});return articleResponse(request,env);}if(url.pathname==="/admin"||url.pathname==="/admin/")return env.ASSETS.fetch(new Request(new URL("/admin.html",url),request));return env.ASSETS.fetch(request);}};

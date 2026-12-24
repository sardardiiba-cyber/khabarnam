const FEEDS = [
  { url: "https://snn.ir/fa/rss/allnews", source: "خبرگزاری دانشجو" },
  { url: "https://www.yjc.ir/fa/rss/allnews", source: "باشگاه خبرنگاران جوان" },
  { url: "https://www.tasnimnews.ir/fa/rss/feed/0/0/8/1/TopStories", source: "خبرگزاری تسنیم" },
  { url: "https://www.irib-news.ir/fa/rss/allnews?", source: "صداوسیما" },
  { url: "https://www.mashreghnews.ir/rss", source: "مشرق" },
  { url: "https://kayhan.ir/fa/rss/allnews", source: "روزنامه کیهان" },
  { url: "https://www.mehrnews.com/rss", source: "خبرگزاری مهر" },
  { url: "https://www.javanonline.ir/fa/rss/allnews", source: "روزنامه جوان" },
  { url: "https://www.khabarfoori.com/feeds", source: "خبرفوری" }
];

function decodeXml(value = "") {
  return String(value)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#(x[\da-f]+|\d+);/gi, (_, code) => {
      const n = code[0].toLowerCase() === "x"
        ? parseInt(code.slice(1), 16)
        : parseInt(code, 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : _;
    })
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">");
}

function textOf(value = "") {
  return decodeXml(value.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function tagValue(xml, tag) {
  const match = xml.match(new RegExp(
    "<(?:[\\w.-]+:)?" + tag + "(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w.-]+:)?" + tag + "\\s*>",
    "i"
  ));
  return match ? match[1] : "";
}

function linkOf(item) {
  const linkTag = item.match(/<(?:[\w.-]+:)?link\b([^>]*)>([\s\S]*?)<\/(?:[\w.-]+:)?link\s*>/i);
  if (linkTag) {
    const href = linkTag[1].match(/\bhref=["']([^"']+)["']/i);
    const rel = linkTag[1].match(/\brel=["']([^"']+)["']/i);
    if (href && (!rel || rel[1] === "alternate")) return decodeXml(href[1]).trim();
    const value = textOf(linkTag[2]);
    if (value) return value;
  }
  const guid = textOf(tagValue(item, "guid"));
  return /^https?:\/\//i.test(guid) ? guid : "";
}

function categoryOf(value) {
  if (/فوتبال|ورزش|تیم ملی|المپیک|لیگ/.test(value)) return "sport";
  if (/اقتصاد|بورس|دلار|تورم|بازار|نفت|بانک/.test(value)) return "economy";
  if (/فناوری|هوش مصنوعی|اینترنت|موبایل|گوگل|اپل|ربات/.test(value)) return "tech";
  if (/ایران|تهران|ایرانی|مجلس|دولت|وزیر/.test(value)) return "iran";
  return "world";
}

function makeId(value) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

async function readFeed(feed) {
  const response = await fetch(feed.url, {
    headers: { "User-Agent": "Khabarnam/1.0 RSS reader", "Accept": "application/rss+xml, application/xml, text/xml" },
    cf: { cacheTtl: 180, cacheEverything: true }
  });
  if (!response.ok) throw new Error(feed.source + ": HTTP " + response.status);
  const xml = await response.text();
  const entries = [...xml.matchAll(/<(?:item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/(?:item|entry)\s*>/gi)];
  return entries.slice(0, 40).map(([_, item]) => {
    const title = textOf(tagValue(item, "title"));
    const description = textOf(tagValue(item, "description") || tagValue(item, "summary") || tagValue(item, "content:encoded"));
    const url = linkOf(item);
    const publishedAt = textOf(tagValue(item, "pubDate") || tagValue(item, "pubdate") || tagValue(item, "published") || tagValue(item, "updated"));
    return {
      id: makeId(url || title),
      title,
      description: description.slice(0, 300),
      url,
      publishedAt,
      source: feed.source,
      category: categoryOf(title + " " + description)
    };
  }).filter(item => item.title && /^https?:\/\//i.test(item.url));
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=60, s-maxage=180",
      "x-content-type-options": "nosniff"
    }
  });
}

async function newsResponse() {
  const results = await Promise.allSettled(FEEDS.map(readFeed));
  const items = results.flatMap(result => result.status === "fulfilled" ? result.value : []);
  const unique = [...new Map(items.map(item => [item.id, item])).values()]
    .sort((a, b) => (Date.parse(b.publishedAt) || 0) - (Date.parse(a.publishedAt) || 0))
    .slice(0, 80);
  return json({
    version: "1.0.6",
    updatedAt: new Date().toISOString(),
    items: unique,
    feedStatus: results.map((result, index) => ({
      source: FEEDS[index].source,
      ok: result.status === "fulfilled" && result.value.length > 0,
      count: result.status === "fulfilled" ? result.value.length : 0,
      error: result.status === "rejected" ? String(result.reason?.message || result.reason) : null
    }))
  }, unique.length ? 200 : 503);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/news") {
      if (request.method !== "GET" && request.method !== "HEAD") {
        return new Response("Method Not Allowed", { status: 405, headers: { allow: "GET, HEAD" } });
      }
      const response = await newsResponse();
      return request.method === "HEAD"
        ? new Response(null, { status: response.status, headers: response.headers })
        : response;
    }
    return env.ASSETS.fetch(request);
  }
};

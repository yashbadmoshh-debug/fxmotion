// The FX MOTION website on Cloudflare Pages. You don't have to change this file.
//
// Every name in index.html, like data-v="effects", gets its text from your list in Cloudflare:
// Storage & databases → Workers KV → fxmotion → KV Pairs → key: effects, value: 3,000+ → Add entry.
// It shows on the site after a minute or two. All names are listed at the top of index.html.
// Variables and Secrets of the project work too, but only after the next upload.

const IPA = { name: "FXMotion-Dec25-v13-signed.ipa", size: 8496873 }; // the .ipa that was uploaded together with this file

const NAMES = ["effects", "presets", "animations", "styles", "fonts", "blends", "languages", "looks", "ios", "version", "date", "size", "download", "headline", "intro", "banner", "news", "features", "tiktok", "instagram", "youtube", "discord", "telegram"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SOCIAL = { tiktok: "https://www.tiktok.com/@", instagram: "https://www.instagram.com/", youtube: "https://www.youtube.com/@", discord: "https://discord.gg/", telegram: "https://t.me/" };

let kept = { at: 0, values: {} };

/** The list. It's looked up again when it's older than half a minute. If Cloudflare can't read it right now, the last known one is used. */
async function list(url, env, ctx) {
  const kv = Object.entries(env).find(([k, x]) => k !== "ASSETS" && x && typeof x === "object" && typeof x.getWithMetadata === "function" && typeof x.list === "function")?.[1];
  if (!kv) return {};
  const fresh = () => Date.now() - kept.at < 30_000, box = new Request(url.origin + "/the-list");
  if (fresh()) return kept.values;
  try { const x = await (await caches.default.match(box))?.json(); if (x?.at > kept.at) kept = x; } catch {}
  if (fresh()) return kept.values;
  try {
    let keys = NAMES, found;
    // Any spelling counts: "Effects " is the same name as "effects".
    try { keys = (await kv.list({ limit: 100 })).keys.map((k) => k.name); } catch {}
    try { found = [...await kv.get(keys)]; } catch { found = await Promise.all(keys.map(async (k) => [k, await kv.get(k)])); }
    const values = {};
    for (const [k, t] of found) if (t !== null && String(t).trim()) values[k.trim().toLowerCase()] = String(t).trim();
    kept = { at: Date.now(), values };
    ctx.waitUntil(caches.default.put(box, new Response(JSON.stringify(kept), { headers: { "cache-control": "max-age=604800" } })).catch(() => {}));
  } catch {}
  return kept.values;
}

/** Everything that is set, plus what the name of the .ipa says: "FXMotion-Dec25-v13-signed.ipa" is v13 from December 25. */
async function settings(url, env, ctx) {
  const v = {};
  for (const [name, value] of Object.entries(env)) if (["string", "number"].includes(typeof value) && String(value).trim()) v[name.trim().toLowerCase()] = String(value).trim();
  Object.assign(v, await list(url, env, ctx));
  const own = file(v.download ?? ""), name = own ? nameOf(own) : IPA.name;
  v.download = own;
  const version = name.match(/(?:^|[-_ ])v(\d+(?:[._]\d+)*)/i), day = name.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[-_ ]?(\d{1,2})(?!\d)/i);
  if (!v.version && version) v.version = "v" + version[1].replace(/_/g, ".");
  if (!v.date && day) v.date = MONTHS.find((m) => m.toLowerCase().startsWith(day[1].toLowerCase())) + " " + Number(day[2]);
  if (!v.size && !own && IPA.size) v.size = (IPA.size / 1e6).toFixed(1) + " MB";
  return v;
}

/** The link to the file itself, also from the page GitHub or Dropbox shows for it. Anything that isn't a link is ignored. */
function file(link) {
  const github = link.match(/^https?:\/\/(?:www\.)?github\.com\/([^/]+)\/([^/]+)\/(?:blob|raw)\/(?:refs\/heads\/)?([^?#]+)/i);
  if (github) return `https://raw.githubusercontent.com/${github[1]}/${github[2]}/${github[3]}`;
  if (/^https?:\/\/(www\.)?dropbox\.com\//i.test(link)) return link.replace(/([?&])dl=0/, "$1dl=1");
  return /^https?:\/\/[^\s/]+\.[^\s/]+\//i.test(link) ? link : "";
}

const nameOf = (link) => { try { return decodeURIComponent(new URL(link).pathname.split("/").pop()); } catch { return ""; } };
const safe = (t) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** "Title: text | Title: text" */
const lines = (t) => t.split(/\||\n/).map((x) => x.trim()).filter(Boolean).map((x) => { const i = x.search(/:\s/); return i > 0 && i < 60 ? [x.slice(0, i), x.slice(i + 1).trim()] : ["", x]; });

/** The page with everything from the list in it. */
async function show(url, env, v) {
  const text = {
    element(e) {
      const t = v[e.getAttribute("data-v")?.toLowerCase()];
      if (t === undefined) return;
      e.setInnerContent(t.split("|").map((x) => safe(x.trim())).join("<br>"), { html: true });
      e.removeAttribute("hidden");
    }
  };
  const links = {
    element(e) {
      const name = e.getAttribute("data-link");
      if (name === "download") return e.setAttribute("href", "/download");
      const t = v[name];
      if (!t) return;
      e.setAttribute("href", /^https?:\/\//i.test(t) ? t : /[/.]\w+\//.test(t) ? "https://" + t : SOCIAL[name] + encodeURIComponent(t.replace(/^@/, "")));
      e.setAttribute("target", "_blank"); e.setAttribute("rel", "noopener"); e.removeAttribute("hidden");
    }
  };
  const lists = { element(e) { const t = v[e.getAttribute("data-list")]; if (t) e.setInnerContent(lines(t).map(([a, b]) => `<li>${a ? `<b>${safe(a)}</b>` : ""}${safe(b)}</li>`).join(""), { html: true }); } };
  const cards = {
    element(e) {
      const t = v[e.getAttribute("data-cards")];
      if (!t) return;
      e.setInnerContent(lines(t).map(([a, b], i) => `<article><h3 class="${"pvm"[i % 3]}"><i class="fa fa-star long" aria-hidden="true"></i><span>${safe(a || "New")}</span></h3><p>${safe(b)}</p></article>`).join(""), { html: true });
      e.removeAttribute("hidden");
    }
  };
  const page = await env.ASSETS.fetch(new Request(new URL("/", url)));
  const html = new Response(page.body, { status: page.status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache", "x-content-type-options": "nosniff", "referrer-policy": "strict-origin-when-cross-origin" } });
  return new HTMLRewriter().on("[data-v]", text).on("[data-link]", links).on("[data-list]", lists).on("[data-cards]", cards)
    .on('meta[property="og:image"]', { element(e) { e.setAttribute("content", url.origin + "/icon.png"); } }).transform(html);
}

/** Hands out the .ipa from the site's own address. */
async function download(request, url, env, v) {
  const inside = !v.download, part = request.headers.get("range"), ask = new Headers({ "user-agent": "fxmotion-site" });
  if (inside && !IPA.name) return Response.redirect(url.origin + "/", 302);
  if (part) ask.set("range", part);
  let r;
  try {
    r = inside ? await env.ASSETS.fetch(new Request(new URL("/" + encodeURIComponent(IPA.name), url), { method: request.method, headers: ask }))
      : await fetch(v.download, { method: request.method, headers: ask, redirect: "follow" });
  } catch {}
  // GitHub sometimes turns away busy addresses. Then the visitor gets the file straight from there. The same goes for links to a page.
  if (!r?.ok || (r.headers.get("content-type") || "").startsWith("text/html")) return inside ? new Response("The file isn't there.", { status: 404 }) : Response.redirect(v.download, 302);
  const name = (inside ? IPA.name : nameOf(v.download)).replace(/[^\w.\- ]/g, "") || "FXMotion.ipa";
  const h = new Headers({ "content-type": "application/octet-stream", "content-disposition": `attachment; filename="${/\.\w{2,5}$/.test(name) ? name : name + ".ipa"}"`, "cache-control": "no-cache" });
  for (const k of ["content-length", "content-range", "accept-ranges", "etag", "last-modified"]) if (r.headers.has(k)) h.set(k, r.headers.get(k));
  return new Response(r.body, { status: r.status, headers: h });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method !== "GET" && request.method !== "HEAD") return new Response("Not allowed", { status: 405, headers: { allow: "GET, HEAD" } });
    switch (url.pathname) {
      case "/icon.png": return env.ASSETS.fetch(request);
      case "/favicon.ico": case "/apple-touch-icon.png": case "/apple-touch-icon-precomposed.png": return env.ASSETS.fetch(new Request(new URL("/icon.png", url)));
      case "/download": return download(request, url, env, await settings(url, env, ctx));
      case "/robots.txt": return new Response("User-agent: *\nAllow: /\n", { headers: { "content-type": "text/plain" } });
      case "/": case "/index.html": return show(url, env, await settings(url, env, ctx));
    }
    return IPA.name && url.pathname === "/" + encodeURIComponent(IPA.name) ? download(request, url, env, {}) : Response.redirect(url.origin + "/", 302);
  }
};

// İlerleme Raporu sayfasındaki "Otomatik ilan takibi" kutusu + eklenti bağlama + otomatik doldurma testi (sahte Supabase).
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const kok = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const uid = "11111111-2222-3333-4444-555555555555";
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const jwt = b64({ alg: "none" }) + "." + b64({ sub: uid, exp: 9999999999 }) + ".x";
const TOKEN = "a".repeat(64);
let baglaCagrildi = 0;
const veri = { tarih: "2026-12-14", kaynaklar: {
  "sahibinden.com": { tarih: "2026-12-14", ilanlar: [{ no: "1350000001", baslik: "MURADİYE MERKEZDE SATILIK 2+1 SIFIR DAİRE", fiyat: "3.150.000 TL", v: 2496, f: 9 }, { no: "1350000002", baslik: "SOMA ZEYTİNLİK", fiyat: "4.750.000 TL", v: 243, f: 2 }] },
  "hepsiemlak.com": { tarih: "2026-12-14", ilanlar: [{ no: "154167-1", baslik: "MURADİYE MERKEZ'DE SATILIK 2+1 SIFIR DAİRE", fiyat: "3.150.000 TL", v: 88, f: 1 }] } } };

const ekDir = path.join(kok, "chrome-eklenti/mulkmatik-ilan-takibi");
const prof = fs.mkdtempSync(path.join(os.tmpdir(), "pr-"));
const ctx = await chromium.launchPersistentContext(prof, { headless: true, channel: "chromium", viewport: { width: 1200, height: 900 },
  args: process.env.EKLENTISIZ ? [] : [`--disable-extensions-except=${ekDir}`, `--load-extension=${ekDir}`] });
// Eklentinin gerçek siteleri açmasını engelle (bu test yalnız sayfa tarafını sınar).
for (const h of ["https://ofisim.sahibinden.com/**", "https://hesabim.hepsiemlak.com/**", "https://myremax.remax.com.tr/**"]) await ctx.route(h, (r) => r.fulfill({ body: "<p>test</p>", contentType: "text/html" }));
await ctx.route("https://emlkcrm.com.tr/**", (r) => {
  const p = decodeURIComponent(new URL(r.request().url()).pathname).replace(/^\//, "") || "index.html";
  const f = path.join(kok, p);
  if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: "" });
  const tip = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml" }[path.extname(f)] || "application/octet-stream";
  return r.fulfill({ body: fs.readFileSync(f), contentType: tip });
});
await ctx.route("https://tffvwxskvjuxoekwgdef.supabase.co/**", (r) => {
  const u = r.request().url(); const j = (o, s = 200) => r.fulfill({ status: s, contentType: "application/json", body: JSON.stringify(o), headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" } });
  if (r.request().method() === "OPTIONS") return j({});
  if (u.includes("/auth/v1/user")) return j({ id: uid, email: "danisman@ornek.com" });
  if (u.includes("rpc/emlakcrm_entitlement_status")) return j({ allowed: true, role: "subscriber" });
  if (u.includes("rpc/emlakcrm_ilan_eklenti_baglan")) { baglaCagrildi++; return j(TOKEN); }
  if (u.includes("rpc/emlakcrm_ilan_eklenti_kaydet")) return j({ ok: true });
  if (u.includes("/rest/v1/emlakcrm_ilan_istatistik")) return j(baglaCagrildi ? [{ data: veri }] : []);
  if (u.includes("/rest/v1/emlakcrm_portfoy_analiz")) return j([]);
  return j([]);
});
const sayfa = await ctx.newPage();
const hatalar = [];
sayfa.on("pageerror", (e) => hatalar.push("pageerror: " + e.message));
await sayfa.addInitScript(([jwt, uid]) => {
  if (location.hostname !== "emlkcrm.com.tr") return;
  const s = JSON.stringify({ access_token: jwt, refresh_token: "r", verified_user_id: uid, user: { id: uid, email: "danisman@ornek.com" } });
  sessionStorage.setItem("emlakcrm_auth_session_v1", s);
  localStorage.setItem("emlakcrm_active_account_v1", uid);
  const key = "emlakcrm_portfoy_rapor_v1__owner_" + uid;
  if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ portfolios: [{ id: "p1", title: "Muradiye merkezde satılık 2+1 sıfır daire", price: "3.150.000", location: "Yunusemre", acts: [], reports: [], sites: [] }], drafts: {}, siteCatalog: ["sahibinden.com", "hepsiemlak.com", "remax.com"] }));
}, [jwt, uid]);
await sayfa.goto("https://emlkcrm.com.tr/portfoy-rapor.html");
await sayfa.waitForTimeout(4000);
const serit = () => sayfa.evaluate(() => { const e = document.getElementById("ilanTakibiSerit"); return e ? { gorunur: !e.hidden && getComputedStyle(e).display !== "none", metin: e.textContent.replace(/\s+/g, " ").trim(), oncesi: e.nextElementSibling?.className } : null; });
const s0 = await serit();
console.log("şerit (önce):", JSON.stringify(s0));
if (process.env.EKLENTISIZ) {
  const ok = s0?.gorunur && /Eklentiyi kur/.test(s0.metin) && s0.oncesi === "portfolioHeading";
  await ctx.close(); console.log(ok ? "TÜM TESTLER GEÇTİ (eklentisiz şerit)" : "BAŞARISIZ: eklentisiz şerit"); process.exit(ok ? 0 : 1);
}
if (!s0?.gorunur || !/kurulu/.test(s0.metin)) hatalar.push("kurulu-bağlı değil şeridi yok");
// Rapor sekmesine geç ve portföyü seç
await sayfa.evaluate(() => { const r = document.getElementById("reportPanel"); r.hidden = false; for (let e = r; e; e = e.parentElement) { if (e.hidden) e.hidden = false; } r.scrollIntoView(); });
await sayfa.waitForSelector("#ilanTakibiKutu", { state: "attached", timeout: 15000 });
await sayfa.waitForFunction(() => /bağlı değil|Eklentiyi bağla/.test(document.getElementById("ilanTakibiKutu").textContent), null, { timeout: 15000 });
console.log("kutu (önce):", (await sayfa.textContent("#ilanTakibiKutu")).replace(/\s+/g, " "));
await sayfa.evaluate(() => document.getElementById("ilanTakibiSeritBagla").click());
await sayfa.waitForFunction(() => /Eklenti bağlı/.test(document.getElementById("ilanTakibiKutu").textContent), null, { timeout: 20000 });
const s1 = await serit(); console.log("şerit (sonra):", JSON.stringify(s1)); if (s1?.gorunur) hatalar.push("bağlandıktan sonra şerit kaybolmadı");
console.log("kutu (sonra):", (await sayfa.textContent("#ilanTakibiKutu")).replace(/\s+/g, " "));
// Veri: bağlantıdan sonra sayfa yeniden yüklenince kullanıcının kendi satırı gelir.
await sayfa.reload(); await sayfa.waitForTimeout(4000);
await sayfa.evaluate(() => { const r = document.getElementById("reportPanel"); r.hidden = false; for (let e = r; e; e = e.parentElement) { if (e.hidden) e.hidden = false; } r.scrollIntoView(); });
await sayfa.waitForTimeout(3000);
const degerler = await sayfa.evaluate(() => [...document.querySelectorAll('#trackingStats input')].map((i) => i.dataset.site + i.dataset.f + "=" + i.value));
console.log("İlan Takibi alanları:", degerler.join(" "), "| mesaj:", await sayfa.textContent("#trackingMessage"));
try { await sayfa.locator("#sitesPanel").screenshot({ path: process.env.SS || "/tmp/ilan-takibi-kutu.png", timeout: 5000 }); } catch (e) { console.log("ekran görüntüsü alınamadı (panel gizli)"); }
const durum = await sayfa.evaluate(() => document.documentElement.dataset.mulkmatikIlanTakibi);
await ctx.close();
const beklenen = ["0v=2496", "0f=9", "1v=88", "1f=1"];
const eksik = beklenen.filter((b) => !degerler.includes(b));
if (eksik.length) hatalar.push("eksik doldurma: " + eksik.join(","));
if (baglaCagrildi !== 1) hatalar.push("bağlan rpc çağrısı " + baglaCagrildi);
console.log(hatalar.length ? "BAŞARISIZ: " + hatalar.join(" | ") : "TÜM TESTLER GEÇTİ (eklenti " + durum + ")");
process.exit(hatalar.length ? 1 : 0);

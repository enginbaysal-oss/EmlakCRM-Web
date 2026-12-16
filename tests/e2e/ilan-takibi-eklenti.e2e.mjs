// Mulkmatik İlan Takibi eklentisi uçtan uca testi (gerçek sitelere ve canlı Supabase'e dokunmaz).
// Çalıştırma: node tests/e2e/ilan-takibi-eklenti.e2e.mjs
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const kok = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const kayitlar = [];
const sunucu = http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    if (req.method === "OPTIONS") { res.writeHead(204, cors()); return res.end(); }
    if (req.url.startsWith("/rest/v1/rpc/emlakcrm_ilan_eklenti_kaydet")) {
      const b = JSON.parse(body);
      if (b.p_token !== "a".repeat(64)) { res.writeHead(401, cors()); return res.end('{"message":"invalid_token"}'); }
      kayitlar.push(b);
      res.writeHead(200, { ...cors(), "Content-Type": "application/json" });
      return res.end(JSON.stringify({ ok: true }));
    }
    if (req.url.startsWith("/ayar.json")) { res.writeHead(200, { ...cors(), "Content-Type": "application/json" }); return res.end("{}"); }
    res.writeHead(404, cors()); res.end();
  });
});
const cors = () => ({ "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" });
await new Promise((r) => sunucu.listen(0, "127.0.0.1", r));
const yerel = "http://127.0.0.1:" + sunucu.address().port;

// Eklentinin test kopyası: Supabase ve ayar adresi yerel sunucuya çevrilir.
const ekDir = fs.mkdtempSync(path.join(os.tmpdir(), "ek-"));
fs.cpSync(path.join(kok, "chrome-eklenti/mulkmatik-ilan-takibi"), ekDir, { recursive: true });
let bg = fs.readFileSync(path.join(ekDir, "background.js"), "utf8")
  .replace('"https://tffvwxskvjuxoekwgdef.supabase.co"', JSON.stringify(yerel))
  .replace('"https://emlkcrm.com.tr/assets/ilan-takibi-ayar.json"', JSON.stringify(yerel + "/ayar.json"));
fs.writeFileSync(path.join(ekDir, "background.js"), bg);
const man = JSON.parse(fs.readFileSync(path.join(ekDir, "manifest.json"), "utf8"));
man.host_permissions.push("http://127.0.0.1/*");
fs.writeFileSync(path.join(ekDir, "manifest.json"), JSON.stringify(man));

// ---- Sahte site sayfaları ----
const tiklananYasak = [];
const sah = Array.from({ length: 17 }, (_, i) => ({ no: String(1350000000 + i), b: "TEST İLAN " + i + " SATILIK DAİRE", f: (1000000 + i * 1000).toLocaleString("de-DE") + " TL", n: [100 + i, i, i % 3, 0] }));
const sahKart = (x) => `<div class="card"><figure><img><figcaption>${x.no}</figcaption></figure><div><a class="link-listing" href="#">${x.b}</a><span>${x.f}</span><span>Satılık Daire Yunusemre / Muradiye</span><span>Yayından Kalkacağı Tarih: 11.01.2027 22:51</span><ul>${x.n.map((n) => `<li>${n}</li>`).join("")}</ul><button onclick="window.parent;fetch('/yasak?doping')">Doping Uygula</button><button onclick="fetch('/yasak?islem')">İşlemler</button></div></div>`;
let sahYonlendirmeYapildi = false;
function sahSayfa(url) {
  const u = new URL(url);
  if (u.pathname === "/ilanlarim" && !sahYonlendirmeYapildi) { sahYonlendirmeYapildi = "bekliyor"; return { redirect: "https://ofisim.sahibinden.com/durum-bildirimi" }; }
  if (u.pathname === "/durum-bildirimi") return { html: "<h1>Ödenmemiş Faturanız Bulunmaktadır</h1><a href='/'>Bana Özel Özet</a>" };
  if (u.pathname === "/") { sahYonlendirmeYapildi = true; return { html: "<h1>Emlak Ofisim</h1>" }; }
  if (u.pathname === "/ilanlarim") {
    const p = Number(u.searchParams.get("p") || 1);
    const liste = sah.slice((p - 1) * 10, p * 10);
    // Kartlar geç gelir (Angular benzeri).
    return { html: `<div id="k"></div><nav><ul class="pagination"><li class="${p >= 2 ? "disabled" : ""}"><a aria-label="Next" href="" class="page-link" onclick="event.preventDefault();location.href='/ilanlarim?storeUserId=1&p=${p + 1}'">Sonraki</a></li></ul></nav><script>setTimeout(()=>{document.getElementById('k').innerHTML=${JSON.stringify(liste.map(sahKart).join(""))}},800)</script>` };
  }
  return { html: "?" };
}
const hep = Array.from({ length: 13 }, (_, i) => ({ no: "154167-" + (900 + i), b: "HEPSİ TEST " + i + " ZEYTİNLİK", f: "2.350.000 TL", n: [50 + i, 1, 0, i % 2, 0] }));
const hepSayfa = () => ({ html: hep.map((x) => `<div class="portfolio-list-card"><span>${x.no}</span><h3>${x.b}</h3><b>${x.f}</b><p>Satılık Daire &gt; Şehzadeler &gt; Utku</p><p>Bitiş Tarihi: 07.03.2027</p>${x.n.map((n) => `<span>${n}</span>`).join("")}<button onclick="fetch('/yasak?turbola')">Turbola</button></div>`).join("") });
const rem = Array.from({ length: 16 }, (_, i) => ({ p: "P" + String(60000000 + i), g: 10 + i, v: 1095 + i }));
function remSayfa(url) {
  // 15 Ara 2026'da gerçek MyREMAX sayfasından alınan yapı: KTDatatable, AJAX sayfalama (adres değişmez).
  const satir = (x) => `<tr class="datatable-row"><td data-field="Photo"></td><td class="datatable-cell" data-field="Title" aria-label="REMAX TEST ${x.p} TAM BAŞLIK"><span><div><span class="propertyTitle">REMAX TEST ${x.p} TAM...</span></div><ul class="breadcrumb"><li><a href="/tr-TR/Property/Detail?id=1"><b>${x.p}</b></a></li><li>Satılık</li></ul><span><i class="fa fa-calendar-alt"></i> ${x.g} gündür yayında </span><br><div><span class="d-flex"><i class="fa fa-eye text-primary"></i> <span>${x.v.toLocaleString("de-DE")}</span></span></div></span></td><td data-field="OwnerContactName">Gizli Kişi +90 (555) 000 00 00</td></tr>`;
  const sayfa = (p) => rem.slice((p - 1) * 10, p * 10).map(satir).join("");
  return { html: `<table><tbody id="t">${sayfa(1)}</tbody></table><div class="datatable-pager"><a title="Sonraki" class="datatable-pager-link datatable-pager-link-next" data-page="2" id="n">›</a></div>
<script>document.getElementById("n").onclick=()=>{const n=document.getElementById("n");if(n.hasAttribute("disabled"))return;setTimeout(()=>{document.getElementById("t").innerHTML=${JSON.stringify(sayfa(2))};n.className+=" datatable-pager-link-disabled";n.setAttribute("disabled","disabled")},700)}</script>` };
}

const prof = fs.mkdtempSync(path.join(os.tmpdir(), "pr-"));
const ctx = await chromium.launchPersistentContext(prof, {
  headless: true, channel: "chromium",
  args: [`--disable-extensions-except=${ekDir}`, `--load-extension=${ekDir}`]
});
await ctx.route("https://ofisim.sahibinden.com/**", (r) => { const s = sahSayfa(r.request().url()); return s.redirect ? r.fulfill({ status: 302, headers: { location: s.redirect } }) : r.fulfill({ contentType: "text/html; charset=utf-8", body: s.html }); });
await ctx.route("https://hesabim.hepsiemlak.com/**", (r) => r.fulfill({ contentType: "text/html; charset=utf-8",
  // HEPSI_BOS: yayında ilanı olmayan hesap; HEPSI_UYARI: sayfa açılışta uyarı penceresi açıp takılır.
  body: process.env.HEPSI_BOS ? "<h2>AKTİF İLANLAR (0)</h2><p>Aktif ilanınız bulunmamaktadır.</p>" : process.env.HEPSI_UYARI ? "<script>alert('Aktif ilanınız bulunmamaktadır')</script><p>boş</p>" : hepSayfa().html }));
await ctx.route("https://myremax.remax.com.tr/**", (r) => {
  const u = r.request().url();
  if (process.env.REMAX_GIRIS && !u.includes("/Login")) return r.fulfill({ status: 302, headers: { location: "https://myremax.remax.com.tr/tr-TR/Login?ReturnUrl=%2ftr-TR%2fProperty" } });
  if (u.includes("/Login")) return r.fulfill({ contentType: "text/html", body: "<form><input name=u><input type=password></form>" });
  return r.fulfill({ contentType: "text/html; charset=utf-8", body: remSayfa(u).html });
});
await ctx.route("**/yasak**", (r) => { tiklananYasak.push(r.request().url()); return r.fulfill({ body: "" }); });
await ctx.route("https://emlkcrm.com.tr/**", (r) => r.fulfill({ contentType: "text/html; charset=utf-8", body: "<!doctype html><title>t</title><p>test</p>" }));

let [sw] = ctx.serviceWorkers();
if (!sw) sw = await ctx.waitForEvent("serviceworker");

const sayfa = await ctx.newPage();
await sayfa.goto("https://emlkcrm.com.tr/portfoy-rapor.html");
const isaret = await sayfa.evaluate(() => document.documentElement.dataset.mulkmatikIlanTakibi);
console.log("eklenti işareti:", isaret);
const kopru = (tip, veri) => sayfa.evaluate(([tip, veri]) => new Promise((res) => {
  const istekId = "t" + Math.random();
  addEventListener("message", function f(e) { if (e.data?.type === "mulkmatik-ilan-takibi:cevap" && e.data.istekId === istekId) { removeEventListener("message", f); res(e.data); } });
  postMessage({ type: "mulkmatik-ilan-takibi:" + tip, istekId, ...veri }, location.origin);
}), [tip, veri]);
console.log("durum (önce):", JSON.stringify(await kopru("durum", {})));
console.log("bağla:", (await kopru("bagla", { token: process.env.TOKEN_HATALI ? "b".repeat(64) : "a".repeat(64), hesap: "test@ornek.com" })).mesaj);

const bas = Date.now();
while (Date.now() - bas < 420000) {
  const d = await kopru("durum", {});
  if (d.sonCalisma && !d.calisiyor) { console.log("bitti:", JSON.stringify(d.kaynakDurum)); break; }
  await new Promise((r) => setTimeout(r, 2000));
}
const ozet = kayitlar.map((k) => ({ kaynak: k.p_kaynak, n: k.p_veri.ilanlar.length, ornek: k.p_veri.ilanlar[0], son: k.p_veri.ilanlar.at(-1) }));
console.log(JSON.stringify(ozet, null, 1));
console.log("yasak tıklama:", tiklananYasak.length);
const hatalar = [];
if (process.env.HEPSI_BOS || process.env.HEPSI_UYARI) {
  const d = await kopru("durum", {});
  console.log("senaryo durumu:", JSON.stringify(d.kaynakDurum));
  const ok = d.kaynakDurum["remax.com"]?.durum === "ok" && d.kaynakDurum["remax.com"]?.ilan === 16 && d.kaynakDurum["sahibinden.com"]?.ilan === 17 && d.kaynakDurum["hepsiemlak.com"]?.durum !== "ok";
  await ctx.close(); sunucu.close(); console.log(ok ? "TÜM TESTLER GEÇTİ (Hepsiemlak boş/takılı, MyREMAX okundu)" : "BAŞARISIZ"); process.exit(ok ? 0 : 1);
}
if (process.env.REMAX_GIRIS || process.env.TOKEN_HATALI) {
  const d = await kopru("durum", {});
  console.log("senaryo durumu:", JSON.stringify({ bagli: d.bagli, hata: d.baglantiHatasi, kd: d.kaynakDurum }));
  await ctx.close(); sunucu.close(); process.exit(0);
}
const s = ozet.find((x) => x.kaynak === "sahibinden.com"), h = ozet.find((x) => x.kaynak === "hepsiemlak.com"), r = ozet.find((x) => x.kaynak === "remax.com");
if (s?.n !== 17) hatalar.push("sahibinden 17 değil");
if (s && (s.ornek.v !== 100 || s.ornek.f !== 0 || s.ornek.baslik !== "TEST İLAN 0 SATILIK DAİRE" || s.ornek.fiyat !== "1.000.000 TL")) hatalar.push("sahibinden alanlar");
if (h?.n !== 13) hatalar.push("hepsiemlak 13 değil");
if (h && (h.ornek.v !== 50 || h.ornek.arama !== 1 || h.ornek.baslik !== "HEPSİ TEST 0 ZEYTİNLİK")) hatalar.push("hepsiemlak alanlar");
if (r?.n !== 16) hatalar.push("remax 16 değil");
if (r && (r.ornek.v !== 1095 || r.ornek.gun !== 10 || r.ornek.portfoy !== "P60000000" || r.ornek.baslik !== "REMAX TEST P60000000 TAM BAŞLIK")) hatalar.push("remax alanlar");
if (r && JSON.stringify(r).includes("Gizli")) hatalar.push("mülk sahibi bilgisi alındı");
if (tiklananYasak.length) hatalar.push("yasak düğmeye tıklandı");
const pencereler = (await ctx.pages()).length;
console.log("açık sayfa:", pencereler);
await ctx.close(); sunucu.close();
console.log(hatalar.length ? "BAŞARISIZ: " + hatalar.join(", ") : "TÜM TESTLER GEÇTİ");
process.exit(hatalar.length ? 1 : 0);

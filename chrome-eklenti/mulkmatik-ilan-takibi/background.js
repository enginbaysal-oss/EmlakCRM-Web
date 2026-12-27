// Mulkmatik İlan Takibi — haftada bir, kullanıcının kendi oturumuyla ilan panellerini okur.
// SADECE OKUR: ilan sayfalarında yalnız sayfa geçişi ("Sonraki") bağlantısına tıklanır, başka hiçbir düğmeye dokunulmaz.
// Kişisel bilgi (mülk sahibi adı/telefonu) okunmaz; yalnız ilan no, başlık, fiyat ve sayılar gönderilir.

const SUPA = "https://tffvwxskvjuxoekwgdef.supabase.co";
const KEY = "sb_publishable_ADLnhwviFBqWtBkq94Adag_ULlAuzUe";
const AYAR_URL = "https://emlkcrm.com.tr/assets/ilan-takibi-ayar.json";
const HAFTA_DK = 7 * 24 * 60;
const KAYNAKLAR = ["sahibinden.com", "hepsiemlak.com", "remax.com"];

// Sayfa yapısı değişince eklentiyi yeniden yayınlamadan düzeltebilmek için bu ayarlar
// emlkcrm.com.tr/assets/ilan-takibi-ayar.json'dan (yalnız veri, kod değil) güncellenebilir.
const VARSAYILAN = {
  "sahibinden.com": {
    url: "https://ofisim.sahibinden.com/ilanlarim",
    araUrl: ["https://ofisim.sahibinden.com/"],
    yolDesen: "^/ilanlarim",
    girisDesen: "secure\\.sahibinden\\.com|/giris|/login",
    kart: "a.link-listing",
    kartUst: "figcaption",
    noDesen: "\\b(\\d{10})\\b",
    baslik: "anchor",
    sayiAyrac: "Yayından Kalkacağı Tarih:\\s*[\\d.]+\\s*[\\d:]*",
    bosDesen: "Yayında Olan İlanlar\\s*\\(0\\)|yayında ilanınız bulunmamaktadır",
    alanlar: ["v", "f", "mesaj", "alarm"],
    sonraki: ["a.page-link[aria-label=Next]", "a[aria-label=Next]"]
  },
  "hepsiemlak.com": {
    url: "https://hesabim.hepsiemlak.com/portfoy/hepsiemlak?pageType=ACTIVE",
    araUrl: [],
    yolDesen: "^/portfoy",
    girisDesen: "/giris|/login|giris\\.hepsiemlak",
    kart: ".portfolio-list-card",
    kartUst: "",
    noDesen: "\\b(\\d{3,8}-\\d{1,7})\\b",
    baslik: "noFiyatArasi",
    sayiAyrac: "Bitiş Tarihi:\\s*[\\d.]+",
    bosDesen: "AKT[İI]F İLANLAR\\s*\\(0\\)|aktif ilan[ıi]n[ıi]z bulunma|hen[üu]z ilan[ıi]n[ıi]z yok|ilan bulunamad[ıi]",
    alanlar: ["v", "arama", "f", "mesaj", "whatsapp"],
    not: "Hepsiemlak gösterim sayıları 24 saat gecikmeli yansıyabilir.",
    sonraki: ["a[aria-label=Next]", "button[aria-label=Next]", "li.next a", ".pagination-next"]
  },
  "remax.com": {
    url: "https://myremax.remax.com.tr/tr-TR/Property",
    araUrl: [],
    yolDesen: "/Property",
    girisDesen: "/Login",
    // 15 Ara 2026 gerçek sayfada doğrulandı: KTDatatable, satır başına td[data-field=Title] (mülk sahibi ayrı hücrede, okunmaz).
    kart: "td[data-field=Title]",
    kartUst: "",
    noDesen: "\\b(P\\d{8})\\b",
    gunDesen: "(\\d+)\\s*gündür\\s*yayında",
    goz: ["[class*=eye]", "[class*=Eye]", "[class*=view]", "[class*=View]", "[title*=örüntülen]"],
    gozDesen: "(\\d[\\d.]*)\\s*(?:görüntülenme|Görüntülenme)",
    baslik: "attr:aria-label",
    alanlar: [],
    not: "MyREMAX'te yalnız görüntülenme var.",
    sonraki: ["a.datatable-pager-link-next", "a[aria-label=Next]", "li.next a", "a[rel=next]"]
  }
};

const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
// Bir işlem takılırsa (ör. sitenin açtığı uyarı penceresi) en çok "ms" bekler, sonra "deger" döner.
const sureli = (p, ms, deger) => Promise.race([p, bekle(ms).then(() => deger)]);
const KAYNAK_SINIR = 4 * 60000; // bir site en çok 4 dakika; takılırsa sıradaki siteye geçilir
const bugun = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" });
const al = (k) => chrome.storage.local.get(k);
const yaz = (o) => chrome.storage.local.set(o);

async function ayarlar() {
  const out = JSON.parse(JSON.stringify(VARSAYILAN));
  try {
    const r = await fetch(AYAR_URL, { cache: "no-store" });
    if (r.ok) {
      const uzak = await r.json();
      for (const k of KAYNAKLAR) {
        if (uzak && typeof uzak[k] === "object") {
          for (const [alan, deger] of Object.entries(uzak[k])) {
            // Yalnız veri kabul edilir: metin, metin listesi, boolean.
            if (typeof deger === "string" || typeof deger === "boolean" ||
                (Array.isArray(deger) && deger.every((x) => typeof x === "string"))) out[k][alan] = deger;
          }
        }
      }
    }
  } catch (_) {}
  return out;
}

function planla() {
  chrome.alarms.get("haftalik", (a) => {
    if (!a) chrome.alarms.create("haftalik", { delayInMinutes: 60, periodInMinutes: HAFTA_DK });
  });
}

chrome.runtime.onInstalled.addListener(planla);
chrome.runtime.onStartup.addListener(async () => {
  planla();
  const { token, sonCalisma } = await al(["token", "sonCalisma"]);
  if (token && (!sonCalisma || Date.now() - sonCalisma > HAFTA_DK * 60000)) calistir("acilis");
});
chrome.alarms.onAlarm.addListener(async (a) => {
  if (a.name !== "haftalik") return;
  const { token } = await al("token");
  if (token) calistir("haftalik");
});

chrome.runtime.onMessage.addListener((m, sender, cevap) => {
  (async () => {
    if (m.tip === "durum") return cevap(await durum());
    if (m.tip === "bagla") {
      // Yalnız Mulkmatik sitesindeki köprüden ya da eklentinin kendi penceresinden kabul edilir.
      const url = sender.url || "";
      if (!/^https:\/\/(emlkcrm\.com\.tr|(www\.)?mulkmatik\.com)\//.test(url)) return cevap({ hata: "izin_yok" });
      await yaz({ token: m.token, hesap: m.hesap || "", bagliTarih: Date.now(), baglantiHatasi: "" });
      planla();
      calistir("ilk");
      return cevap({ ...(await durum()), mesaj: "Bağlandı. İlk okuma arka planda başladı." });
    }
    if (m.tip === "simdi-oku") {
      const { token } = await al("token");
      if (!token) return cevap({ hata: "bagli_degil" });
      calistir("elle");
      return cevap({ ...(await durum()), mesaj: "Okuma başladı. Birkaç dakika sürebilir." });
    }
    if (m.tip === "cikis") {
      const { token } = await al("token");
      if (token) {
        try {
          await fetch(SUPA + "/rest/v1/rpc/emlakcrm_ilan_eklenti_cikis", {
            method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" },
            body: JSON.stringify({ p_token: token })
          });
        } catch (_) {}
      }
      await chrome.storage.local.remove(["token", "hesap", "bagliTarih"]);
      rozet();
      return cevap(await durum());
    }
    cevap({ hata: "bilinmeyen" });
  })();
  return true;
});

async function durum() {
  const s = await al(["token", "hesap", "bagliTarih", "sonCalisma", "kaynakDurum", "calisiyor", "baglantiHatasi"]);
  const alarm = await chrome.alarms.get("haftalik");
  return {
    surum: chrome.runtime.getManifest().version,
    bagli: !!s.token,
    hesap: s.hesap || "",
    sonCalisma: s.sonCalisma || null,
    sonraki: alarm ? alarm.scheduledTime : null,
    calisiyor: !!(s.calisiyor && Date.now() - s.calisiyor < 15 * 60000),
    kaynakDurum: s.kaynakDurum || {},
    baglantiHatasi: s.baglantiHatasi || ""
  };
}

async function rozet() {
  const { kaynakDurum = {}, token, baglantiHatasi } = await al(["kaynakDurum", "token", "baglantiHatasi"]);
  const sorun = !token || baglantiHatasi || Object.values(kaynakDurum).some((d) => d && d.durum === "giris");
  chrome.action.setBadgeText({ text: sorun && token ? "!" : "" });
  chrome.action.setBadgeBackgroundColor({ color: "#d97706" });
}

async function sekmeHazir(tabId, sinir = 25000) {
  const bas = Date.now();
  while (Date.now() - bas < sinir) {
    try {
      const t = await chrome.tabs.get(tabId);
      if (t.status === "complete") { await bekle(1500); return true; }
    } catch (_) { return false; }
    await bekle(400);
  }
  return false;
}

async function enjekte(tabId, kaynak, a, oncekiIlk, ctl) {
  for (let i = 0; i < 4; i++) {
    if (ctl && ctl.iptal) return { durum: "hata", mesaj: "Zaman aşımı" };
    try {
      const sonuc = await sureli(chrome.scripting.executeScript({ target: { tabId }, func: okuSayfa, args: [kaynak, a, oncekiIlk] }), 45000, "sure");
      if (sonuc === "sure") return { durum: "hata", mesaj: "Sayfa yanıt vermedi (site bir uyarı penceresi açmış olabilir)." };
      const [r] = sonuc;
      if (r && r.result) return r.result;
    } catch (_) {}
    await bekle(1500);
    await sekmeHazir(tabId, 10000);
  }
  return { durum: "hata", mesaj: "Sayfa okunamadı." };
}

async function kaynakOku(kaynak, a, ctl = {}) {
  let pencere = null;
  try {
    // 20 Ara (1.0.4): küçültülmüş pencerede sayfa "gizli" sayılıyor; Hepsiemlak ilan kartlarını, MyREMAX 2. sayfa
    // görüntülenme sayılarını hiç çizmiyordu ("ilan bulunamadı" / boş sayı). Artık küçük, odak almayan normal pencere
    // ekranın sağ alt köşesinde açılır ve okuma bitince kapanır (1.0.5: öne gelir).
    // 1.0.5: odak almayan pencere ana pencerenin arkasında kalınca Windows onu "örtülü" sayıyor, sayfa yine çizilmiyordu.
    // Okuma penceresi öne gelir; iş bitince önceki pencereye odak geri verilir.
    let yer = {};
    try {
      const ana = await chrome.windows.getLastFocused();
      if (ana && ana.id != null) ctl.oncekiPencere = ana.id;
      // 1.0.6 (27 Ara): 480x360 pencerede sahibinden ve Hepsiemlak dar ekran düzenine geçip ilan kartlarını çizmiyordu (kart: 0).
      // Varsayılan 1100x800; uzaktan ayarda "pencere": "GENxYUK" ile değiştirilebilir.
      const [W, H] = String(a.pencere || "1100x800").split("x").map((x) => Math.max(400, Math.min(1920, parseInt(x, 10) || 0)));
      if (ana && ana.width && ana.height) yer = { left: Math.max(0, (ana.left || 0) + ana.width - W - 16), top: Math.max(0, (ana.top || 0) + ana.height - H - 16) };
      yer.width = W; yer.height = H;
    } catch (_) { yer = { width: 1100, height: 800 }; }
    const secenek = [{ ...yer }, { width: 1100, height: 800 }, {}];
    for (const b of secenek) {
      try { pencere = await chrome.windows.create({ url: a.url, focused: true, state: "normal", ...b }); break; }
      catch (e) { if (b === secenek[secenek.length - 1]) throw e; }
    }
    ctl.pencereId = pencere.id;
    const tabId = pencere.tabs[0].id;
    await sekmeHazir(tabId);
    const ilanlar = new Map();
    let ilk = null, yonlendirme = 0;
    for (let sayfa = 0; sayfa < 40; sayfa++) {
      if (ctl.iptal) break;
      const r = await enjekte(tabId, kaynak, a, ilk, ctl);
      if (r.durum === "yonlendirme" && yonlendirme < 2) {
        // ör. sahibinden "durum bildirimi" ara sayfası: ana sayfaya uğrayıp listeye dön.
        yonlendirme++;
        for (const u of a.araUrl || []) { await chrome.tabs.update(tabId, { url: u }); await sekmeHazir(tabId); }
        await chrome.tabs.update(tabId, { url: a.url });
        await sekmeHazir(tabId);
        sayfa--;
        continue;
      }
      if (r.durum !== "ok") {
        if (ilanlar.size) break; // sonraki sayfa okunamadıysa okunanlarla yetin
        return { durum: r.durum, mesaj: r.mesaj || "" };
      }
      let yeni = 0;
      for (const x of r.ilanlar) if (x.no && !ilanlar.has(x.no)) { ilanlar.set(x.no, x); yeni++; }
      if (!r.sonraki || !yeni) break;
      ilk = r.ilk;
      await bekle(1200);
      await sekmeHazir(tabId, 15000);
    }
    return { durum: ilanlar.size ? "ok" : "bos", ilanlar: [...ilanlar.values()] };
  } catch (e) {
    return { durum: "hata", mesaj: String(e && e.message || e) };
  } finally {
    if (pencere) { try { await chrome.windows.remove(pencere.id); } catch (_) {} }
    if (ctl.oncekiPencere != null) { try { await chrome.windows.update(ctl.oncekiPencere, { focused: true }); } catch (_) {} }
  }
}

async function gonder(token, kaynak, veri) {
  const r = await fetch(SUPA + "/rest/v1/rpc/emlakcrm_ilan_eklenti_kaydet", {
    method: "POST",
    headers: { apikey: KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ p_token: token, p_kaynak: kaynak, p_veri: veri })
  });
  if (r.ok) return { ok: true };
  const metin = await r.text();
  return { ok: false, gecersiz: /invalid_token/.test(metin), mesaj: metin.slice(0, 200) };
}

async function calistir(neden) {
  const s = await al(["token", "calisiyor", "kaynakDurum"]);
  if (!s.token) return;
  if (s.calisiyor && Date.now() - s.calisiyor < 15 * 60000) return;
  await yaz({ calisiyor: Date.now() });
  // Uzun okumada arka plan çalışanı kapanmasın.
  const canli = setInterval(() => { try { chrome.runtime.getPlatformInfo(() => {}); } catch (_) {} }, 20000);
  const kaynakDurum = s.kaynakDurum || {};
  const tarih = bugun();
  try {
    const a = await ayarlar();
    for (const k of KAYNAKLAR) {
      if (a[k].kapali === true) continue;
      const ctl = {};
      let r = await sureli(kaynakOku(k, a[k], ctl), KAYNAK_SINIR, null);
      if (!r) {
        // Takıldı: penceresini kapat, bu siteyi atla, sıradakine geç.
        ctl.iptal = true;
        if (ctl.pencereId) { try { await chrome.windows.remove(ctl.pencereId); } catch (_) {} }
        r = { durum: "hata", mesaj: "Zaman aşımı: site 4 dakikada okunamadı." };
      }
      await yaz({ calisiyor: Date.now() });
      const d = { zaman: Date.now(), durum: r.durum, ilan: r.ilanlar ? r.ilanlar.length : 0, mesaj: r.mesaj || "" };
      if (r.durum === "ok") {
        const veri = { tarih, ilanlar: r.ilanlar.slice(0, 500) };
        if (a[k].not) veri.not = a[k].not;
        const g = await gonder(s.token, k, veri);
        if (!g.ok) {
          d.durum = "gonderilemedi";
          d.mesaj = g.mesaj;
          if (g.gecersiz) {
            await chrome.storage.local.remove(["token"]);
            await yaz({ baglantiHatasi: "Bağlantı geçersiz. Mulkmatik'te İlerleme Raporu'ndan eklentiyi yeniden bağlayın." });
            kaynakDurum[k] = d;
            break;
          }
        }
      }
      kaynakDurum[k] = d;
      await yaz({ kaynakDurum });
    }
    await yaz({ sonCalisma: Date.now(), sonNeden: neden });
  } finally {
    clearInterval(canli);
    await yaz({ calisiyor: 0, kaynakDurum });
    rozet();
  }
}

// ---- Sayfada çalışan okuyucu (kendi başına çalışmalı: dışarıdaki hiçbir değişkeni kullanamaz) ----
async function okuSayfa(kaynak, a, oncekiIlk) {
  const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
  const re = (s, f) => new RegExp(s, f || "i");
  const temiz = (s) => String(s || "").replace(/\s+/g, " ").trim();
  const sayi = (s) => { const n = Number(String(s).replace(/\./g, "").replace(",", ".")); return Number.isFinite(n) ? n : null; };
  // Görünen metin düğümlerini boşlukla birleştirir: yan yana duran sayılar (<span>50</span><span>1</span>) birleşmez.
  const metin = (el) => {
    const parcalar = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const p = n.parentElement;
      if (!p || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(p.tagName)) continue;
      if (p.checkVisibility && !p.checkVisibility()) continue;
      const t = n.nodeValue.trim();
      if (t) parcalar.push(t);
    }
    return temiz(parcalar.join(" "));
  };
  const fiyatBul = (t) => { const m = t.match(/(\d{1,3}(?:\.\d{3})+|\d+)\s*(?:TL|₺)/); return m ? m[1] + " TL" : ""; };

  if (a.girisDesen && re(a.girisDesen).test(location.href)) return { durum: "giris" };
  if (a.yolDesen && !re(a.yolDesen).test(location.pathname)) return { durum: "yonlendirme", mesaj: location.pathname };

  function kartlar() {
    let els = [];
    if (a.kart) {
      els = [...document.querySelectorAll(a.kart)].map((el) => {
        if (!a.kartUst) return el;
        let c = el;
        for (let i = 0; i < 10 && c; i++) {
          if (c.querySelector(a.kartUst) && temiz(c.innerText).length > 80) return c;
          c = c.parentElement;
        }
        return null;
      }).filter(Boolean);
    } else {
      // Seçici yoksa: tek bir ilan no'su ve (varsa) gün bilgisi içeren en içteki öğe kart sayılır.
      const no = re(a.noDesen, "g");
      const adaylar = [...document.querySelectorAll("body *")].filter((el) => {
        const t = el.innerText || "";
        const m = t.match(no);
        return m && new Set(m).size === 1 && (!a.gunDesen || re(a.gunDesen).test(t)) && t.length < 3000;
      });
      els = adaylar.filter((el) => !adaylar.some((o) => o !== el && el.contains(o)));
    }
    return [...new Set(els)];
  }

  function oku(el) {
    const t = metin(el);
    const no = (t.match(re(a.noDesen)) || [])[1] || "";
    const x = { no };
    if (kaynak === "remax.com") {
      x.portfoy = no;
      x.f = null;
      const g = a.gunDesen && t.match(re(a.gunDesen));
      if (g) x.gun = sayi(g[1]);
      let v = null;
      for (const s of a.goz || []) {
        const g2 = el.querySelector(s);
        if (!g2) continue;
        const kutu = g2.parentElement || g2;
        const m = temiz(kutu.innerText).match(/\d[\d.]*/);
        if (m) { v = sayi(m[0]); break; }
      }
      if (v == null && a.gozDesen) { const m = t.match(re(a.gozDesen)); if (m) v = sayi(m[1]); }
      x.v = v;
      if (a.baslik && a.baslik.startsWith("attr:")) {
        const b = el.getAttribute(a.baslik.slice(5));
        if (b) x.baslik = temiz(b).slice(0, 200);
      }
      if (!x.baslik) {
        const h = el.querySelector("h1,h2,h3,h4,h5,.propertyTitle");
        if (h && temiz(h.innerText) && !re(a.noDesen).test(temiz(h.innerText))) x.baslik = temiz(h.innerText).slice(0, 200);
      }
      return x;
    }
    if (a.baslik === "anchor" && a.kart) {
      const an = el.querySelector(a.kart) || (el.matches && el.matches(a.kart) ? el : null);
      x.baslik = temiz(an && an.innerText).slice(0, 200);
    } else if (a.baslik === "noFiyatArasi") {
      const m = t.match(new RegExp(no.replace(/[-]/g, "\\-") + "\\s+(.*?)\\s+(\\d{1,3}(?:\\.\\d{3})+|\\d+)\\s*(?:TL|₺)"));
      x.baslik = m ? m[1].slice(0, 200) : "";
    }
    x.fiyat = fiyatBul(t);
    const sonra = a.sayiAyrac ? (t.split(re(a.sayiAyrac))[1] || "") : t;
    const n = (sonra.match(/\d[\d.]*/g) || []).map(sayi);
    (a.alanlar || []).forEach((alan, i) => { x[alan] = n[i] ?? null; });
    return x;
  }

  let liste = [];
  let bosSay = 0;
  for (let i = 0; i < 40; i++) {
    const ks = kartlar();
    liste = ks.map(oku).filter((x) => x.no);
    // 20 Ara: MyREMAX 2. sayfada (AJAX) satırlar gelince göz sayıları bir an sonra doluyordu; v=null okunuyordu.
    // Sayfa değiştiyse ve görüntülenmeler henüz boşsa en çok ~6 sn daha bekle.
    const yeni = liste.length && (!oncekiIlk || liste[0].no !== oncekiIlk);
    if (yeni && kaynak === "remax.com" && liste.some((x) => x.v == null) && i < 12) { await bekle(500); continue; }
    if (yeni) break;
    if (i > 6 && document.querySelector("input[type=password]") && !liste.length) return { durum: "giris" };
    // 1.0.6: sayaç sayfa yüklenirken bir an "(0)" gösterebiliyor; "ilan yok" ancak desen ~4 sn kesintisiz görünürse kabul edilir.
    if (!liste.length && a.bosDesen && re(a.bosDesen).test(document.body ? document.body.innerText : "")) { bosSay++; if (i > 10 && bosSay >= 8) return { durum: "bos", mesaj: "Bu sitede yayında ilan yok." }; } else bosSay = 0;
    await bekle(500);
  }
  if (!liste.length) {
    if (document.querySelector("input[type=password]")) return { durum: "giris" };
    return { durum: "bos", mesaj: "İlan kartı bulunamadı (sayfa yapısı değişmiş olabilir). [görünürlük: " + document.visibilityState + ", kart: " + (a.kart ? document.querySelectorAll(a.kart).length : "-") + ", adres: " + location.pathname + "]" };
  }
  if (oncekiIlk && liste[0].no === oncekiIlk) return { durum: "ok", ilanlar: [], sonraki: false, ilk: oncekiIlk };

  let sonraki = false;
  for (const s of a.sonraki || []) {
    const b = document.querySelector(s);
    if (!b) continue;
    const kapali = b.disabled || b.getAttribute("aria-disabled") === "true" || /disabled/i.test(b.className) || b.closest(".disabled,[disabled]");
    if (!kapali) { b.click(); sonraki = true; }
    break;
  }
  return { durum: "ok", ilanlar: liste, sonraki, ilk: liste[0].no };
}

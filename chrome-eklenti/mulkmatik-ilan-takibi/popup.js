const $ = (id) => document.getElementById(id);
const AD = { "sahibinden.com": "sahibinden", "hepsiemlak.com": "Hepsiemlak", "remax.com": "MyREMAX" };
const GIRIS = {
  "sahibinden.com": "https://ofisim.sahibinden.com/ilanlarim",
  "hepsiemlak.com": "https://hesabim.hepsiemlak.com/portfoy/hepsiemlak?pageType=ACTIVE",
  "remax.com": "https://myremax.remax.com.tr/tr-TR/Property"
};
const zaman = (t) => t ? new Date(t).toLocaleString("tr-TR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—";
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

async function ciz(ek) {
  const d = await chrome.runtime.sendMessage({ tip: "durum" });
  const b = $("baglanti");
  if (!d.bagli) {
    b.innerHTML = (d.baglantiHatasi ? '<p class="hata">' + esc(d.baglantiHatasi) + "</p>" : "") +
      "<b>Mulkmatik hesabınız bağlı değil.</b><p class='ince'>Mulkmatik'te <b>Portföy Yönetimi</b> sayfasının üstündeki <b>“Eklentiyi bağla”</b> düğmesine basın.</p>";
  } else {
    b.innerHTML = "<div class='sat'><span class='ok'><b>✓ Bağlı</b></span><span class='ince'>" + esc(d.hesap || "") + "</span></div>" +
      "<div class='sat ince'><span>Son okuma</span><span>" + zaman(d.sonCalisma) + "</span></div>" +
      "<div class='sat ince'><span>Sonraki otomatik okuma</span><span>" + zaman(d.sonraki) + "</span></div>" +
      (d.calisiyor ? "<p class='uyari'>Okuma sürüyor…</p>" : "") + (ek ? "<p class='ok'>" + esc(ek) + "</p>" : "");
  }
  const k = $("kaynaklar");
  const satirlar = Object.keys(AD).map((kay) => {
    const x = d.kaynakDurum[kay];
    if (!x) return "<div class='sat'><span>" + AD[kay] + "</span><span class='ince'>henüz okunmadı</span></div>";
    let sag;
    if (x.durum === "ok") sag = "<span class='ok'>" + x.ilan + " ilan</span>";
    else if (x.durum === "giris") sag = "<a href='" + GIRIS[kay] + "' target='_blank' class='uyari'>Giriş yapın</a>";
    else if (x.durum === "bos" && /yayında ilan yok/.test(x.mesaj || "")) sag = "<span>yayında ilan yok</span>";
    else sag = "<span class='hata' title='" + esc(x.mesaj || "") + "'>" + ({ bos: "ilan bulunamadı", gonderilemedi: "gönderilemedi" }[x.durum] || "okunamadı") + "</span>";
    return "<div class='sat'><span>" + AD[kay] + " <span class='ince'>" + zaman(x.zaman) + "</span></span>" + sag + "</div>";
  });
  k.innerHTML = satirlar.join("");
  k.hidden = !d.bagli && !Object.keys(d.kaynakDurum).length;
  $("oku").hidden = !d.bagli;
  $("oku").disabled = d.calisiyor;
  $("cikis").hidden = !d.bagli;
}

$("oku").onclick = async () => { const r = await chrome.runtime.sendMessage({ tip: "simdi-oku" }); ciz(r.mesaj); };
$("ac").onclick = () => chrome.tabs.create({ url: "https://mulkmatik.com/portfoy-rapor.html" });
$("cikis").onclick = async () => {
  if (!confirm("Bu tarayıcının Mulkmatik bağlantısı kaldırılsın mı? Önceki sayılar Mulkmatik'te kalır.")) return;
  await chrome.runtime.sendMessage({ tip: "cikis" });
  ciz();
};
ciz();
setInterval(() => ciz(), 4000);

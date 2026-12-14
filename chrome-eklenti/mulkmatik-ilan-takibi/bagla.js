// Mulkmatik sitesiyle eklenti arasındaki köprü. Site yalnız kendi sekmesinden (aynı köken) mesaj gönderebilir.
// Eklentinin kurulu olduğunu <html data-mulkmatik-ilan-takibi="1.0.0"> ile bildirir.
(() => {
  const V = chrome.runtime.getManifest().version;
  const isaretle = () => { try { document.documentElement.dataset.mulkmatikIlanTakibi = V; } catch (_) {} };
  isaretle();
  document.addEventListener("DOMContentLoaded", isaretle);

  const cevapla = (istekId, veri) =>
    window.postMessage({ type: "mulkmatik-ilan-takibi:cevap", istekId, ...veri }, location.origin);

  window.addEventListener("message", async (e) => {
    if (e.source !== window || e.origin !== location.origin) return;
    const m = e.data;
    if (!m || typeof m.type !== "string" || !m.type.startsWith("mulkmatik-ilan-takibi:") || m.type.endsWith(":cevap")) return;
    const tip = m.type.split(":")[1];
    try {
      if (tip === "durum") {
        cevapla(m.istekId, await chrome.runtime.sendMessage({ tip: "durum" }));
      } else if (tip === "bagla" && typeof m.token === "string" && /^[0-9a-f]{64}$/.test(m.token)) {
        cevapla(m.istekId, await chrome.runtime.sendMessage({ tip: "bagla", token: m.token, hesap: String(m.hesap || "").slice(0, 120) }));
      } else if (tip === "simdi-oku") {
        cevapla(m.istekId, await chrome.runtime.sendMessage({ tip: "simdi-oku" }));
      }
    } catch (err) {
      cevapla(m.istekId, { hata: String(err && err.message || err) });
    }
  });
})();

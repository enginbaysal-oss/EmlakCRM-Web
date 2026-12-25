#!/usr/bin/env python3
"""Mulkmatik veri güvenliği bekçisi.

kod  : depodaki dosyalarda ve son 3 günün gönderimlerinde kişisel veri / gizli anahtar arar.
dis  : Supabase tablo ve klasörlerini oturumsuz ziyaretçi gibi dener, siteyi kontrol eder. Yalnız okur.

Depo ve kayıtlar herkese açık olduğu için çıktı yalnız TÜR ve SAYI yazar; değer ya da yer yazmaz.
Ayrıntı yalnız kendi bilgisayarında: python3 .github/guvenlik/bekci.py kod --ayrinti
Çıkış kodu: 0 temiz, 1 bulgu var, 2 kontrol yapılamadı.
"""
import base64, json, os, re, subprocess, sys, time, urllib.error, urllib.request

SITE = "https://emlkcrm.com.tr"
# İşletmenin kendi alan adları ve örnek/teknik alanlar
IZINLI_ALAN = {"example.com", "example.org", "example.net", "example.test", "ornek.com", "mulkmatik.com",
               "emlkcrm.com.tr", "anthropic.com", "smtp-brevo.com", "users.noreply.github.com", "github.com"}
# İsteğe bağlı: yayımlanmış başka adres/numara varsa ayardan gelir, buraya yazılmaz
IZINLI = {x.strip().lower() for x in os.environ.get("BEKCI_IZINLI", "").split(",") if x.strip()}
# 25 Aralık 2026'da elle gözden geçirilen sürüm: orada bulunan (yayımlanmış işletme) bilgileri bilinen sayılır.
# Yeni bir değer çıkarsa uyarır. İlerletmeden önce --ayrinti ile bulguları tek tek gözden geçir.
BASLANGIC = "d6d1904"
IZINLI_KLASOR = {"emlakcrm-shopier-images"}  # yalnız ürün görseli
BILINEN_DOSYA = {"tek-fiyat.bundle"}  # 25 Aralık 2026'da içi incelendi, kişisel veri yok
YASAK_UZANTI = (".bundle", ".sql.gz", ".dump", ".jks", ".keystore", ".p8", ".p12", ".pem")

TEL = re.compile(r"(?<![\w.,-])(?:\+?90[ .-]?|0)?\(?(5[0-9]{2})\)?[ .-]?([0-9]{3})[ .-]?([0-9]{2})[ .-]?([0-9]{2})(?![\w-]|[.,][0-9])")
EPOSTA = re.compile(r"(?<![\w.+-])[A-Za-z0-9][A-Za-z0-9._+-]*@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}")
ON_BIR = re.compile(r"(?<![\w.,-])[1-9][0-9]{10}(?![\w-]|[.,][0-9])")
IBAN = re.compile(r"\bTR[0-9]{2}(?: ?[0-9]{4}){5} ?[0-9]{2}\b")
ANAHTAR = re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----\s*[A-Za-z0-9+/]{20}|\bgh[pousr]_[A-Za-z0-9]{30,}|\bgithub_pat_[A-Za-z0-9_]{40,}"
                     r"|\bsb_secret_[A-Za-z0-9_-]{20,}|\bsk_live_[A-Za-z0-9]{16,}|\bsk-[A-Za-z0-9_-]{32,}|\bxsmtpsib-[A-Za-z0-9-]{20,}"
                     r"|\bxkeysib-[A-Za-z0-9-]{20,}|\bAKIA[0-9A-Z]{16}\b|\bre_[A-Za-z0-9]{8,}_[A-Za-z0-9]{16,}")
JWT = re.compile(r"\beyJ[A-Za-z0-9_-]{10,}\.(eyJ[A-Za-z0-9_-]{10,})\.[A-Za-z0-9_-]{20,}")


def git(*a):
    return subprocess.run(["git", *a], capture_output=True, check=True).stdout.decode("utf-8", "replace")


def tc_mi(s):
    d = [int(c) for c in s]
    return ((sum(d[0:9:2]) * 7 - sum(d[1:8:2])) % 10 == d[9]) and sum(d[:10]) % 10 == d[10]


def satir_tara(satir):
    """(tür, değer) üretir."""
    for m in EPOSTA.finditer(satir):
        e = m.group().lower()
        alan = e.split("@")[1]
        if e in IZINLI or any(alan == a or alan.endswith("." + a) for a in IZINLI_ALAN):
            continue
        if re.search(r"\.(png|jpe?g|svg|webp|js|css)$", alan):
            continue
        yield "e-posta", e
    for m in TEL.finditer(satir):
        n = "".join(m.groups())
        # örnek numaralar: 555 000 00 00, 532 123 45 67 gibi
        if n in IZINLI or len(set(n[3:])) <= 2 or n[3:] in ("1234567", "1112233"):
            continue
        yield "telefon", n
    for m in ON_BIR.finditer(satir):
        if tc_mi(m.group()) and len(set(m.group())) > 3:
            yield "T.C. kimlik no", m.group()
    for m in IBAN.finditer(satir):
        if len(set(re.sub(r"\D", "", m.group()))) > 3:
            yield "IBAN", m.group()
    for m in ANAHTAR.finditer(satir):
        yield "gizli anahtar", m.group()
    for m in JWT.finditer(satir):
        try:
            g = m.group(1)
            if json.loads(base64.urlsafe_b64decode(g + "=" * (-len(g) % 4))).get("role") == "service_role":
                yield "gizli anahtar", m.group()
        except Exception:
            pass


def bilinenler():
    d = set()
    # -a yok: ikili dosyalar atlanır
    for s in git("grep", "-hI", "-e", "@", "-e", "5[0-9][0-9]", BASLANGIC, "--", ".", ":!*/vendor/*").split("\n"):
        d.update(deger for tur, deger in satir_tara(s) if tur in ("e-posta", "telefon"))
    return d


def kod():
    bulgu = set()
    bilinen = bilinenler()
    for ad in git("ls-files", "-z").split("\0"):
        if not ad or not os.path.isfile(ad):
            continue
        if ad.lower().endswith(YASAK_UZANTI) and ad not in BILINEN_DOSYA:
            bulgu.add(("sakıncalı dosya türü", ad, ad))
            continue
        with open(ad, "rb") as f:
            ham = f.read()
        if b"\0" in ham[:8000] or "/vendor/" in ad:
            continue
        for i, s in enumerate(ham.decode("utf-8", "replace").splitlines(), 1):
            for tur, deger in satir_tara(s):
                bulgu.add((tur, deger, f"{ad}:{i}"))
    # Bütün dallarda son 3 günün eklenen satırları ve gönderim notları (sonradan silinse de geçmişte kalır)
    son = git("log", "--all", "--since=3 days ago", "-p", "--no-color", "--no-ext-diff", "--format=%x01%h%n%B", "--", ".", ":!*/vendor/*")
    kimlik, fark = "", False
    for s in son.split("\n"):
        if s.startswith("\x01"):
            kimlik, fark = s[1:], False
            continue
        if s.startswith("diff --git"):
            fark = True
        if fark and (not s.startswith("+") or s.startswith("+++")):
            continue
        for tur, deger in satir_tara(s[1:] if fark else s):
            bulgu.add((tur, deger, f"gönderim {kimlik}"))
    return {b for b in bulgu if b[1] not in bilinen}


def istek(url, basliklar=None, veri=None):
    son = None
    for d in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=basliklar or {}, data=veri), timeout=30) as y:
                return y.status, y.read(200000).decode("utf-8", "replace")
        except urllib.error.HTTPError as e:
            if e.code < 500 and e.code != 429:
                return e.code, e.read(5000).decode("utf-8", "replace")
            son = e
        except Exception as e:
            son = e
        time.sleep(5 * (d + 1))
    raise RuntimeError(type(son).__name__)


def dis():
    bulgu, sorun = set(), set()
    metin = []
    for ad in git("ls-files", "-z", "*.html", "*.js", "*.ts", "*.sql").split("\0"):
        if ad and os.path.isfile(ad):
            with open(ad, encoding="utf-8", errors="replace") as f:
                metin.append(f.read())
    metin = "\n".join(metin)
    with open("index.html", encoding="utf-8") as f:
        ana = f.read()
    kok = re.search(r"https://[a-z]{20}\.supabase\.co", ana)
    anahtar = re.search(r"sb_publishable_[A-Za-z0-9_-]+", ana)
    if not kok or not anahtar:
        return bulgu, {"site ayarı okunamadı"}
    kok, h = kok.group(), {"apikey": anahtar.group()}

    # Tablo adları koddan çıkar; koda giren yeni tablo kendiliğinden listeye girer.
    tablolar = set(re.findall(r"rest/v1/([a-z][a-z0-9_]+)", metin)) - {"rpc"}
    tablolar |= set(re.findall(r"(?i)create table (?:if not exists )?(?:public\.)?\"?([a-z][a-z0-9_]+)", metin))
    tablolar |= {"signing_requests"}
    var = 0
    for t in sorted(tablolar):
        try:
            kod_, govde = istek(f"{kok}/rest/v1/{t}?select=*&limit=1", h)
        except RuntimeError:
            sorun.add("veritabanı yanıt vermedi")
            break  # erişim yoksa kalan adları beklemeye gerek yok
        if kod_ == 200:
            var += 1
            if govde.strip() not in ("[]", ""):
                bulgu.add(("dışarıdan okunan tablo", t, t))
        elif kod_ in (401, 403) and '"42501"' in govde:
            var += 1
        elif kod_ != 404:
            sorun.add(f"beklenmeyen veritabanı yanıtı ({kod_})")
    if var < 5:
        sorun.add("tablo denemesi çalışmadı")

    klasorler = set(re.findall(r"bucket_id\s*=\s*'([a-z0-9-]+)'", metin))
    klasorler |= {"signing-pdfs", "pdf-multi-private", "mulkmatik-pdf-arsiv", "mulkmatik-drone-paylas",
                  "mulkmatik-degerleme", "emlakcrm-office-templates"} | IZINLI_KLASOR
    acik_goruldu = False
    for k in sorted(klasorler):
        try:
            _, govde = istek(f"{kok}/storage/v1/object/public/{k}/bekci-olmayan-dosya", h)
            acik = "bucket not found" not in govde.lower()
            _, liste = istek(f"{kok}/storage/v1/object/list/{k}", {**h, "Content-Type": "application/json"},
                             b'{"prefix":"","limit":1}')
        except RuntimeError:
            sorun.add("dosya deposu yanıt vermedi")
            break
        if k in IZINLI_KLASOR:
            acik_goruldu = acik
        elif acik:
            bulgu.add(("herkese açık klasör", k, k))
        if liste.strip().startswith("[") and liste.strip() != "[]":
            bulgu.add(("dışarıdan listelenen klasör", k, k))
    if not acik_goruldu:
        sorun.add("klasör denemesi çalışmadı")

    for yol, beklenen in (("/CLAUDE.md", 404), ("/kvkk.html", 200), ("/gizlilik-politikasi.html", 200)):
        try:
            kod_, _ = istek(SITE + yol)
        except RuntimeError:
            sorun.add("site yanıt vermedi")
            continue
        if kod_ == beklenen:
            continue
        if beklenen == 404 and kod_ == 200:
            bulgu.add(("site üzerinden açılan iç dosya", yol, yol))
        else:
            sorun.add(f"site sayfası beklenmeyen yanıt verdi ({kod_})")
    if "--ayrinti" in sys.argv:
        print(f"{len(tablolar)} tablo adı ({var} var), {len(klasorler)} klasör adı denendi")
    return bulgu, sorun


def main():
    is_ = sys.argv[1] if len(sys.argv) > 1 else ""
    if is_ == "kod":
        bulgu, sorun = kod(), set()
    elif is_ == "dis":
        bulgu, sorun = dis()
    else:
        sys.exit("kullanım: bekci.py kod|dis [--ayrinti]")
    if "--ayrinti" in sys.argv and not os.environ.get("GITHUB_ACTIONS"):
        for t, d, y in sorted(bulgu):
            print(f"  {t}: {d[:3]}***{d[-2:]}  {y}")
    sayim = {}
    for t, d, _ in bulgu:
        sayim.setdefault(t, set()).add(d)
    satir = [f"- {t}: {len(d)}" for t, d in sorted(sayim.items())] + [f"- yapılamadı: {s}" for s in sorted(sorun)]
    print("\n".join(satir) or "Temiz.")
    if os.environ.get("BEKCI_OZET"):
        with open(os.environ["BEKCI_OZET"], "a", encoding="utf-8") as f:
            f.write("".join(s + "\n" for s in satir))
    sys.exit(1 if bulgu else 2 if sorun else 0)


if __name__ == "__main__":
    main()

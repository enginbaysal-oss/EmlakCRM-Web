import SwiftUI
import UIKit
import WebKit

// Mulkmatik iPhone uygulaması: tam Mulkmatik panelini kendi penceresinde açar (Android uygulamasıyla aynı yapı).
// App Store kuralı (3.1.1): uygulama içinde abonelik satışı ve ödeme sayfasına yönlendirme yapılmaz;
// abonelik yalnızca web sitesinden alınır, uygulama mevcut hesapla kullanım içindir.

@main
struct Mulkmatik: App {
    var body: some Scene {
        WindowGroup {
            PanelView()
                .background(Color(red: 16/255, green: 46/255, blue: 80/255).ignoresSafeArea())
                .preferredColorScheme(.dark)
        }
    }
}

struct PanelView: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> PanelController { PanelController() }
    func updateUIViewController(_ controller: PanelController, context: Context) {}
}

enum Site {
    static let home = URL(string: "https://emlkcrm.com.tr/index.html?apk=ios-app-v1")!
    static let ownHosts: Set<String> = ["emlkcrm.com.tr", "www.emlkcrm.com.tr", "mulkmatik.com", "www.mulkmatik.com"]

    static func isOwn(_ url: URL) -> Bool {
        guard url.scheme?.lowercased() == "https", let host = url.host?.lowercased() else { return false }
        return ownHosts.contains(host)
    }

    static func isPurchase(_ url: URL) -> Bool {
        let host = url.host?.lowercased() ?? ""
        if host.hasSuffix("shopier.com") || host.hasSuffix("iyzipay.com") || host.hasSuffix("iyzico.com") { return true }
        guard ownHosts.contains(host) else { return false }
        let path = url.path.lowercased()
        return path.contains("abonelik-satin-al") || path.contains("odeme-sonucu") || path.contains("admin-abonelik-test")
    }

    // Belge başında: uygulama "ana ekrana eklenmiş" sayılır (tanıtım sayfası ve "Ana Ekrana Ekle" kutusu çıkmaz),
    // window.print ve Android köprüsü (PDF kaydet/paylaş) iPhone'un kendi menülerine bağlanır.
    static let startScript = """
    (function(){try{
      try{Object.defineProperty(Navigator.prototype,'standalone',{get:function(){return true},configurable:true});}catch(e){}
      document.documentElement.classList.add('play-app','ios-app');
      var post=function(o){try{window.webkit.messageHandlers.mulkmatik.postMessage(o)}catch(e){}};
      var snap=function(d){try{d.querySelectorAll('input').forEach(function(i){if(i.type==='checkbox'||i.type==='radio'){if(i.checked)i.setAttribute('checked','');else i.removeAttribute('checked')}else i.setAttribute('value',i.value)});d.querySelectorAll('select option').forEach(function(o){if(o.selected)o.setAttribute('selected','');else o.removeAttribute('selected')});d.querySelectorAll('textarea').forEach(function(t){t.textContent=t.value});return '<!doctype html>'+d.documentElement.outerHTML}catch(e){return ''}};
      var isTop=(window.top===window);
      var after=function(){setTimeout(function(){try{window.dispatchEvent(new Event('afterprint'))}catch(e){}},300)};
      window.print=function(){ if(isTop){post({kind:'printPage',name:document.title||'Mulkmatik Belge'})} else {post({kind:'printHtml',html:snap(document),name:document.title||'Mulkmatik Belge',base:location.href})} after(); };
      if(isTop){window.EmlakCRMAndroid={
        store:function(){return 'appstore'},
        savePdf:function(b64,name){post({kind:'pdf',data:b64,name:name||'Belge.pdf'})},
        sharePdf:function(b64,name){post({kind:'pdf',data:b64,name:name||'Belge.pdf'})},
        printDocument:function(name){post({kind:'printPage',name:name||document.title||'Mulkmatik Belge'})},
        printHtml:function(html,name){post({kind:'printHtml',html:html,name:name||'Mulkmatik Belge',base:location.href})}
      };}
    }catch(e){}})();
    """

    // Sayfa yüklenince: satış öğelerini gizler (Android PLAY_JS ile aynı kurallar).
    static let endScript = """
    (function(){try{if(window.__mulkmatikIos)return;window.__mulkmatikIos=1;
      var st=document.createElement('style');st.textContent='a[href*="abonelik-satin-al"],a[href*="shopier"],[data-satis],#iosHomeHint,#widgetSettings{display:none!important}';(document.head||document.documentElement).appendChild(st);
      var fix=function(t){return String(t).replace(/\\s*(;\\s*)?(abonelik satın alarak devam (edin|edebilirsiniz)|devam etmek için abonelik satın alın)\\./gi,function(m,semi){return semi?'.':''})};
      var a=window.alert;window.alert=function(m){return a.call(window,fix(m))};
      var walk=function(n){if(!n)return;if(n.nodeType===3){var v=fix(n.nodeValue);if(v!==n.nodeValue)n.nodeValue=v;return}if(n.childNodes)for(var i=0;i<n.childNodes.length;i++)walk(n.childNodes[i])};
      // Uygulamada "Oturumumu açık tut" varsayılan işaretli: uygulama kapanıp açılınca giriş hatırlanır.
      var keep=function(){var r=document.getElementById('crmRememberMe');if(r&&!r.dataset.iosKeep){r.checked=true;r.dataset.iosKeep='1'}};
      var hide=function(){keep();document.querySelectorAll('p,li').forEach(function(e){var t=e.textContent||'';if(e.children.length<6&&/\\b(750|500|1\\.?000) TL\\b/.test(t)&&/(12 ay|Yıllık|yıllık)/.test(t))e.style.display='none'})};
      if(document.body){walk(document.body);hide();new MutationObserver(function(ms){ms.forEach(function(m){m.addedNodes.forEach(walk);if(m.type==='characterData')walk(m.target)});hide()}).observe(document.body,{childList:true,subtree:true,characterData:true});}
    }catch(e){}})();
    """
}

final class PanelController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, WKDownloadDelegate {
    private var web: WKWebView!
    private var printer: WKWebView?
    private var downloads: [ObjectIdentifier: URL] = [:]
    private let navy = UIColor(red: 16/255, green: 46/255, blue: 80/255, alpha: 1)

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = navy

        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.allowsInlineMediaPlayback = true
        config.applicationNameForUserAgent = "Mulkmatik-iOS/1.1"
        let content = WKUserContentController()
        content.addUserScript(WKUserScript(source: Site.startScript, injectionTime: .atDocumentStart, forMainFrameOnly: false))
        content.addUserScript(WKUserScript(source: Site.endScript, injectionTime: .atDocumentEnd, forMainFrameOnly: false))
        content.add(WeakHandler(self), name: "mulkmatik")
        config.userContentController = content

        web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsBackForwardNavigationGestures = true
        web.isOpaque = false
        web.backgroundColor = navy
        web.scrollView.backgroundColor = navy
        web.accessibilityIdentifier = "mulkmatikPanel"
        // Sayfa ekranın altına kadar uzanır; içerik ev çubuğunun üstünde kalacak kadar boşluk alır.
        web.scrollView.contentInsetAdjustmentBehavior = .automatic
        web.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(web)
        NSLayoutConstraint.activate([
            web.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            web.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            web.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            web.trailingAnchor.constraint(equalTo: view.trailingAnchor),
        ])

        let refresh = UIRefreshControl()
        refresh.tintColor = .white
        refresh.addTarget(self, action: #selector(pullToRefresh(_:)), for: .valueChanged)
        web.scrollView.refreshControl = refresh

        web.load(URLRequest(url: Site.home))
    }

    @objc private func pullToRefresh(_ sender: UIRefreshControl) {
        if let url = web.url, Site.isOwn(url) { web.reload() } else { web.load(URLRequest(url: Site.home)) }
        DispatchQueue.main.asyncAfter(deadline: .now() + 1) { sender.endRefreshing() }
    }

    // MARK: Gezinme

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url else { decisionHandler(.cancel); return }
        let scheme = url.scheme?.lowercased() ?? ""

        if Site.isPurchase(url) {
            decisionHandler(.cancel)
            say("Abonelik işlemleri bu uygulamada yapılmaz.")
            return
        }
        if navigationAction.shouldPerformDownload { decisionHandler(.download); return }
        if ["about", "blob", "data", "javascript"].contains(scheme) { decisionHandler(.allow); return }

        let mainFrame = navigationAction.targetFrame?.isMainFrame ?? true
        if scheme == "https" || scheme == "http" {
            // Çerçeve içi içerik (harita, PDF önizleme vb.) olduğu gibi yüklenir; ana pencerede yalnız Mulkmatik açılır.
            if !mainFrame || Site.isOwn(url) { decisionHandler(.allow); return }
            decisionHandler(.cancel)
            UIApplication.shared.open(url)
            return
        }
        // tel:, mailto:, sms:, whatsapp: ve diğer uygulama bağlantıları
        decisionHandler(.cancel)
        UIApplication.shared.open(url)
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationResponse: WKNavigationResponse, decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        if !navigationResponse.canShowMIMEType { decisionHandler(.download); return }
        if let http = navigationResponse.response as? HTTPURLResponse,
           let disposition = http.value(forHTTPHeaderField: "Content-Disposition"),
           disposition.lowercased().hasPrefix("attachment") {
            decisionHandler(.download); return
        }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { download.delegate = self }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { offline(error) }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }

    private func offline(_ error: Error) {
        let ns = error as NSError
        // İptal edilen ya da indirmeye dönüşen gezinmeler hata sayılmaz.
        if ns.code == NSURLErrorCancelled || ns.domain == "WebKitErrorDomain" { return }
        let html = """
        <!doctype html><html lang="tr"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>
        body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#102e50;color:#fff;font:17px -apple-system,system-ui,sans-serif;text-align:center;padding:24px;box-sizing:border-box}
        a{display:inline-block;margin-top:18px;padding:12px 22px;border-radius:12px;background:#f0a23a;color:#102e50;font-weight:700;text-decoration:none}
        </style></head><body><div><div style="font-size:44px">📡</div><h2>Bağlantı kurulamadı</h2><p>İnternet bağlantınızı kontrol edip yeniden deneyin.</p>
        <a href="\(Site.home.absoluteString)">Yeniden dene</a></div></body></html>
        """
        web.loadHTMLString(html, baseURL: nil)
    }

    // target=_blank ve window.open
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = navigationAction.request.url {
            if Site.isPurchase(url) { say("Abonelik işlemleri bu uygulamada yapılmaz.") }
            else if Site.isOwn(url) { webView.load(navigationAction.request) }
            else if let scheme = url.scheme, scheme != "about" { UIApplication.shared.open(url) }
        }
        return nil
    }

    // MARK: alert / confirm / prompt (WKWebView bunları kendisi göstermez)

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Tamam", style: .default) { _ in completionHandler() })
        show(alert, otherwise: completionHandler)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Vazgeç", style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "Tamam", style: .default) { _ in completionHandler(true) })
        show(alert, otherwise: { completionHandler(false) })
    }

    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let alert = UIAlertController(title: nil, message: prompt, preferredStyle: .alert)
        alert.addTextField { field in field.text = defaultText }
        alert.addAction(UIAlertAction(title: "Vazgeç", style: .cancel) { _ in completionHandler(nil) })
        alert.addAction(UIAlertAction(title: "Tamam", style: .default) { [weak alert] _ in completionHandler(alert?.textFields?.first?.text) })
        show(alert, otherwise: { completionHandler(nil) })
    }

    private func show(_ alert: UIAlertController, otherwise: @escaping () -> Void) {
        guard viewIfLoaded?.window != nil, presentedViewController == nil else { otherwise(); return }
        present(alert, animated: true)
    }

    private func say(_ text: String) {
        let alert = UIAlertController(title: nil, message: text, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Tamam", style: .default))
        if presentedViewController == nil { present(alert, animated: true) }
    }

    // Kamera / mikrofon: yalnız Mulkmatik sayfaları isteyebilir, iOS kendi izin sorusunu sorar.
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType, decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        decisionHandler(Site.ownHosts.contains(origin.host.lowercased()) ? .prompt : .deny)
    }

    // MARK: Sayfadan gelen istekler (yazdır / PDF kaydet-paylaş)

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], let kind = body["kind"] as? String else { return }
        let name = (body["name"] as? String) ?? "Mulkmatik Belge"
        switch kind {
        case "printPage":
            printWith(web.viewPrintFormatter(), name: name)
        case "printHtml":
            guard let html = body["html"] as? String, !html.isEmpty else { return }
            var base = Site.home
            if let text = body["base"] as? String, let url = URL(string: text), url.scheme == "https" { base = url }
            // Tek sayfalık belgeler (TapuMatik vb.): tek A4 sayfalık PDF yapılıp paylaşım menüsü açılır.
            let sheet = WKWebView(frame: CGRect(x: -2000, y: 0, width: Self.sheetWidth, height: 1100))
            sheet.alpha = 0.01
            view.addSubview(sheet)
            let loader = PrintLoader { [weak self] loaded in
                self?.onePagePdf(from: loaded, name: name)
            }
            sheet.navigationDelegate = loader
            printLoader = loader
            printer = sheet
            sheet.loadHTMLString(html, baseURL: base)
        case "pdf":
            guard let encoded = body["data"] as? String,
                  let data = Data(base64Encoded: encoded, options: .ignoreUnknownCharacters) else { return }
            share(data: data, name: name)
        default:
            break
        }
    }

    private var printLoader: PrintLoader?
    static let sheetWidth: CGFloat = 760

    private func finishSheet() {
        printer?.removeFromSuperview()
        printer = nil
        printLoader = nil
    }

    private func onePagePdf(from sheet: WKWebView, name: String) {
        // Ekrandaki küçültme kaldırılır, baskı düzeni (tmPrint) kalır; tam içerik yüksekliği ölçülür.
        let js = "(function(){var m=document.querySelector('main');if(m)m.style.zoom='';document.documentElement.classList.add('tmPrint');return Math.max(document.documentElement.scrollHeight,document.body?document.body.scrollHeight:0)})()"
        sheet.evaluateJavaScript(js) { [weak self] result, _ in
            guard let self else { return }
            let height = max(200, CGFloat((result as? NSNumber)?.doubleValue ?? 1100))
            sheet.frame.size.height = height
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) {
                let config = WKPDFConfiguration()
                config.rect = CGRect(x: 0, y: 0, width: Self.sheetWidth, height: height)
                sheet.createPDF(configuration: config) { result in
                    DispatchQueue.main.async {
                        guard case .success(let data) = result, let a4 = Self.fitOnA4(data) else {
                            // Çok uzun belge ya da hata: iPhone'un normal yazdırma menüsü (çok sayfa).
                            self.printWith(sheet.viewPrintFormatter(), name: name)
                            return
                        }
                        self.finishSheet()
                        self.share(data: a4, name: name)
                    }
                }
            }
        }
    }

    // Tek uzun PDF sayfasını 10 mm kenarlı tek A4 sayfaya oranını bozmadan sığdırır (en az %50 ölçek).
    static func fitOnA4(_ data: Data) -> Data? {
        guard let provider = CGDataProvider(data: data as CFData),
              let doc = CGPDFDocument(provider), let page = doc.page(at: 1) else { return nil }
        let box = page.getBoxRect(.mediaBox)
        let a4 = CGRect(x: 0, y: 0, width: 595.28, height: 841.89)
        let margin: CGFloat = 28.35
        let scale = min((a4.width - 2 * margin) / box.width, (a4.height - 2 * margin) / box.height)
        guard scale >= 0.5 else { return nil }
        let w = box.width * scale, h = box.height * scale
        let x = (a4.width - w) / 2, y = margin
        let renderer = UIGraphicsPDFRenderer(bounds: a4)
        return renderer.pdfData { ctx in
            ctx.beginPage()
            let cg = ctx.cgContext
            cg.saveGState()
            cg.translateBy(x: x, y: y + h)
            cg.scaleBy(x: scale, y: -scale)
            cg.translateBy(x: -box.minX, y: -box.minY)
            cg.drawPDFPage(page)
            cg.restoreGState()
        }
    }

    private func printWith(_ formatter: UIPrintFormatter, name: String) {
        let info = UIPrintInfo(dictionary: nil)
        info.outputType = .general
        info.jobName = name
        let controller = UIPrintInteractionController.shared
        controller.printInfo = info
        controller.printFormatter = formatter
        controller.present(animated: true) { [weak self] _, _, _ in
            self?.finishSheet()
        }
    }

    private func safeName(_ name: String) -> String {
        var cleaned = name.replacingOccurrences(of: "[/\\\\:*?\"<>|]", with: "_", options: .regularExpression)
            .trimmingCharacters(in: .whitespacesAndNewlines)
        if cleaned.isEmpty { cleaned = "Belge" }
        if !cleaned.lowercased().hasSuffix(".pdf") { cleaned += ".pdf" }
        return cleaned
    }

    private func share(data: Data, name: String) {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
        do {
            try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
            let file = dir.appendingPathComponent(safeName(name))
            try data.write(to: file)
            share(file: file)
        } catch {
            say("Dosya hazırlanamadı.")
        }
    }

    private func share(file: URL) {
        let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
        sheet.popoverPresentationController?.sourceView = view
        sheet.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.maxY - 40, width: 1, height: 1)
        if presentedViewController == nil { present(sheet, animated: true) }
    }

    // MARK: İndirmeler (blob / dosya bağlantıları) → paylaşım menüsü (Dosyalar'a kaydet, WhatsApp vb.)

    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        let file = dir.appendingPathComponent(suggestedFilename.isEmpty ? "Belge" : suggestedFilename)
        downloads[ObjectIdentifier(download)] = file
        completionHandler(file)
    }

    func downloadDidFinish(_ download: WKDownload) {
        guard let file = downloads.removeValue(forKey: ObjectIdentifier(download)) else { return }
        DispatchQueue.main.async { self.share(file: file) }
    }

    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        downloads.removeValue(forKey: ObjectIdentifier(download))
        DispatchQueue.main.async { self.say("Dosya indirilemedi.") }
    }
}

// Yazdırılacak HTML'in yüklenmesini bekler.
final class PrintLoader: NSObject, WKNavigationDelegate {
    private let done: (WKWebView) -> Void
    init(done: @escaping (WKWebView) -> Void) { self.done = done }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        let callback = done
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) { callback(webView) }
    }
}

// WKUserContentController betik işleyicisini güçlü tutar; döngü olmasın diye zayıf aracı.
final class WeakHandler: NSObject, WKScriptMessageHandler {
    weak var target: WKScriptMessageHandler?
    init(_ target: WKScriptMessageHandler) { self.target = target }
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        target?.userContentController(userContentController, didReceive: message)
    }
}

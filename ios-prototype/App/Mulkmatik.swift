import SwiftUI
import PDFKit
import UniformTypeIdentifiers

@main
struct Mulkmatik: App {
    var body: some Scene {
        WindowGroup {
            TabView {
                Workspace().tabItem { Label("Mulkmatik", systemImage: "house") }
                Home().tabItem { Label("PDF", systemImage: "doc") }
                YieldView().tabItem { Label("Yatırım", systemImage: "chart.bar") }
            }
        }
    }
}

struct Home: View {
    @State private var picking = false
    @State private var document: PDFDocument?
    @State private var file: URL?
    @State private var failure = false
    @Environment(\.scenePhase) private var phase

    var body: some View {
        NavigationStack {
            VStack(spacing: 18) {
                Link(destination: URL(string: "https://mulkmatik.com/")!) {
                    Label("Mulkmatik’i tarayıcıda aç", systemImage: "safari")
                }
                Divider()
                Text("İmzalı PDF paylaşımı").font(.title2.bold())
                if let document, let file {
                    DocumentPreview(document: document)
                    Text(file.lastPathComponent).lineLimit(1)
                    ShareLink(item: file) {
                        Label("PDF’yi paylaş", systemImage: "square.and.arrow.up")
                    }.buttonStyle(.borderedProminent)
                    Button("Belgeyi kapat") { clear() }
                } else {
                    Spacer()
                    Image(systemName: "doc.richtext").font(.system(size: 60))
                    Text("Dosyalar’dan önceden imzalanmış bir PDF seçin. Paylaşmadan önce son sayfayı kontrol edin.")
                        .multilineTextAlignment(.center)
                    Button("PDF seç") { picking = true }.buttonStyle(.borderedProminent)
                    Spacer()
                }
            }
            .padding()
            .navigationTitle("Mulkmatik")
            .privacySensitive()
            .blur(radius: phase == .active ? 0 : 25)
            .fileImporter(isPresented: $picking, allowedContentTypes: [.pdf]) { result in
                do {
                    let source = try result.get()
                    let scoped = source.startAccessingSecurityScopedResource()
                    defer { if scoped { source.stopAccessingSecurityScopedResource() } }
                    guard let pdf = PDFDocument(url: source), !pdf.isLocked, pdf.pageCount > 0
                    else { failure = true; return }
                    let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
                    try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
                    let copy = folder.appendingPathComponent(source.lastPathComponent)
                    try FileManager.default.copyItem(at: source, to: copy)
                    guard let local = PDFDocument(url: copy) else {
                        try? FileManager.default.removeItem(at: folder)
                        failure = true
                        return
                    }
                    file = copy
                    document = local
                } catch { failure = true }
            }
            .alert("PDF açılamadı", isPresented: $failure) {
                Button("Tamam") {}
            } message: { Text("Cihaza indirilmiş, şifresiz bir PDF seçin.") }
        }
    }

    private func clear() {
        document = nil
        if let file { try? FileManager.default.removeItem(at: file.deletingLastPathComponent()) }
        file = nil
    }
}

struct DocumentPreview: UIViewRepresentable {
    let document: PDFDocument
    func makeUIView(context: Context) -> PDFView {
        let view = PDFView()
        view.autoScales = true
        view.document = document
        return view
    }
    func updateUIView(_ view: PDFView, context: Context) {}
}

import SafariServices

struct Workspace: View {
    @State private var open = false
    var body: some View {
        NavigationStack {
            VStack(spacing: 24) {
                Image(systemName: "building.2.fill").font(.system(size: 64)).foregroundStyle(.blue)
                Text("Müşteriler, portföyler ve ajanda").font(.headline)
                Button("Çalışma alanını aç") { open = true }.buttonStyle(.borderedProminent)
                Text("Web hesabınızla giriş yapın. PDF ve yatırım araçları çevrimdışı da çalışır.")
                    .foregroundStyle(.secondary).multilineTextAlignment(.center)
            }.padding().navigationTitle("Mulkmatik")
        }.sheet(isPresented: $open) { CRMPage().ignoresSafeArea() }
    }
}

struct CRMPage: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> SFSafariViewController {
        SFSafariViewController(url: URL(string: "https://mulkmatik.com/")!)
    }
    func updateUIViewController(_ controller: SFSafariViewController, context: Context) {}
}

struct YieldView: View {
    @State private var price = ""
    @State private var rent = ""
    @FocusState private var typing: Bool
    var body: some View {
        NavigationStack {
            Form {
                Section("Tutarlar • tam TL") {
                    TextField("Satış fiyatı", text: $price)
                    TextField("Aylık kira", text: $rent)
                }.keyboardType(.numberPad).focused($typing)
                if let p = Int(price), let r = Int(rent), p > 0, r > 0 {
                    let months = Double(p) / Double(r)
                    Section("Brüt sonuç") {
                        LabeledContent("Geri dönüş", value: months.formatted(.number.precision(.fractionLength(1))) + " ay")
                        LabeledContent("Yıllık kira getirisi", value: (12 / months).formatted(.percent.precision(.fractionLength(2))))
                    }
                } else {
                    Text("Her iki alanı da sıfırdan büyük, noktasız tam sayı olarak girin.")
                }
                Text("Kiranın sabit kaldığı varsayılır. Vergi, masraf ve boş kalma süreleri hariçtir.").font(.footnote)
            }.navigationTitle("Yatırım hesabı")
            .toolbar {
                ToolbarItemGroup(placement: .keyboard) {
                    Spacer()
                    Button("Bitti") { typing = false }
                }
            }
        }
    }
}

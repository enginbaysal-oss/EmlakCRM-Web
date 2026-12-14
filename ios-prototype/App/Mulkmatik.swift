import SwiftUI
import PDFKit
import UniformTypeIdentifiers

@main
struct Mulkmatik: App {
    var body: some Scene {
        WindowGroup { Home() }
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
                    Preview(document: document)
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

struct Preview: UIViewRepresentable {
    let document: PDFDocument
    func makeUIView(context: Context) -> PDFView {
        let view = PDFView()
        view.autoScales = true
        view.document = document
        return view
    }
    func updateUIView(_ view: PDFView, context: Context) {}
}

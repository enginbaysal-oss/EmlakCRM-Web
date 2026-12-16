import AppKit
let root = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
let catalog = root.appendingPathComponent("App/Assets.xcassets")
let icons = catalog.appendingPathComponent("AppIcon.appiconset")
try FileManager.default.createDirectory(at: icons, withIntermediateDirectories: true)
let source = try Data(contentsOf: root.appendingPathComponent("../assets/emlakcrm-512.png"))
guard let logo = NSImage(data: source) else { fatalError("Missing logo") }
let bitmap = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: 1024, pixelsHigh: 1024, bitsPerSample: 8, samplesPerPixel: 3, hasAlpha: false, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
NSGraphicsContext.saveGraphicsState()
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: bitmap)!
NSGraphicsContext.current?.imageInterpolation = .high
let bounds = NSRect(x: 0, y: 0, width: 1024, height: 1024)
NSColor.white.setFill()
NSBezierPath(rect: bounds).fill()
logo.draw(in: bounds)
NSGraphicsContext.restoreGraphicsState()
try bitmap.representation(using: .png, properties: [:])!.write(to: icons.appendingPathComponent("Icon.png"))
try #"{"info":{"version":1,"author":"xcode"}}"#.write(to: catalog.appendingPathComponent("Contents.json"), atomically: true, encoding: .utf8)
try #"{"images":[{"filename":"Icon.png","idiom":"universal","platform":"ios","size":"1024x1024"}],"info":{"version":1,"author":"xcode"}}"#.write(to: icons.appendingPathComponent("Contents.json"), atomically: true, encoding: .utf8)

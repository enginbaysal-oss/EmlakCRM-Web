import Foundation
import CoreGraphics
import ImageIO
let root = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
let catalog = root.appendingPathComponent("App/Assets.xcassets")
let icons = catalog.appendingPathComponent("AppIcon.appiconset")
try FileManager.default.createDirectory(at: icons, withIntermediateDirectories: true)
let source = try Data(contentsOf: root.appendingPathComponent("../assets/emlakcrm-512.png"))
guard let input = CGImageSourceCreateWithData(source as CFData, nil),
      let logo = CGImageSourceCreateImageAtIndex(input, 0, nil),
      let space = CGColorSpace(name: CGColorSpace.sRGB),
      let context = CGContext(data: nil, width: 1024, height: 1024, bitsPerComponent: 8,
                              bytesPerRow: 4096, space: space,
                              bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)
else { fatalError("Cannot decode logo or allocate RGB context") }
let bounds = CGRect(x: 0, y: 0, width: 1024, height: 1024)
context.setFillColor(red: 1, green: 1, blue: 1, alpha: 1)
context.fill(bounds)
context.interpolationQuality = .high
context.draw(logo, in: bounds)
let url = icons.appendingPathComponent("Icon.png") as CFURL
guard let image = context.makeImage(),
      let output = CGImageDestinationCreateWithURL(url, "public.png" as CFString, 1, nil)
else { fatalError("Cannot create icon output") }
CGImageDestinationAddImage(output, image, nil)
guard CGImageDestinationFinalize(output),
      let check = CGImageSourceCreateWithURL(url, nil),
      let result = CGImageSourceCreateImageAtIndex(check, 0, nil),
      result.width == 1024, result.height == 1024, [CGImageAlphaInfo.none, .noneSkipFirst, .noneSkipLast].contains(result.alphaInfo)
else { fatalError("Expected opaque 1024x1024 PNG") }
try #"{"info":{"version":1,"author":"xcode"}}"#.write(to: catalog.appendingPathComponent("Contents.json"), atomically: true, encoding: .utf8)
try #"{"images":[{"filename":"Icon.png","idiom":"universal","platform":"ios","size":"1024x1024"}],"info":{"version":1,"author":"xcode"}}"#.write(to: icons.appendingPathComponent("Contents.json"), atomically: true, encoding: .utf8)

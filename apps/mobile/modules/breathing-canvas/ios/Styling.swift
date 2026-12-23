import UIKit

struct Rgb: Equatable {
  var r: Double
  var g: Double
  var b: Double

  init(_ r: Double, _ g: Double, _ b: Double) { (self.r, self.g, self.b) = (r, g, b) }

  init(_ color: UIColor) {
    var r: CGFloat = 0, g: CGFloat = 0, b: CGFloat = 0, a: CGFloat = 0
    color.getRed(&r, green: &g, blue: &b, alpha: &a)
    self.init(Double(r), Double(g), Double(b))
  }

  func mixed(with other: Rgb, _ amount: Double) -> Rgb {
    Rgb(r + (other.r - r) * amount, g + (other.g - g) * amount, b + (other.b - b) * amount)
  }

  /// CSS `hue-rotate()`.
  func hueRotated(degrees: Double) -> Rgb {
    let c = cos(degrees * .pi / 180), s = sin(degrees * .pi / 180)
    return Rgb(
      clamp((0.213 + c * 0.787 - s * 0.213) * r + (0.715 - c * 0.715 - s * 0.715) * g + (0.072 - c * 0.072 + s * 0.928) * b, 0, 1),
      clamp((0.213 - c * 0.213 + s * 0.143) * r + (0.715 + c * 0.285 + s * 0.140) * g + (0.072 - c * 0.072 - s * 0.283) * b, 0, 1),
      clamp((0.213 - c * 0.213 - s * 0.787) * r + (0.715 - c * 0.715 + s * 0.715) * g + (0.072 + c * 0.928 + s * 0.072) * b, 0, 1))
  }

  func cgColor(alpha: Double = 1) -> CGColor {
    CGColor(srgbRed: CGFloat(r), green: CGFloat(g), blue: CGFloat(b), alpha: CGFloat(alpha))
  }

  var simd: SIMD4<Float> { SIMD4(Float(r), Float(g), Float(b), 1) }
}

/// CSS `cubic-bezier()`.
struct TimingCurve {
  static let standard = TimingCurve(0.4, 0, 0.2, 1)
  static let easeInOut = TimingCurve(0.42, 0, 0.58, 1)
  static let easeOut = TimingCurve(0, 0, 0.58, 1)

  private let x1, y1, x2, y2: Double

  init(_ x1: Double, _ y1: Double, _ x2: Double, _ y2: Double) {
    (self.x1, self.y1, self.x2, self.y2) = (x1, y1, x2, y2)
  }

  init(_ points: [Double]) {
    if points.count == 4 { self.init(points[0], points[1], points[2], points[3]) } else { self.init(0, 0, 1, 1) }
  }

  func value(at progress: Double) -> Double {
    if progress <= 0 { return 0 }
    if progress >= 1 { return 1 }
    func sample(_ a: Double, _ b: Double, _ t: Double) -> Double {
      3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t
    }
    var lo = 0.0, hi = 1.0, t = progress
    for _ in 0..<20 {
      if sample(x1, x2, t) < progress { lo = t } else { hi = t }
      t = (lo + hi) / 2
    }
    return sample(y1, y2, t)
  }
}

/// The orb outline: CSS `border-radius` percentages morphing through four keyframes in 16 s.
enum OrbShape {
  // Horizontal then vertical radii, each top-left, top-right, bottom-right, bottom-left.
  private static let keyframes: [[Double]] = [
    [0.60, 0.40, 0.30, 0.70, 0.60, 0.30, 0.70, 0.40],
    [0.45, 0.55, 0.50, 0.50, 0.55, 0.45, 0.55, 0.45],
    [0.30, 0.60, 0.70, 0.40, 0.50, 0.60, 0.30, 0.60],
    [0.45, 0.55, 0.40, 0.60, 0.40, 0.60, 0.40, 0.60],
  ]
  private static let morphSeconds = 16.0
  private static let hueSeconds = 20.0

  static func path(size: Double, at seconds: Double?) -> CGPath {
    guard let seconds else {
      return CGPath(ellipseIn: CGRect(x: 0, y: 0, width: size, height: size), transform: nil)
    }
    let position = (seconds / morphSeconds).truncatingRemainder(dividingBy: 1) * 4
    let from = Int(position) % 4
    let blend = TimingCurve.easeInOut.value(at: position - position.rounded(.down))
    var r = zip(keyframes[from], keyframes[(from + 1) % 4]).map { ($0 + ($1 - $0) * blend) * size }
    // CSS shrinks every radius together when any side would overflow.
    let widest = max(r[0] + r[1], r[3] + r[2], r[4] + r[7], r[5] + r[6])
    if widest > size { r = r.map { $0 * size / widest } }

    let k = 0.5522847498
    let path = CGMutablePath()
    path.move(to: CGPoint(x: r[0], y: 0))
    path.addLine(to: CGPoint(x: size - r[1], y: 0))
    path.addCurve(
      to: CGPoint(x: size, y: r[5]),
      control1: CGPoint(x: size - r[1] * (1 - k), y: 0), control2: CGPoint(x: size, y: r[5] * (1 - k)))
    path.addLine(to: CGPoint(x: size, y: size - r[6]))
    path.addCurve(
      to: CGPoint(x: size - r[2], y: size),
      control1: CGPoint(x: size, y: size - r[6] * (1 - k)), control2: CGPoint(x: size - r[2] * (1 - k), y: size))
    path.addLine(to: CGPoint(x: r[3], y: size))
    path.addCurve(
      to: CGPoint(x: 0, y: size - r[7]),
      control1: CGPoint(x: r[3] * (1 - k), y: size), control2: CGPoint(x: 0, y: size - r[7] * (1 - k)))
    path.addLine(to: CGPoint(x: 0, y: r[4]))
    path.addCurve(
      to: CGPoint(x: r[0], y: 0),
      control1: CGPoint(x: 0, y: r[4] * (1 - k)), control2: CGPoint(x: r[0] * (1 - k), y: 0))
    path.closeSubpath()
    return path
  }

  static func hueDegrees(at seconds: Double) -> Double {
    let position = (seconds / hueSeconds).truncatingRemainder(dividingBy: 1) * 2
    return 30 * (position < 1 ? position : 2 - position)
  }
}

/// The soft halo: an ellipse as wide as the orb and 1.8 times as tall, blurred by 50 pt.
/// It is baked once at quarter resolution, so a frame only moves and scales a texture.
struct HaloImage {
  private static let sigma = 50.0
  private static let resolution = 0.25
  let size: CGSize
  private let columns: Int
  private let rows: Int
  private let coverage: [Float]

  init(orbSize: Double) {
    let spread = Self.sigma * 3
    let halfWidth = orbSize / 2, halfHeight = orbSize * 0.9
    columns = Int(((halfWidth + spread) * 2 * Self.resolution).rounded(.up))
    rows = Int(((halfHeight + spread) * 2 * Self.resolution).rounded(.up))
    size = CGSize(width: Double(columns) / Self.resolution, height: Double(rows) / Self.resolution)
    var mask = [Float](repeating: 0, count: columns * rows)
    for row in 0..<rows {
      for column in 0..<columns {
        let dx = ((Double(column) + 0.5) / Self.resolution - Double(size.width) / 2) / halfWidth
        let dy = ((Double(row) + 0.5) / Self.resolution - Double(size.height) / 2) / halfHeight
        if dx * dx + dy * dy <= 1 { mask[row * columns + column] = 1 }
      }
    }
    let sigma = Self.sigma * Self.resolution
    let reach = Int((sigma * 3).rounded(.up))
    var kernel = (-reach...reach).map { Float(exp(-Double($0 * $0) / (2 * sigma * sigma))) }
    let total = kernel.reduce(0, +)
    kernel = kernel.map { $0 / total }
    func blurred(_ input: [Float], stride: Int, length: Int, lines: Int, lineStride: Int) -> [Float] {
      var output = [Float](repeating: 0, count: input.count)
      for line in 0..<lines {
        for at in 0..<length {
          var sum: Float = 0
          for offset in max(-reach, -at)...min(reach, length - 1 - at) {
            sum += input[line * lineStride + (at + offset) * stride] * kernel[offset + reach]
          }
          output[line * lineStride + at * stride] = sum
        }
      }
      return output
    }
    mask = blurred(mask, stride: 1, length: columns, lines: rows, lineStride: columns)
    coverage = blurred(mask, stride: columns, length: rows, lines: columns, lineStride: 1)
  }

  func image(_ color: Rgb) -> CGImage? {
    var pixels = [UInt8](repeating: 0, count: columns * rows * 4)
    for (i, alpha) in coverage.enumerated() {
      pixels[i * 4] = UInt8(clamp(color.r * Double(alpha) * 255, 0, 255).rounded())
      pixels[i * 4 + 1] = UInt8(clamp(color.g * Double(alpha) * 255, 0, 255).rounded())
      pixels[i * 4 + 2] = UInt8(clamp(color.b * Double(alpha) * 255, 0, 255).rounded())
      pixels[i * 4 + 3] = UInt8(clamp(Double(alpha) * 255, 0, 255).rounded())
    }
    guard let provider = CGDataProvider(data: Data(pixels) as CFData), let space = CGColorSpace(name: CGColorSpace.sRGB)
    else { return nil }
    return CGImage(
      width: columns, height: rows, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: columns * 4, space: space,
      bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.premultipliedLast.rawValue),
      provider: provider, decode: nil, shouldInterpolate: true, intent: .defaultIntent)
  }
}

enum DotImage {
  static let side = 60.0

  static func image(_ color: Rgb) -> CGImage? {
    let format = UIGraphicsImageRendererFormat.preferred()
    return UIGraphicsImageRenderer(size: CGSize(width: side, height: side), format: format).image { context in
      let dot = CGRect(x: side / 2 - 3, y: side / 2 - 3, width: 6, height: 6)
      context.cgContext.setFillColor(color.cgColor())
      for (blur, alpha) in [(16.0, 0x44 / 255.0), (7.0, 1.0)] {
        context.cgContext.setShadow(offset: .zero, blur: blur, color: color.cgColor(alpha: alpha))
        context.cgContext.fillEllipse(in: dot)
      }
    }.cgImage
  }
}

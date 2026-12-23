import Metal
import QuartzCore

/// Draws every mote as an antialiased point in one Metal pass.
final class MoteRenderer {
  // Compiled at runtime so building the app does not need the separate Metal toolchain.
  private static let source = """
  #include <metal_stdlib>
  using namespace metal;
  struct Mote { float x; float y; float radius; float alpha; };
  struct Uniforms { float4 color; float2 size; float scale; };
  struct Out { float4 position [[position]]; float pointSize [[point_size]]; float extent; float radius; float alpha; };
  vertex Out moteVertex(uint id [[vertex_id]], const device Mote *motes [[buffer(0)]], constant Uniforms &u [[buffer(1)]]) {
    Mote m = motes[id];
    Out o;
    o.position = float4(m.x / u.size.x * 2 - 1, 1 - m.y / u.size.y * 2, 0, 1);
    o.radius = m.radius * u.scale;
    // The fragment stage cannot read point_size, so the width travels separately.
    o.extent = 2 * o.radius + 2;
    o.pointSize = o.extent;
    o.alpha = m.alpha;
    return o;
  }
  fragment float4 moteFragment(Out in [[stage_in]], float2 at [[point_coord]], constant Uniforms &u [[buffer(1)]]) {
    float d = length((at - 0.5) * in.extent);
    float a = saturate(in.radius + 0.5 - d) * in.alpha;
    return float4(u.color.rgb * a, a);
  }
  """

  private struct Uniforms {
    var color: SIMD4<Float>
    var size: SIMD2<Float>
    var scale: Float
  }

  private static let framesInFlight = 3
  let layer = CAMetalLayer()
  private let device: MTLDevice
  private let queue: MTLCommandQueue
  private var breathPipeline: MTLRenderPipelineState?
  private var idlePipeline: MTLRenderPipelineState?
  private var buffers: [MTLBuffer] = []
  private var frame = 0
  private let inFlight = DispatchSemaphore(value: MoteRenderer.framesInFlight)
  var isReady: Bool { idlePipeline != nil }

  init?(onReady: @escaping () -> Void) {
    guard let device = MTLCreateSystemDefaultDevice(), let queue = device.makeCommandQueue() else { return nil }
    self.device = device
    self.queue = queue
    layer.device = device
    layer.pixelFormat = .bgra8Unorm
    layer.colorspace = CGColorSpace(name: CGColorSpace.sRGB)
    layer.isOpaque = false
    layer.framebufferOnly = true
    layer.maximumDrawableCount = Self.framesInFlight

    device.makeLibrary(source: Self.source, options: nil) { [weak self] library, error in
      guard let library else {
        NSLog("[BreathingCanvas] shader compile failed: %@", String(describing: error))
        return
      }
      // MAX keeps overlapping motes the same shade, as one path filled once would be.
      let breath = Self.pipeline(device, library, operation: .max, destination: .one)
      let idle = Self.pipeline(device, library, operation: .add, destination: .oneMinusSourceAlpha)
      DispatchQueue.main.async {
        self?.breathPipeline = breath
        self?.idlePipeline = idle
        onReady()
      }
    }
  }

  private static func pipeline(
    _ device: MTLDevice, _ library: MTLLibrary, operation: MTLBlendOperation, destination: MTLBlendFactor
  ) -> MTLRenderPipelineState? {
    let descriptor = MTLRenderPipelineDescriptor()
    descriptor.vertexFunction = library.makeFunction(name: "moteVertex")
    descriptor.fragmentFunction = library.makeFunction(name: "moteFragment")
    let target = descriptor.colorAttachments[0]!
    target.pixelFormat = .bgra8Unorm
    target.isBlendingEnabled = true
    target.rgbBlendOperation = operation
    target.alphaBlendOperation = operation
    target.sourceRGBBlendFactor = .one
    target.sourceAlphaBlendFactor = .one
    target.destinationRGBBlendFactor = destination
    target.destinationAlphaBlendFactor = destination
    return try? device.makeRenderPipelineState(descriptor: descriptor)
  }

  func resize(to size: CGSize, scale: CGFloat, capacity: Int) {
    layer.contentsScale = scale
    layer.drawableSize = CGSize(width: size.width * scale, height: size.height * scale)
    let length = max(1, capacity) * MemoryLayout<Mote>.stride
    guard buffers.first.map({ $0.length < length }) ?? true else { return }
    buffers = (0..<Self.framesInFlight).compactMap { _ in device.makeBuffer(length: length, options: .storageModeShared) }
  }

  /// `fill` writes the breathing motes first, then the idle ones, and returns both counts.
  func draw(
    size: CGSize, breathColor: SIMD4<Float>, idleColor: SIMD4<Float>,
    fill: (UnsafeMutablePointer<Mote>) -> (breath: Int, idle: Int)
  ) {
    guard let breathPipeline, let idlePipeline, buffers.count == Self.framesInFlight, size.width > 0 else { return }
    // Skip a frame rather than block the main thread when the GPU is behind.
    guard inFlight.wait(timeout: .now()) == .success else { return }
    guard let drawable = layer.nextDrawable(), let commands = queue.makeCommandBuffer() else {
      inFlight.signal()
      return
    }
    commands.addCompletedHandler { [inFlight] _ in inFlight.signal() }
    let buffer = buffers[frame % buffers.count]
    frame += 1
    let counts = fill(buffer.contents().assumingMemoryBound(to: Mote.self))

    let pass = MTLRenderPassDescriptor()
    pass.colorAttachments[0].texture = drawable.texture
    pass.colorAttachments[0].loadAction = .clear
    pass.colorAttachments[0].clearColor = MTLClearColor(red: 0, green: 0, blue: 0, alpha: 0)
    pass.colorAttachments[0].storeAction = .store
    if let encoder = commands.makeRenderCommandEncoder(descriptor: pass) {
      encoder.setVertexBuffer(buffer, offset: 0, index: 0)
      func motes(_ pipeline: MTLRenderPipelineState, _ color: SIMD4<Float>, _ start: Int, _ count: Int) {
        guard count > 0 else { return }
        var uniforms = Uniforms(
          color: color, size: SIMD2(Float(size.width), Float(size.height)), scale: Float(layer.contentsScale))
        encoder.setRenderPipelineState(pipeline)
        encoder.setVertexBytes(&uniforms, length: MemoryLayout<Uniforms>.stride, index: 1)
        encoder.setFragmentBytes(&uniforms, length: MemoryLayout<Uniforms>.stride, index: 1)
        encoder.drawPrimitives(type: .point, vertexStart: start, vertexCount: count)
      }
      motes(breathPipeline, breathColor, 0, counts.breath)
      motes(idlePipeline, idleColor, counts.breath, counts.idle)
      encoder.endEncoding()
    }
    commands.present(drawable)
    commands.commit()
  }
}

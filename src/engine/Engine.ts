import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { CameraRig } from './CameraRig'
import { createFrameMonitor, type QualitySettings } from './quality'
import { disposeTree, sharedPixelRatio, sharedTime } from './shared'

export type FrameFn = (t: number, dt: number) => void

/** Renderer + scene + camera + vòng lặp. Chỉ có một Engine trong suốt vòng đời trang. */
export class Engine {
  readonly renderer: THREE.WebGLRenderer
  readonly scene = new THREE.Scene()
  readonly camera: THREE.PerspectiveCamera
  readonly rig: CameraRig
  private composer: EffectComposer | null = null
  private bloom: UnrealBloomPass | null = null
  private frameFns = new Set<FrameFn>()
  private timer = new THREE.Timer()
  private running = false
  private elapsed = 0
  /** 1 = cập nhật bóng mỗi frame; lớn hơn = thưa hơn (bậc hạ cuối cùng). */
  private shadowEvery = 1
  private frame = 0
  private dpr: number
  private monitor: (dt: number) => void
  private ro: ResizeObserver
  onContextLost: (() => void) | null = null
  debugEl: HTMLElement | null = null
  private debugAcc = 0
  private debugFrames = 0

  constructor(
    readonly canvas: HTMLCanvasElement,
    readonly quality: QualitySettings,
  ) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: quality.antialias,
      powerPreference: 'high-performance',
      alpha: false,
      stencil: false,
    })
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.NeutralToneMapping
    this.renderer.toneMappingExposure = 0.92
    this.renderer.shadowMap.enabled = quality.shadows
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.dpr = Math.min(window.devicePixelRatio || 1, quality.maxDpr)
    this.renderer.setPixelRatio(this.dpr)
    sharedPixelRatio.value = this.dpr

    this.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1200)
    this.rig = new CameraRig(this.camera)

    if (quality.bloom) {
      try {
        this.composer = new EffectComposer(this.renderer)
        this.composer.addPass(new RenderPass(this.scene, this.camera))
        this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.6, 0.5, 1.5)
        this.composer.addPass(this.bloom)
        this.composer.addPass(new OutputPass())
      } catch {
        this.composer = null
        this.bloom = null
      }
    }

    this.monitor = createFrameMonitor(() => this.degrade())

    canvas.addEventListener('webglcontextlost', this.handleContextLost)
    document.addEventListener('visibilitychange', this.handleVisibility)
    this.ro = new ResizeObserver(() => {
      this.resize()
      // đổi kích thước xoá canvas ngay trước khi trình duyệt vẽ → vẽ lại liền để không chớp
      if (this.running) {
        this.rig.update(this.elapsed, 0)
        this.draw()
      }
    })
    this.ro.observe(canvas)
    this.resize()
  }

  onFrame(fn: FrameFn) {
    this.frameFns.add(fn)
    return () => this.frameFns.delete(fn)
  }

  private draw() {
    if (this.composer) this.composer.render()
    else this.renderer.render(this.scene, this.camera)
  }

  /**
   * Biên dịch shader của mọi vật liệu trong scene (kể cả vật thể đang ẩn), theo bộ đèn đang hiện.
   * World giữ số đèn không đổi giữa các beat nên một lần là đủ.
   */
  async compile() {
    try {
      // vẽ qua composer dùng tone mapping/không gian màu khác vẽ thẳng ra canvas → biên dịch đúng đích
      this.renderer.setRenderTarget(this.composer?.readBuffer ?? null)
      const done = this.renderer.compileAsync(this.scene, this.camera)
      this.renderer.setRenderTarget(null)
      await done
    } catch {
      this.renderer.setRenderTarget(null) // không bắt buộc: lần vẽ đầu sẽ tự biên dịch
    }
  }

  /** Vẽ thử một frame với mọi vật thể của beat hiện tại để geometry, texture, shadow map lên GPU từ lúc còn màn loading. */
  prime() {
    const restore: (() => void)[] = []
    for (const root of this.scene.children) {
      if (!root.visible) continue
      root.traverse((o) => {
        if ((o as THREE.Light).isLight) return // số đèn phải đúng như lúc chạy thật
        const { visible, frustumCulled } = o
        restore.push(() => Object.assign(o, { visible, frustumCulled }))
        o.visible = true
        o.frustumCulled = false
      })
    }
    this.draw()
    for (const fn of restore) fn()
  }

  /** Vẽ lại rồi chép khung hình lên canvas 2D (phải cùng một tác vụ vì WebGL không giữ buffer sau khi hiển thị). */
  snapshot(target: CanvasRenderingContext2D, alpha: number) {
    this.draw()
    target.globalAlpha = alpha
    target.drawImage(this.canvas, 0, 0, target.canvas.width, target.canvas.height)
  }

  start() {
    if (this.running) return
    this.running = true
    this.timer.reset()
    this.renderer.setAnimationLoop(this.tick)
  }

  stop() {
    this.running = false
    this.renderer.setAnimationLoop(null)
  }

  private tick = (timestamp: number) => {
    this.timer.update(timestamp)
    const dt = Math.min(this.timer.getDelta(), 1 / 20)
    // cộng dồn dt đã kẹp: sau một lần khựng, tuyết và chuyển động đi tiếp chứ không nhảy cóc
    const t = (this.elapsed += dt)
    sharedTime.value = t
    for (const fn of this.frameFns) fn(t, dt)
    this.rig.update(t, dt)
    this.monitor(dt) // trước khi vẽ: hạ DPR xoá canvas, vẽ sau thì không lộ khung trống
    if (this.shadowEvery > 1) this.renderer.shadowMap.needsUpdate = ++this.frame % this.shadowEvery === 0
    this.draw()
    if (this.debugEl) this.updateDebug(dt)
  }

  private updateDebug(dt: number) {
    this.debugAcc += dt
    this.debugFrames++
    if (this.debugAcc < 0.5) return
    const fps = this.debugFrames / this.debugAcc
    this.debugAcc = 0
    this.debugFrames = 0
    const info = this.renderer.info
    this.debugEl!.textContent =
      `${fps.toFixed(0)} fps · ${this.quality.tier} · dpr ${this.dpr.toFixed(2)}` +
      ` · bloom ${this.bloom?.enabled ? 'on' : 'off'} · shadows ${this.renderer.shadowMap.enabled ? `1/${this.shadowEvery}` : 'off'}` +
      ` · calls ${info.render.calls} · geo ${info.memory.geometries} · tex ${info.memory.textures}`
  }

  /**
   * Hạ chất lượng từng bậc khi máy chạy chậm. Trả về false khi không còn gì để hạ.
   * Không bậc nào được làm shader biên dịch lại (bỏ composer hay tắt hẳn bóng đều gây khựng cả giây).
   */
  private degrade(): boolean {
    // bloom tốn nhất và ít ảnh hưởng tới độ nét → bỏ trước, rồi mới giảm DPR
    if (this.bloom?.enabled) {
      this.bloom.enabled = false
      return true
    }
    if (this.dpr > 1) {
      this.dpr = Math.max(1, this.dpr - 0.25)
      sharedPixelRatio.value = this.dpr
      this.renderer.setPixelRatio(this.dpr)
      this.composer?.setPixelRatio(this.dpr)
      this.resize()
      return true
    }
    if (this.renderer.shadowMap.enabled && this.shadowEvery === 1) {
      this.renderer.shadowMap.autoUpdate = false
      this.shadowEvery = 3
      return true
    }
    return false
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth
    const h = this.canvas.clientHeight || window.innerHeight
    this.renderer.setSize(w, h, false)
    this.composer?.setSize(w, h)
    this.rig.resize(w, h)
  }

  private handleVisibility = () => {
    if (document.hidden) this.renderer.setAnimationLoop(null)
    else if (this.running) {
      this.timer.reset()
      this.renderer.setAnimationLoop(this.tick)
    }
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault()
    this.stop()
    this.onContextLost?.()
  }

  dispose() {
    this.stop()
    this.ro.disconnect()
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost)
    document.removeEventListener('visibilitychange', this.handleVisibility)
    this.frameFns.clear()
    this.composer?.dispose()
    disposeTree(this.scene)
    this.scene.environment?.dispose()
    this.renderer.dispose()
  }
}

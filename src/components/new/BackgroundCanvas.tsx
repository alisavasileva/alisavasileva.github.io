import { Component, onCleanup, onMount } from 'solid-js'
import { css, cx } from '@style/css'
import {
  BackgroundSettings,
  BREATHE,
  breatheWave,
  fitOverlap,
  fragmentShader,
  LAYER_SETTINGS,
  vertexShader,
} from './backgroundShader'

interface BackgroundCanvasProps {
  src: string
  settings: BackgroundSettings
  /** Wash out to pale monochrome and ignore the pointer (sub pages). */
  washed: boolean
  /**
   * Line art drawn over the filtered layers and moved by the same warp: the
   * SVG at `src`, filling `anchor`'s box. Hidden while there's no anchor on
   * the page (it fades with the wash).
   */
  scribbles?: { src: string; anchor: () => HTMLElement | undefined }
  class?: string
}

// How quickly the warp follows the pointer (per second; higher = snappier).
const MOUSE_FOLLOW = 8
const VELOCITY_FOLLOW = 6
const ACTIVE_FADE = 2
// How quickly the wash-out eases in (per second; ~1s to settle), and back
// out to colour on returning home (half as fast, ~2s).
const WASH_FOLLOW = 4
const UNWASH_FOLLOW = 2
// Mouse speed (image px/s) at which the following defect's trail is full.
const DEFECT_FULL_SPEED = 400
// Re-rasterise the scribbles once their on-screen size is this far off.
const SCRIBBLE_RESIZE = 0.1

/**
 * Full-bleed WebGL <canvas> that warps `src` like paper moved on a scanner
 * (animated, and pushed around by the pointer), then composites it as the
 * three filtered layers in `backgroundShader.ts`, cover-fitted like
 * `object-fit: cover`. The backing store tracks the element's size ×
 * devicePixelRatio, so it stays sharp.
 */
export const BackgroundCanvas: Component<BackgroundCanvasProps> = props => {
  let canvas!: HTMLCanvasElement

  onMount(() => {
    const gl = canvas.getContext('webgl', { antialias: false })
    if (!gl) {
      console.warn('BackgroundCanvas: WebGL is not available')
      return
    }

    const program = createProgram(gl, vertexShader, fragmentShader)
    gl.useProgram(program)

    // One triangle pair covering the whole canvas.
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    )
    const position = gl.getAttribLocation(program, 'a_position')
    gl.enableVertexAttribArray(position)
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)

    const uniform = (name: string) => gl.getUniformLocation(program, name)
    gl.uniform1f(uniform('u_threshold'), LAYER_SETTINGS.threshold)
    gl.uniform3fv(uniform('u_gradientFrom'), LAYER_SETTINGS.gradientFrom)
    gl.uniform3fv(uniform('u_gradientTo'), LAYER_SETTINGS.gradientTo)
    gl.uniform1f(uniform('u_washInk'), LAYER_SETTINGS.washInk)
    gl.uniform1f(uniform('u_washInkEdge'), LAYER_SETTINGS.washInkEdge)
    gl.uniform1f(uniform('u_washPaperEdge'), LAYER_SETTINGS.washPaperEdge)
    gl.uniform3fv(uniform('u_scribbleColor'), LAYER_SETTINGS.scribbleColor)
    gl.uniform1i(uniform('u_image'), 0)
    gl.uniform1i(uniform('u_scribbles'), 1)

    const texture = gl.createTexture()
    const image = new Image()
    image.src = props.src
    let imageReady = false

    // Scribbles: rasterised from the SVG at the size they're shown, into an
    // alpha texture on unit 1 (their colour comes from LAYER_SETTINGS).
    const scribbleTexture = gl.createTexture()
    const scribbleImage = new Image()
    let scribbleReady = false
    let scribbleRasterWidth = 0
    // Where they were last seen (device px, canvas-relative), so they can
    // fade out in place after the home page has gone.
    let scribbleRect: { x: number; y: number; w: number; h: number } | null =
      null
    let scribbleFade = 0
    const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number

    const rasteriseScribbles = (width: number) => {
      const aspect = scribbleImage.naturalHeight / scribbleImage.naturalWidth
      const k = Math.min(
        1,
        maxTextureSize / width,
        maxTextureSize / (width * aspect),
      )
      const w = Math.max(1, Math.round(width * k))
      const h = Math.max(1, Math.round(width * aspect * k))
      const raster = document.createElement('canvas')
      raster.width = w
      raster.height = h
      raster.getContext('2d')!.drawImage(scribbleImage, 0, 0, w, h)
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, scribbleTexture)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.ALPHA,
        gl.ALPHA,
        gl.UNSIGNED_BYTE,
        raster,
      )
      gl.activeTexture(gl.TEXTURE0)
      scribbleRasterWidth = width
    }

    // With reduced motion the warp stops drifting on its own; the pointer
    // still moves it, since that motion is the visitor's own.
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

    // Pointer, in CSS px relative to the canvas. `null` = not over the page.
    let pointer: { x: number; y: number } | null = null
    // Smoothed pointer state, in image px.
    const mouse = { x: 0, y: 0, vx: 0, vy: 0, active: 0, placed: false }

    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top }
    }
    // Left the window (no element to go to), or a touch ended.
    const onPointerOut = (event: PointerEvent) => {
      if (!event.relatedTarget) pointer = null
    }
    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerType === 'touch') pointer = null
    }

    // Landing straight on a sub page starts washed out, without a fade.
    let wash = props.washed ? 1 : 0
    let time = 0
    let lastFrame = performance.now()
    let frame = 0

    const render = (now: number) => {
      frame = requestAnimationFrame(render)
      const dt = Math.min((now - lastFrame) / 1000, 0.1)
      lastFrame = now
      if (!reducedMotion.matches) time += dt
      const washRate = props.washed ? WASH_FOLLOW : UNWASH_FOLLOW
      const washFollow = reducedMotion.matches
        ? 1
        : 1 - Math.exp(-dt * washRate)
      wash += ((props.washed ? 1 : 0) - wash) * washFollow

      gl.viewport(0, 0, canvas.width, canvas.height)
      if (!imageReady) {
        gl.clearColor(1, 1, 1, 1)
        gl.clear(gl.COLOR_BUFFER_BIT)
        return
      }

      const dpr = window.devicePixelRatio || 1
      const imageW = image.naturalWidth
      const imageH = image.naturalHeight
      const { scale, shift } = fitOverlap(
        imageW,
        imageH,
        canvas.width,
        canvas.height,
        props.settings.shift * dpr,
      )

      // Washed out, the canvas ignores the pointer: its pull fades away below.
      const activePointer = props.washed ? null : pointer

      // Pointer → image px, using the same mapping as the shader.
      if (activePointer) {
        const target = {
          x:
            shift +
            (imageW - shift) / 2 +
            (activePointer.x * dpr - canvas.width / 2) / scale,
          y:
            shift +
            (imageH - shift) / 2 +
            (activePointer.y * dpr - canvas.height / 2) / scale,
        }
        if (!mouse.placed) {
          // First sighting: jump there rather than sweeping in from a corner.
          Object.assign(mouse, target, { placed: true })
        }
        const follow = 1 - Math.exp(-dt * MOUSE_FOLLOW)
        const nx = mouse.x + (target.x - mouse.x) * follow
        const ny = mouse.y + (target.y - mouse.y) * follow
        const vFollow = 1 - Math.exp(-dt * VELOCITY_FOLLOW)
        if (dt > 0) {
          mouse.vx += ((nx - mouse.x) / dt - mouse.vx) * vFollow
          mouse.vy += ((ny - mouse.y) / dt - mouse.vy) * vFollow
        }
        mouse.x = nx
        mouse.y = ny
      } else {
        // Let go of the paper: velocity settles, influence fades.
        const vFollow = 1 - Math.exp(-dt * VELOCITY_FOLLOW)
        mouse.vx -= mouse.vx * vFollow
        mouse.vy -= mouse.vy * vFollow
      }
      const activeTarget = activePointer ? 1 : 0
      mouse.active +=
        (activeTarget - mouse.active) * (1 - Math.exp(-dt * ACTIVE_FADE))

      gl.uniform2f(uniform('u_imageSize'), imageW, imageH)
      gl.uniform2f(uniform('u_canvasSize'), canvas.width, canvas.height)
      gl.uniform1f(uniform('u_scale'), scale)
      gl.uniform1f(uniform('u_shift'), shift)

      const { vibrance, threshold, gradientMap, warp, warpAmount } =
        props.settings
      gl.uniform1i(uniform('u_vibranceOn'), Number(vibrance))
      gl.uniform1i(uniform('u_thresholdOn'), Number(threshold))
      gl.uniform1i(uniform('u_gradientOn'), Number(gradientMap))

      gl.uniform1i(uniform('u_warpOn'), Number(warp))
      gl.uniform1f(uniform('u_warpAmount'), warpAmount)
      gl.uniform1f(uniform('u_time'), time)
      gl.uniform2f(uniform('u_mouse'), mouse.x, mouse.y)
      gl.uniform2f(uniform('u_mouseVel'), mouse.vx, mouse.vy)
      gl.uniform1f(uniform('u_mouseActive'), mouse.active)

      // Defect: either follow the (smoothed) mouse x, or sweep across the
      // visible canvas left → right and loop — starting fully off the left
      // edge, travelling until its trailing smear has (nearly) cleared the
      // right edge.
      const { defect, defectWidth, defectLoop, defectStrength, defectFollow } =
        props.settings
      const bandW = defectWidth * dpr
      let defectX: number
      let defectDir: number
      if (defectFollow) {
        defectX = mouse.placed ? mouse.x : imageW / 2
        // Trail and pull follow the direction of travel, growing with speed.
        defectDir = Math.max(-1, Math.min(1, mouse.vx / DEFECT_FULL_SPEED))
      } else {
        const progress = (time / Math.max(defectLoop, 0.5)) % 1
        const bandScreenX = -bandW + progress * (canvas.width + bandW * 4)
        defectX =
          shift +
          (imageW - shift) / 2 +
          (bandScreenX - canvas.width / 2) / scale
        defectDir = 1
      }
      // The defect fades out with the wash, gone entirely on sub pages.
      const defectFade = 1 - wash
      gl.uniform1i(uniform('u_defectOn'), Number(defect && defectFade > 0.001))
      gl.uniform1f(uniform('u_defectX'), defectX)
      gl.uniform1f(uniform('u_defectDir'), defectDir)
      gl.uniform1f(uniform('u_defectWidth'), bandW / scale)
      gl.uniform1f(uniform('u_defectStrength'), defectStrength * defectFade)
      gl.uniform1f(uniform('u_wash'), wash)

      // Breathing: scale each layer's strength by 1 ± amount, each on its
      // own irregular wave (frozen with reduced motion, since time is).
      const amount = props.settings.breathe ? props.settings.breatheAmount : 0
      const vibranceK = 1 + amount * breatheWave(BREATHE.vibrance, time)
      const thresholdK = 1 + amount * breatheWave(BREATHE.threshold, time)
      const gradientK = 1 + amount * breatheWave(BREATHE.gradient, time)
      gl.uniform1f(uniform('u_vibrance'), LAYER_SETTINGS.vibrance * vibranceK)
      gl.uniform1f(
        uniform('u_saturation'),
        LAYER_SETTINGS.saturation * vibranceK,
      )
      gl.uniform1f(
        uniform('u_thresholdOpacity'),
        LAYER_SETTINGS.thresholdOpacity * thresholdK,
      )
      gl.uniform1f(
        uniform('u_gradientOpacity'),
        LAYER_SETTINGS.gradientOpacity * gradientK,
      )
      gl.uniform1f(uniform('u_washContrast'), props.settings.washContrast)
      gl.uniform1f(uniform('u_washVignette'), props.settings.washVignette)

      // Scribbles: follow their anchor box while it's on the page; once it's
      // gone, stay where they were and fade out alongside the wash.
      const anchor = props.scribbles?.anchor()
      const anchored = !!anchor?.isConnected
      if (anchored) {
        const box = anchor.getBoundingClientRect()
        const origin = canvas.getBoundingClientRect()
        scribbleRect = {
          x: (box.left - origin.left) * dpr,
          y: (box.top - origin.top) * dpr,
          w: box.width * dpr,
          h: box.height * dpr,
        }
      }
      const scribbleTarget = anchored && props.settings.scribbles ? 1 : 0
      scribbleFade += (scribbleTarget - scribbleFade) * washFollow
      if (
        scribbleReady &&
        scribbleRect &&
        scribbleRect.w > 0 &&
        Math.abs(scribbleRect.w - scribbleRasterWidth) >
          scribbleRect.w * SCRIBBLE_RESIZE
      ) {
        rasteriseScribbles(scribbleRect.w)
      }
      const showScribbles =
        scribbleReady &&
        scribbleRasterWidth > 0 &&
        scribbleRect &&
        scribbleFade > 0.001
      gl.uniform1f(
        uniform('u_scribbleOpacity'),
        showScribbles ? scribbleFade : 0,
      )
      if (scribbleRect) {
        gl.uniform2f(
          uniform('u_scribbleOrigin'),
          scribbleRect.x,
          scribbleRect.y,
        )
        gl.uniform2f(uniform('u_scribbleSize'), scribbleRect.w, scribbleRect.h)
      }

      gl.drawArrays(gl.TRIANGLES, 0, 6)
    }

    const onImageLoad = () => {
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, texture)
      // No Y flip: texture row 0 is the image's top row, matching y-down maths.
      // The image isn't a power of two, so: no mipmaps, clamp at the edges.
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image)
      imageReady = true
    }

    const resize = () => {
      const dpr = window.devicePixelRatio || 1
      const rect = canvas.getBoundingClientRect()
      canvas.width = Math.round(rect.width * dpr)
      canvas.height = Math.round(rect.height * dpr)
    }

    image.addEventListener('load', onImageLoad)
    const onScribblesLoad = () => {
      scribbleReady = true
    }
    if (props.scribbles) {
      scribbleImage.addEventListener('load', onScribblesLoad)
      scribbleImage.src = props.scribbles.src
    }
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerout', onPointerOut)
    window.addEventListener('pointerup', onPointerUp)
    frame = requestAnimationFrame(render)

    onCleanup(() => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      image.removeEventListener('load', onImageLoad)
      scribbleImage.removeEventListener('load', onScribblesLoad)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerout', onPointerOut)
      window.removeEventListener('pointerup', onPointerUp)
      gl.deleteTexture(texture)
      gl.deleteTexture(scribbleTexture)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    })
  })

  return (
    <canvas ref={canvas} class={cx(styles.canvas, props.class)} aria-hidden />
  )
}

function createProgram(
  gl: WebGLRenderingContext,
  vertexSource: string,
  fragmentSource: string,
): WebGLProgram {
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader compile failed')
    }
    return shader
  }

  const program = gl.createProgram()!
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexSource))
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? 'Program link failed')
  }
  return program
}

const styles = {
  canvas: css({
    display: 'block',
    width: '100%',
    height: '100%',
  }),
}

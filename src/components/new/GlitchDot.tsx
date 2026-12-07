import { Component, createEffect, on, onCleanup, onMount } from 'solid-js'
import { css } from '@style/css'

// A red dot drawn on its own small canvas. While it grows or shrinks, a few
// thin lines of its pixels jump sideways, like a bad scan line. Lines are
// copied as whole device-pixel rows, so there are no seams between them.
const DOT = 25 // px, at rest
const GROWN = 1.5 // scale when hovered
const GROW_MS = 200
const GLITCH_MS = 200 // how long each glitch lasts
const FRAME_MS = 45 // how often the lines jump
const MIN_LINES = 2
const MAX_LINES = 5 // lines shifted per frame
const MAX_LINE_HEIGHT = 3 // px (1–3)
const MIN_SHIFT = 1
const MAX_SHIFT = 4 // px

// Canvas box: room for the grown dot plus the furthest shift on each side.
const BOX = Math.ceil(DOT * GROWN)
const CANVAS_W = BOX + (MAX_SHIFT + 1) * 2
const CANVAS_H = BOX

interface Line {
  y: number // px from the dot's top
  height: number // px
  shift: number // px
}

let dotImage: HTMLImageElement | undefined
const getDotImage = () => {
  if (!dotImage) {
    dotImage = new Image()
    dotImage.src = '/new/dot.svg'
  }
  return dotImage
}

interface GlitchDotProps {
  /** Grown (hovered/focused). Changing it plays the grow/shrink and glitch. */
  hovered: boolean
}

export const GlitchDot: Component<GlitchDotProps> = props => {
  let canvas!: HTMLCanvasElement

  onMount(() => {
    const ctx = canvas.getContext('2d')
    const buffer = document.createElement('canvas')
    const bufferCtx = buffer.getContext('2d')
    if (!ctx || !bufferCtx) return

    const image = getDotImage()
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

    let scale = props.hovered ? GROWN : 1
    let from = scale
    let to = scale
    let animStart = 0
    let glitchUntil = 0
    let lastGlitch = 0
    let lines: Line[] = []
    let frame = 0

    const draw = (now: number) => {
      const dpr = window.devicePixelRatio || 1
      const w = Math.round(CANVAS_W * dpr)
      const h = Math.round(CANVAS_H * dpr)
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = buffer.width = w
        canvas.height = buffer.height = h
      }

      // Grow/shrink with an ease-out.
      const t = Math.min((now - animStart) / GROW_MS, 1)
      scale = from + (to - from) * (1 - Math.pow(1 - t, 3))
      const diameter = DOT * scale * dpr
      const top = (h - diameter) / 2

      bufferCtx.clearRect(0, 0, w, h)
      if (image.complete && image.naturalWidth > 0) {
        bufferCtx.drawImage(image, (w - diameter) / 2, top, diameter, diameter)
      }
      ctx.clearRect(0, 0, w, h)
      ctx.drawImage(buffer, 0, 0)

      const glitching = now < glitchUntil
      if (glitching) {
        if (now - lastGlitch >= FRAME_MS) {
          lines = randomLines(DOT * scale)
          lastGlitch = now
        }
        // Cut each line out and paste it back shifted, on whole pixel rows.
        for (const line of lines) {
          const y = Math.round(top + line.y * dpr)
          const rows = Math.max(1, Math.round(line.height * dpr))
          const dx = Math.round(line.shift * dpr)
          ctx.clearRect(0, y, w, rows)
          ctx.drawImage(buffer, 0, y, w, rows, dx, y, w, rows)
        }
      }

      frame = t < 1 || glitching ? requestAnimationFrame(draw) : 0
    }

    const start = () => {
      if (!frame) frame = requestAnimationFrame(draw)
    }

    createEffect(
      on(
        () => props.hovered,
        hovered => {
          from = scale
          to = hovered ? GROWN : 1
          animStart = performance.now()
          if (!reducedMotion.matches) glitchUntil = animStart + GLITCH_MS
          start()
        },
        { defer: true },
      ),
    )

    if (!image.complete) image.addEventListener('load', start, { once: true })
    start()
    onCleanup(() => cancelAnimationFrame(frame))
  })

  return (
    <span class={styles.dot} aria-hidden="true">
      <canvas
        ref={canvas}
        class={styles.canvas}
        style={{
          width: `${CANVAS_W}px`,
          height: `${CANVAS_H}px`,
          left: `${(DOT - CANVAS_W) / 2}px`,
          top: `${(DOT - CANVAS_H) / 2}px`,
        }}
      />
    </span>
  )
}

/** A few thin lines somewhere on the dot, each shifted left or right. */
function randomLines(diameter: number): Line[] {
  const count =
    MIN_LINES + Math.floor(Math.random() * (MAX_LINES - MIN_LINES + 1))
  return Array.from({ length: count }, () => {
    const height = 1 + Math.floor(Math.random() * MAX_LINE_HEIGHT)
    return {
      y: Math.random() * (diameter - height),
      height,
      shift:
        (Math.random() < 0.5 ? -1 : 1) *
        (MIN_SHIFT + Math.random() * (MAX_SHIFT - MIN_SHIFT)),
    }
  })
}

const styles = {
  dot: css({
    position: 'relative',
    display: 'block',
    width: '25px',
    height: '25px',
  }),
  canvas: css({
    position: 'absolute',
    pointerEvents: 'none',
  }),
}

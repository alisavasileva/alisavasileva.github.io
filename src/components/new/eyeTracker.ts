// One animation loop for every <Eye>: each eye's iris looks at the pointer,
// and eyes that dodge slide away from it when it comes near, both on springs.
// The loop sleeps once everything has settled and wakes on pointer moves.

export interface TrackedEye {
  /** The eye's root element: dodging moves it with the `translate` property. */
  root: HTMLElement
  /** The iris layer, moved with `transform`. */
  iris: HTMLElement
  dodge: boolean
}

// The artwork, in units of the 106-unit eye (see Eye.tsx).
const EYE_UNITS = 106
const EYEBALL_CENTRE = { x: 52.35, y: 52.33 }
export const IRIS = { x: 50.1, y: 54.3, r: 31 }
// How far the iris centre can travel from the eyeball's centre: its inner
// edge less the iris ring (radius ~24.7) and a little room for the outline.
const TRAVEL = { x: 21, y: 17 }
// How much the iris flattens along its direction of travel at full travel,
// so it reads as the eyeball turning rather than the iris sliding.
const FORESHORTEN = 0.28

// Dodging, as multiples of the eye's diameter.
const DODGE_RADIUS = 0.75 // how far an eye can move from home
const DODGE_RANGE = 2.4 // how near the pointer must be to push it

// Springs: stiffness and damping per second. Under-damped, for a little bounce.
const IRIS_SPRING = { k: 260, c: 17 }
const DODGE_SPRING = { k: 140, c: 11 }

interface Spring {
  x: number
  y: number
  vx: number
  vy: number
}

interface EyeState extends TrackedEye {
  iris_: Spring // in eye units, from the artwork's iris position
  dodge_: Spring // in px
}

const eyes = new Set<EyeState>()
let pointer: { x: number; y: number } | undefined
let frame: number | undefined
let lastTime = 0
let listening = false

const reducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function trackEye(eye: TrackedEye): () => void {
  const state: EyeState = {
    ...eye,
    iris_: { x: 0, y: 0, vx: 0, vy: 0 },
    dodge_: { x: 0, y: 0, vx: 0, vy: 0 },
  }
  eyes.add(state)
  listen()
  wake()
  return () => {
    eyes.delete(state)
    if (eyes.size === 0) unlisten()
  }
}

function onPointerMove(event: PointerEvent) {
  pointer = { x: event.clientX, y: event.clientY }
  wake()
}

function onPointerLeave() {
  pointer = undefined
  wake()
}

function listen() {
  if (listening) return
  listening = true
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  window.addEventListener('pointerdown', onPointerMove, { passive: true })
  document.documentElement.addEventListener('pointerleave', onPointerLeave)
  window.addEventListener('scroll', wake, { passive: true, capture: true })
  window.addEventListener('resize', wake)
}

function unlisten() {
  listening = false
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerdown', onPointerMove)
  document.documentElement.removeEventListener('pointerleave', onPointerLeave)
  window.removeEventListener('scroll', wake, { capture: true })
  window.removeEventListener('resize', wake)
  if (frame !== undefined) cancelAnimationFrame(frame)
  frame = undefined
}

function wake() {
  if (frame !== undefined || eyes.size === 0) return
  lastTime = performance.now()
  frame = requestAnimationFrame(tick)
}

function tick(now: number) {
  frame = undefined
  // Clamp the step so a backgrounded tab doesn't fling the springs.
  const dt = Math.min((now - lastTime) / 1000, 1 / 30)
  lastTime = now
  const noDodge = reducedMotion()

  // Read every eye's position before writing any styles.
  const measured = [...eyes].map(eye => {
    const rect = eye.root.getBoundingClientRect()
    return { eye, rect }
  })

  let moving = false
  for (const { eye, rect } of measured) {
    if (rect.width === 0) continue // hidden
    const unit = rect.width / EYE_UNITS
    // Where the eye sits without its dodge offset.
    const home = {
      x: rect.left + rect.width / 2 - eye.dodge_.x,
      y: rect.top + rect.height / 2 - eye.dodge_.y,
    }

    // Dodge: push away from the pointer, harder the nearer it is.
    let dodgeTarget = { x: 0, y: 0 }
    if (eye.dodge && pointer && !noDodge) {
      const dx = home.x - pointer.x
      const dy = home.y - pointer.y
      const distance = Math.hypot(dx, dy)
      const range = rect.width * DODGE_RANGE
      if (distance < range) {
        const push = smoothstep(1 - distance / range)
        // Straight under the pointer there's no "away": go up.
        const [ux, uy] =
          distance > 0.5 ? [dx / distance, dy / distance] : [0, -1]
        const reach = rect.width * DODGE_RADIUS * push
        dodgeTarget = { x: ux * reach, y: uy * reach }
      }
    }
    moving = step(eye.dodge_, dodgeTarget, DODGE_SPRING, dt, 0.05) || moving

    // Look: aim the iris at the pointer from where the eye is now.
    let irisTarget = { x: 0, y: 0 }
    if (pointer) {
      const centre = {
        x: home.x + eye.dodge_.x + (EYEBALL_CENTRE.x - EYE_UNITS / 2) * unit,
        y: home.y + eye.dodge_.y + (EYEBALL_CENTRE.y - EYE_UNITS / 2) * unit,
      }
      const dx = pointer.x - centre.x
      const dy = pointer.y - centre.y
      const distance = Math.hypot(dx, dy)
      if (distance > 0.5) {
        // Look further the further away the pointer is, all the way past
        // a few eye widths.
        const reach = Math.min(1, distance / (rect.width * 3)) ** 0.6
        irisTarget = {
          x: EYEBALL_CENTRE.x + (dx / distance) * TRAVEL.x * reach - IRIS.x,
          y: EYEBALL_CENTRE.y + (dy / distance) * TRAVEL.y * reach - IRIS.y,
        }
      }
    }
    moving = step(eye.iris_, irisTarget, IRIS_SPRING, dt, 0.005) || moving
  }

  for (const { eye } of measured) {
    eye.root.style.translate =
      eye.dodge_.x || eye.dodge_.y
        ? `${eye.dodge_.x.toFixed(2)}px ${eye.dodge_.y.toFixed(2)}px`
        : ''
    eye.iris.style.transform = irisTransform(eye.iris_)
  }

  if (moving) {
    frame = requestAnimationFrame(tick)
  }
}

// The iris layer is IRIS.r * 2 units wide, so offsets go in as a percentage
// of its size; it flattens along the direction it has moved in.
function irisTransform(offset: Spring): string {
  const size = IRIS.r * 2
  const fromCentre = {
    x: offset.x + IRIS.x - EYEBALL_CENTRE.x,
    y: offset.y + IRIS.y - EYEBALL_CENTRE.y,
  }
  const travel = Math.min(
    1,
    Math.hypot(fromCentre.x / TRAVEL.x, fromCentre.y / TRAVEL.y),
  )
  const angle = Math.atan2(fromCentre.y, fromCentre.x)
  const squash = 1 - FORESHORTEN * travel * travel
  return (
    `translate(${((offset.x / size) * 100).toFixed(3)}%, ` +
    `${((offset.y / size) * 100).toFixed(3)}%) ` +
    `rotate(${angle.toFixed(4)}rad) scaleX(${squash.toFixed(4)}) ` +
    `rotate(${(-angle).toFixed(4)}rad)`
  )
}

// One semi-implicit Euler step of a damped spring towards target. Returns
// whether it is still moving (or not yet there).
function step(
  spring: Spring,
  target: { x: number; y: number },
  { k, c }: { k: number; c: number },
  dt: number,
  epsilon: number,
): boolean {
  spring.vx += ((target.x - spring.x) * k - spring.vx * c) * dt
  spring.vy += ((target.y - spring.y) * k - spring.vy * c) * dt
  spring.x += spring.vx * dt
  spring.y += spring.vy * dt
  const settled =
    Math.abs(target.x - spring.x) < epsilon &&
    Math.abs(target.y - spring.y) < epsilon &&
    Math.abs(spring.vx) < epsilon * 10 &&
    Math.abs(spring.vy) < epsilon * 10
  if (settled) {
    spring.x = target.x
    spring.y = target.y
    spring.vx = 0
    spring.vy = 0
  }
  return !settled
}

function smoothstep(t: number): number {
  const c = Math.min(1, Math.max(0, t))
  return c * c * (3 - 2 * c)
}

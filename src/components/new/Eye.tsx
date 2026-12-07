import { Component, onCleanup, onMount } from 'solid-js'
import { css } from '@style/css'
import { trackEye } from './eyeTracker'

interface EyeProps {
  /** Diameter in CSS length units, e.g. `calc(106 * var(--u))` or `30px`. */
  size: string
  /** Slide away from the pointer when it comes near. Default true. */
  dodge?: boolean
  class?: string
}

// The eye artwork is a 2-eye strip; the circular mask crops out the right eye.
// Offsets are from Figma (mask 106×106, strip 527.644×100.504 at -349.406, 1.963),
// expressed as fractions of the mask so the eye scales to any size.
//
// To look around, the drawn iris is painted over with white and a copy of it
// (cut out of the same strip) moves on top, multiplied so its white surround
// doesn't hide the eyeball's outline. eyeTracker drives the motion.
export const Eye: Component<EyeProps> = props => {
  let root!: HTMLDivElement
  let iris!: HTMLDivElement

  onMount(() => {
    const untrack = trackEye({ root, iris, dodge: props.dodge ?? true })
    onCleanup(untrack)
  })

  return (
    <div
      ref={root}
      class={`${styles.mask} ${props.class ?? ''}`}
      style={{ width: props.size, height: props.size }}
      aria-hidden="true"
    >
      <img src="/new/eye.png" alt="" class={styles.strip} />
      <div class={styles.irisCover} />
      <div ref={iris} class={styles.iris}>
        <img src="/new/eye.png" alt="" class={styles.irisStrip} />
      </div>
    </div>
  )
}

// Sizes are literals so Panda can extract them at build time. The iris layer
// is IRIS in eyeTracker.ts: centre (50.1, 54.3), radius 31, so its box is at
// (19.1, 23.3) and 62 units across.
const styles = {
  mask: css({
    position: 'relative',
    flexShrink: 0,
    maskImage: 'url(/new/eye-mask.svg)',
    maskSize: '100% 100%',
    maskRepeat: 'no-repeat',
    willChange: 'translate',
  }),
  strip: css({
    position: 'absolute',
    maxWidth: 'none',
    left: 'calc(-349.406 / 106 * 100%)',
    top: 'calc(1.963 / 106 * 100%)',
    width: 'calc(527.644 / 106 * 100%)',
    height: 'calc(100.504 / 106 * 100%)',
    objectFit: 'cover',
  }),
  irisCover: css({
    position: 'absolute',
    left: 'calc(19.1 / 106 * 100%)',
    top: 'calc(23.3 / 106 * 100%)',
    width: 'calc(62 / 106 * 100%)',
    height: 'calc(62 / 106 * 100%)',
    borderRadius: '50%',
    background: 'rgb(253, 253, 253)',
  }),
  iris: css({
    position: 'absolute',
    left: 'calc(19.1 / 106 * 100%)',
    top: 'calc(23.3 / 106 * 100%)',
    width: 'calc(62 / 106 * 100%)',
    height: 'calc(62 / 106 * 100%)',
    borderRadius: '50%',
    overflow: 'hidden',
    mixBlendMode: 'multiply',
    willChange: 'transform',
  }),
  // The same strip, placed so it lines up with the one underneath: offsets are
  // relative to the iris layer, so they're in units of its size.
  irisStrip: css({
    position: 'absolute',
    maxWidth: 'none',
    left: 'calc(-368.506 / 62 * 100%)',
    top: 'calc(-21.337 / 62 * 100%)',
    width: 'calc(527.644 / 62 * 100%)',
    height: 'calc(100.504 / 62 * 100%)',
    objectFit: 'cover',
  }),
}

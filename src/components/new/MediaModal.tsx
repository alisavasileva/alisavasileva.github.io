import {
  Component,
  createEffect,
  createSignal,
  on,
  onCleanup,
  onMount,
  Show,
} from 'solid-js'
import { css } from '@style/css'
import { GalleryItem } from '@/data/newGalleries'

/** Where an item's print sits on the page, in viewport px. */
export interface MediaOrigin {
  centreX: number
  centreY: number
  width: number
  height: number
  rotate: number
}

interface MediaModalProps {
  items: GalleryItem[]
  index: number
  /** Where the item's print is in the gallery, to grow from and return to. */
  origin: (index: number) => MediaOrigin | undefined
  onIndexChange: (index: number) => void
  /** Called once the closing animation has finished. */
  onClosed: () => void
}

const OPEN_SHADOW =
  '0 4px 12px rgba(0, 0, 0, 0.18), 0 24px 60px rgba(0, 0, 0, 0.2)'
const OPEN = { duration: 560, easing: 'cubic-bezier(0.34, 1.2, 0.5, 1)' }
const CLOSE = { duration: 420, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' }

// A photo or video from a ScatterGallery, shown large as the same white-bordered
// print: it grows out of its place in the gallery (position, size and tilt)
// and shrinks back into it on close. ←/→ step through the gallery; Esc, the
// close button or a click outside the print closes it.
export const MediaModal: Component<MediaModalProps> = props => {
  let print!: HTMLDivElement
  let backdrop!: HTMLDivElement
  let closeButton!: HTMLButtonElement
  const item = () => props.items[props.index]
  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches
  const speed = (timing: { duration: number; easing: string }) =>
    reducedMotion ? { ...timing, duration: 0 } : timing

  const [viewport, setViewport] = createSignal({
    width: window.innerWidth,
    height: window.innerHeight,
  })
  // Full-size media appears once the print has grown, so decoding it doesn't
  // stutter the animation.
  const [settled, setSettled] = createSignal(false)
  const [fullLoaded, setFullLoaded] = createSignal(false)
  let closing = false

  // The print's size and place when open: as large as fits, centred.
  const frame = () => {
    const { width: vw, height: vh } = viewport()
    const aspect = item().width / item().height
    const width = Math.min(vw * 0.86, vh * 0.84 * aspect)
    const height = width / aspect
    return { width, height, left: (vw - width) / 2, top: (vh - height) / 2 }
  }

  // The transform that puts the open print where its origin is.
  // The print as it sits in the gallery: transformed onto its place there,
  // with the gallery's shadow (enlarged by as much as the print is shrunk,
  // so it looks the same size).
  const atOrigin = (index: number): Keyframe => {
    const origin = props.origin(index)
    const f = frame()
    const scale = origin ? origin.width / f.width : 0.6
    const shadow = (y: number, blur: number, alpha: number) =>
      `0 ${y / scale}px ${blur / scale}px rgba(0, 0, 0, ${alpha})`
    const boxShadow = `${shadow(1, 3, 0.16)}, ${shadow(8, 22, 0.12)}`
    if (!origin) return { transform: `scale(${scale})`, boxShadow }
    const dx = origin.centreX - (f.left + f.width / 2)
    const dy = origin.centreY - (f.top + f.height / 2)
    return {
      transform: `translate(${dx}px, ${dy}px) rotate(${origin.rotate}deg) scale(${scale})`,
      boxShadow,
    }
  }
  // Open, with the modal's larger shadow.
  const open: Keyframe = { transform: 'none', boxShadow: OPEN_SHADOW }

  const close = () => {
    if (closing) return
    closing = true
    setSettled(false)
    backdrop.animate([{ opacity: 1 }, { opacity: 0 }], {
      ...speed(CLOSE),
      fill: 'forwards',
    })
    print
      .animate([open, atOrigin(props.index)], {
        ...speed(CLOSE),
        fill: 'forwards',
      })
      .finished.then(() => props.onClosed())
  }

  const step = (by: number) => {
    if (closing || props.items.length < 2) return
    const next = (props.index + by + props.items.length) % props.items.length
    props.onIndexChange(next)
  }

  onMount(() => {
    const opener = document.activeElement as HTMLElement | null
    const root = document.documentElement
    const overflow = root.style.overflow
    root.style.overflow = 'hidden'

    // Caught on the way down and stopped, so keys meant for the modal don't
    // also reach other listeners (Esc toggles the background's dev panel).
    const onKey = (event: KeyboardEvent) => {
      const action = {
        Escape: close,
        ArrowRight: () => step(1),
        ArrowLeft: () => step(-1),
      }[event.key]
      if (!action) return
      event.stopPropagation()
      event.preventDefault()
      action()
    }
    const onResize = () =>
      setViewport({ width: window.innerWidth, height: window.innerHeight })
    window.addEventListener('keydown', onKey, { capture: true })
    window.addEventListener('resize', onResize)
    onCleanup(() => {
      window.removeEventListener('keydown', onKey, { capture: true })
      window.removeEventListener('resize', onResize)
      root.style.overflow = overflow
      opener?.focus({ preventScroll: true })
    })

    closeButton.focus({ preventScroll: true })
    backdrop.animate([{ opacity: 0 }, { opacity: 1 }], speed(OPEN))
    print
      .animate([atOrigin(props.index), open], speed(OPEN))
      .finished.then(() => setSettled(true))
  })

  // Stepping to another item: a quick slide in from the side it came from.
  createEffect(
    on(
      () => props.index,
      (index, previous) => {
        if (previous === undefined) return
        setFullLoaded(false)
        const forward = index === (previous + 1) % props.items.length ? 1 : -1
        print.animate(
          [
            { opacity: 0, transform: `translateX(${forward * 40}px)` },
            { opacity: 1, transform: 'none' },
          ],
          speed({ duration: 260, easing: 'ease-out' }),
        )
      },
    ),
  )

  return (
    <div
      class={styles.modal}
      role="dialog"
      aria-modal="true"
      aria-label="Media"
    >
      <div ref={backdrop} class={styles.backdrop} onClick={close} />
      <div
        ref={print}
        class={styles.print}
        style={{
          left: `${frame().left}px`,
          top: `${frame().top}px`,
          width: `${frame().width}px`,
          height: `${frame().height}px`,
          // 4% of the print's own width, as in the gallery (a % would be of
          // the window), so it scales back to exactly the gallery's border.
          padding: `${frame().width * 0.04}px`,
        }}
      >
        <div class={styles.inner}>
          {/* Already loaded in the gallery, so there's a picture straight away. */}
          <img src={item().thumb} alt="" class={styles.media} />
          <Show when={settled()}>
            <Show
              when={item().type === 'video'}
              fallback={
                <img
                  src={item().full}
                  alt=""
                  class={styles.media}
                  classList={{ [styles.loaded]: fullLoaded() }}
                  onLoad={() => setFullLoaded(true)}
                />
              }
            >
              <video
                src={item().full}
                poster={item().thumb}
                autoplay
                loop
                muted
                playsinline
                controls
                class={`${styles.media} ${styles.loaded}`}
              />
            </Show>
          </Show>
        </div>
      </div>
      <button
        ref={closeButton}
        type="button"
        class={`${styles.button} ${styles.close}`}
        onClick={close}
      >
        close
      </button>
      <Show when={props.items.length > 1}>
        <button
          type="button"
          class={`${styles.button} ${styles.previous}`}
          onClick={() => step(-1)}
          aria-label="Previous"
        >
          <img src="/new/back-arrow.svg" alt="" width="28" height="15" />
        </button>
        <button
          type="button"
          class={`${styles.button} ${styles.next}`}
          onClick={() => step(1)}
          aria-label="Next"
        >
          <img
            src="/new/back-arrow.svg"
            alt=""
            width="28"
            height="15"
            class={styles.flip}
          />
        </button>
      </Show>
    </div>
  )
}

const styles = {
  modal: css({
    position: 'fixed',
    inset: 0,
    zIndex: 20,
  }),
  backdrop: css({
    position: 'absolute',
    inset: 0,
    background: 'rgba(255, 255, 255, 0.72)',
    backdropFilter: 'blur(8px)',
  }),
  // The same print as in ScatterGallery: white border, soft shadow.
  print: css({
    position: 'absolute',
    background: 'white',
    boxShadow: OPEN_SHADOW,
    willChange: 'transform',
  }),
  inner: css({
    position: 'relative',
    width: '100%',
    height: '100%',
    background: '#eee',
  }),
  media: css({
    position: 'absolute',
    inset: 0,
    display: 'block',
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    opacity: 0,
    transition: 'opacity 0.3s ease',
    '&:first-child': { opacity: 1 },
  }),
  loaded: css({
    opacity: '1!',
  }),
  button: css({
    position: 'absolute',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '8px 14px',
    background: 'white',
    boxShadow: '4px 4px 0 0px #FF0000',
    fontSize: '16px',
    fontWeight: 500,
    color: 'black',
    cursor: 'pointer',
    '& img': { display: 'block', width: '28px', height: 'auto' },
    _focusVisible: { outline: '2px solid #FF0000', outlineOffset: '4px' },
  }),
  close: css({
    top: '20px',
    right: '26px',
  }),
  previous: css({
    left: '26px',
    top: '50%',
    translate: '0 -50%',
  }),
  next: css({
    right: '26px',
    top: '50%',
    translate: '0 -50%',
  }),
  flip: css({
    transform: 'scaleX(-1)',
  }),
}

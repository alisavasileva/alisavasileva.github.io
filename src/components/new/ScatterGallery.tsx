import {
  Component,
  createMemo,
  createSignal,
  For,
  onCleanup,
  onMount,
  Show,
} from 'solid-js'
import { Portal } from 'solid-js/web'
import { css } from '@style/css'
import { GalleryItem } from '@/data/newGalleries'
import { seededBetween, seededRandom } from '@/utils/seededRandom'
import { MediaModal, MediaOrigin } from './MediaModal'

export interface ScatterSettings {
  /** Space between photos' spots, px: below 0, spots overlap. */
  spacing: number
  /** Longest edge of a photo, px. */
  size: number
  /** 0–1: how many places on the grid are filled; the rest are gaps. */
  density: number
}

export const DefaultScatterSettings: ScatterSettings = {
  // Almost touching: with the nudges, some photos overlap.
  spacing: 4,
  size: 240,
  density: 0.85,
}

interface ScatterGalleryProps {
  items: GalleryItem[]
  settings: ScatterSettings
  class?: string
}

interface Placement {
  x: number
  y: number
  width: number
  height: number
  rotate: number
  /** Stacking order, so it varies which photo lies on top of which. */
  layer: number
}

// Photos laid on a loose grid like prints on a table: each is tilted and
// nudged off its spot, and some spots are left empty. Tilt, nudge and size
// are seeded by the item, and the gaps by the grid spot, so the layout is
// the same on every visit; when the settings or the width change, every
// photo glides to its new place. Clicking one opens it in a MediaModal.
// Videos show their poster frame and a play icon: nothing of the video loads
// until it's opened.
export const ScatterGallery: Component<ScatterGalleryProps> = props => {
  let container!: HTMLUListElement
  // The width photos are laid out in, and where it starts: inside the
  // container's padding.
  const [box, setBox] = createSignal({ width: 0, left: 0 })

  onMount(() => {
    const measure = () => {
      const style = getComputedStyle(container)
      const left = parseFloat(style.paddingLeft)
      const right = parseFloat(style.paddingRight)
      setBox({ width: container.clientWidth - left - right, left })
    }
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    onCleanup(() => observer.disconnect())
  })

  const layout = createMemo(() => scatter(props.items, props.settings, box()))

  // The item open in the modal. Its print in the gallery is hidden meanwhile,
  // as the modal's print stands in for it.
  const [open, setOpen] = createSignal<number>()

  const origin = (index: number): MediaOrigin | undefined => {
    const place = layout().places[index]
    if (!place) return undefined
    const rect = container.getBoundingClientRect()
    return {
      centreX: rect.left + place.x + place.width / 2,
      centreY: rect.top + place.y + place.height / 2,
      width: place.width,
      height: place.height,
      rotate: place.rotate,
    }
  }

  return (
    <ul
      ref={container}
      class={`${styles.gallery} ${props.class ?? ''}`}
      style={{ height: `${layout().height}px` }}
    >
      <For each={props.items}>
        {(item, index) => {
          const place = () => layout().places[index()]
          return (
            <li
              class={styles.item}
              style={{
                width: `${place().width}px`,
                height: `${place().height}px`,
                '--x': `${place().x}px`,
                '--y': `${place().y}px`,
                '--rotate': `${place().rotate}deg`,
                'z-index': place().layer,
                visibility: open() === index() ? 'hidden' : undefined,
              }}
            >
              {/* A real link to the file, so opening it in a new tab works. */}
              <a
                href={item.full}
                target="_blank"
                rel="noopener noreferrer"
                class={styles.photo}
                aria-label={item.type === 'video' ? 'Play video' : 'Open photo'}
                onClick={event => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey) return
                  event.preventDefault()
                  setOpen(index())
                }}
              >
                <img
                  src={item.thumb}
                  srcset={
                    item.type === 'photo'
                      ? `${item.thumb} 600w, ${item.full} 1600w`
                      : undefined
                  }
                  sizes={`${Math.round(place().width)}px`}
                  width={item.width}
                  height={item.height}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  class={styles.media}
                />
                <Show when={item.type === 'video'}>
                  <PlayIcon />
                </Show>
              </a>
            </li>
          )
        }}
      </For>
      <Show when={open() !== undefined}>
        <Portal>
          <MediaModal
            items={props.items}
            index={open()!}
            origin={origin}
            onIndexChange={setOpen}
            onClosed={() => setOpen(undefined)}
          />
        </Portal>
      </Show>
    </ul>
  )
}

const PlayIcon: Component = () => (
  <svg viewBox="0 0 48 48" class={styles.play} aria-hidden="true">
    <circle cx="24" cy="24" r="22" fill="white" />
    <path d="M19 14.5 L35 24 L19 33.5 Z" fill="#FF0000" />
  </svg>
)

function scatter(
  items: GalleryItem[],
  { spacing, size, density }: ScatterSettings,
  { width, left: inset }: { width: number; left: number },
): { places: Placement[]; height: number } {
  if (width === 0) {
    return {
      places: items.map(() => ({
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        rotate: 0,
        layer: 0,
      })),
      height: 0,
    }
  }

  // Spots are the average photo's shape, so at a spacing of 0 the photos
  // all but touch whichever way round most of them are.
  const average = (part: (item: GalleryItem) => number) =>
    items.reduce((sum, item) => sum + part(item), 0) / Math.max(1, items.length)
  const spotWidth =
    size * average(item => Math.min(1, item.width / item.height))
  const spotHeight =
    size * average(item => Math.min(1, item.height / item.width))
  const cellX = spotWidth + spacing
  const cellY = spotHeight + spacing
  const columns = Math.max(1, Math.floor((width + spacing) / cellX))
  // Centre the grid in the width.
  const left = inset + (width - (columns * cellX - spacing)) / 2
  // There's always the odd gap; fewer as density goes up.
  const gapChance = 0.05 + (1 - density) * 0.55
  // How far a photo can wander from its spot.
  const wander = Math.max(0, spacing) * 0.45 + size * 0.06
  const top = Math.max(0, spacing) + wander

  const places: Placement[] = []
  let spot = 0
  for (const item of items) {
    // Skip spots that are gaps (never the very first).
    while (
      spot > 0 &&
      seededRandom(`gap-${spot % columns}-${Math.floor(spot / columns)}`)() <
        gapChance
    ) {
      spot++
    }
    const column = spot % columns
    const row = Math.floor(spot / columns)
    spot++

    const between = seededBetween(item.key)
    const edge = size * between(0.88, 1.08)
    const landscape = item.width >= item.height
    const w = landscape ? edge : (edge * item.width) / item.height
    const h = landscape ? (edge * item.height) / item.width : edge
    places.push({
      x: left + column * cellX + (spotWidth - w) / 2 + between(-wander, wander),
      y: top + row * cellY + (spotHeight - h) / 2 + between(-wander, wander),
      width: w,
      height: h,
      rotate: between(-4, 4),
      layer: Math.floor(between(1, 100)),
    })
  }

  const rows = Math.ceil(spot / columns)
  return { places, height: top + rows * cellY + wander }
}

// A slightly springy ease, so photos overshoot their new place a little.
const GLIDE = '0.7s cubic-bezier(0.34, 1.35, 0.5, 1)'

const styles = {
  gallery: css({
    position: 'relative',
    // Keeps the photos' layers among themselves, under the sliders and back
    // button.
    isolation: 'isolate',
    width: '100%',
    transition: `height ${GLIDE}`,
  }),
  item: css({
    position: 'absolute',
    top: 0,
    left: 0,
    transform: 'translate(var(--x), var(--y)) rotate(var(--rotate))',
    transition: `transform ${GLIDE}, width ${GLIDE}, height ${GLIDE}`,
    _hover: {
      // Above every layer while pointed at.
      zIndex: '200!',
      transform: 'translate(var(--x), var(--y)) rotate(0deg) scale(1.04)',
    },
    _focusWithin: {
      zIndex: '200!',
      transform: 'translate(var(--x), var(--y)) rotate(0deg) scale(1.04)',
    },
  }),
  // A print: white border and a soft shadow.
  photo: css({
    position: 'relative',
    display: 'block',
    width: '100%',
    height: '100%',
    padding: '4%',
    background: 'white',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.16), 0 8px 22px rgba(0, 0, 0, 0.12)',
    _focusVisible: { outline: '2px solid #FF0000', outlineOffset: '3px' },
  }),
  media: css({
    display: 'block',
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    background: '#eee',
  }),
  play: css({
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: '26%',
    maxWidth: '56px',
    minWidth: '30px',
    translate: '-50% -50%',
    filter: 'drop-shadow(0 2px 6px rgba(0, 0, 0, 0.3))',
    transition: 'scale 0.2s ease',
    '*:hover > &': { scale: '1.12' },
  }),
}

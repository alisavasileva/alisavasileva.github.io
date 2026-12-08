import { Component, For } from 'solid-js'
import { A } from '@solidjs/router'
import { css } from '@style/css'
import { BackButton } from '@/components/new/BackButton'
import { Eye } from '@/components/new/Eye'

// /mentoring-and-workshops, laid out like /art-and-craft: the
// handwritten title, then a collage of photo tiles leading to each gallery,
// fitted to the window so the page never scrolls.
//
// From lg up, positions are design px in a 1440-wide frame (header
// included), scaled by --uc to fit both the width and the height left under
// the title. Below lg: the tiles side by side under the title.

interface Tile {
  href: string
  label: string[]
  labelColor: 'white' | 'black'
  image: string
  /** Tile box and label position, in design px. */
  x: number
  y: number
  width: number
  height: number
  labelX: number
  labelY: number
}

// Listed bottom to top, as they overlap.
const TILES: Tile[] = [
  {
    href: '/mentoring-and-workshops/lino-with-classmates',
    label: ['lino with', 'classmates'],
    labelColor: 'black',
    // A carved cat block beside its print.
    image: '/media/workshops/lino-with-classmates/img-2028.jpg',
    x: 430,
    y: 250,
    width: 330,
    height: 440,
    labelX: 404,
    labelY: 270,
  },
  {
    href: '/mentoring-and-workshops/lino-with-friends',
    label: ['lino with', 'friends'],
    labelColor: 'black',
    // A blue bunny printed on a T-shirt.
    image: '/media/workshops/lino-with-friends/img-1674.jpg',
    x: 720,
    y: 460,
    width: 330,
    height: 440,
    labelX: 760,
    labelY: 740,
  },
]

const HEADER = 42
// Bottom of the title, in design px below the header (as on art and craft).
const TITLE_BOTTOM = 130 - HEADER
// The collage's bounding box in design px (tiles, labels and the eye).
const COLLAGE = { left: 404, top: 250, right: 1050, bottom: 900 }
const COLLAGE_W = COLLAGE.right - COLLAGE.left
const COLLAGE_H = COLLAGE.bottom - COLLAGE.top
// Its centre x. A literal: Panda's build-time evaluator joins `a + b / 2`
// as strings inside a template literal.
const COLLAGE_CENTRE_X = 727
const GAP = 24 // px, under the title and at the bottom

const uw = (n: number) => `calc(${n} * var(--uw))`
const uc = (n: number) => `calc(${n} * var(--uc))`

export const NewMentoringPage: Component = () => (
  <main class={styles.main}>
    <h1 class={styles.title}>mentoring and workshops</h1>
    <div class={styles.collage}>
      <For each={TILES}>
        {tile => (
          <figure
            class={styles.tile}
            style={{
              '--x': tile.x - COLLAGE.left,
              '--y': tile.y - COLLAGE.top,
              '--w': tile.width,
              '--h': tile.height,
            }}
          >
            <div class={styles.frame}>
              <img src={tile.image} alt="" class={styles.media} />
            </div>
            <figcaption
              class={styles.label}
              style={{
                color: tile.labelColor,
                'text-shadow': `4px 4px 0px ${tile.labelColor === 'black' ? 'white' : 'black'}`,
                '--lx': tile.labelX - tile.x,
                '--ly': tile.labelY - tile.y,
              }}
            >
              <For each={tile.label}>{line => <span>{line}</span>}</For>
            </figcaption>
            <A
              href={tile.href}
              class={styles.link}
              aria-label={tile.label.join(' ')}
            />
          </figure>
        )}
      </For>
      <Eye size={uc(106)} class={styles.eye} />
    </div>
    <BackButton />
  </main>
)

const styles = {
  main: css({
    animation: 'newFadeIn 0.6s ease both',
    position: 'relative',
    overflow: 'hidden',
    height: 'calc(100dvh - 42px)',
    // --uw is measured against this box, so the layout fits its width.
    containerType: 'inline-size',
    '--title-h': '88px',
    lg: {
      '--uw': 'calc(100cqw / 1440)',
      '--title-h': uw(TITLE_BOTTOM),
      // Height left for the collage under the title.
      '--avail': `calc(100dvh - ${HEADER}px - var(--title-h) - ${GAP * 2}px)`,
      '--uc': `min(var(--uw), calc(var(--avail) / ${COLLAGE_H}))`,
    },
  }),
  // As on art and craft.
  title: css({
    position: 'absolute',
    left: '16px',
    top: '12px',
    fontFamily: 'Koza, cursive',
    // As in NewHeader: Figma's "Regular" is wdth 0.
    fontVariationSettings: '"wdth" 0',
    fontWeight: 400,
    lineHeight: 'normal',
    color: '#FF0000',
    whiteSpace: 'nowrap',
    // Fits a phone's width on one line.
    fontSize: 'min(36px, 8.4vw)',
    lg: {
      left: uw(100),
      top: uw(61 - HEADER),
      height: uw(69),
      display: 'flex',
      alignItems: 'center',
      fontSize: uw(66.909),
    },
  }),
  collage: css({
    // Below lg: the tiles side by side, clear of the back button.
    position: 'absolute',
    left: '16px',
    right: '16px',
    top: 'var(--title-h)',
    bottom: '84px',
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '12px',
    lg: {
      display: 'block',
      right: 'auto',
      bottom: 'auto',
      width: uc(COLLAGE_W),
      height: uc(COLLAGE_H),
      // Same horizontal centre as the design; centred in the height left.
      left: `calc(${COLLAGE_CENTRE_X} * var(--uw) - ${COLLAGE_W / 2} * var(--uc))`,
      top: `calc(var(--title-h) + ${GAP}px + (var(--avail) - ${COLLAGE_H} * var(--uc)) / 2)`,
    },
  }),
  tile: css({
    position: 'relative',
    minHeight: 0,
    lg: {
      position: 'absolute',
      left: 'calc(var(--x) * var(--uc))',
      top: 'calc(var(--y) * var(--uc))',
      width: 'calc(var(--w) * var(--uc))',
      height: 'calc(var(--h) * var(--uc))',
    },
  }),
  // Covers the whole tile, label included.
  link: css({
    position: 'absolute',
    inset: 0,
    zIndex: 3,
    _focusVisible: { outline: '2px solid #FF0000', outlineOffset: '4px' },
  }),
  frame: css({
    position: 'absolute',
    inset: 0,
    overflow: 'hidden',
    background: '#ddd',
  }),
  media: css({
    display: 'block',
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  }),
  label: css({
    position: 'absolute',
    // Above every tile's photo, so labels can overhang their neighbours.
    zIndex: 1,
    display: 'flex',
    flexDirection: 'column',
    fontFamily: 'Inter, sans-serif',
    fontWeight: 700,
    lineHeight: 'normal',
    whiteSpace: 'nowrap',
    left: '10px',
    top: '6px',
    fontSize: '24px',
    lg: {
      left: 'calc(var(--lx) * var(--uc))',
      top: 'calc(var(--ly) * var(--uc))',
      fontSize: uc(56),
    },
  }),
  eye: css({
    display: 'none!',
    lg: {
      display: 'block!',
      position: 'absolute!',
      zIndex: 2,
      left: uc(600 - COLLAGE.left),
      top: uc(740 - COLLAGE.top),
    },
  }),
}

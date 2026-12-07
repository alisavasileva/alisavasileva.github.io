import { Component, For } from 'solid-js'
import { A } from '@solidjs/router'
import { css } from '@style/css'
import { BackButton } from '@/components/new/BackButton'
import { Eye } from '@/components/new/Eye'
import { ArtAndCraftTile, ArtAndCraftTiles } from '@/data/newArtAndCraft'

// /new/art-and-craft, from the Figma frame "portfolio 27_art and craft",
// fitted to the window so the page never scrolls.
//
// From lg up: the title sits where the design has it (design px × --uw,
// 1/1440 of the page width); the back button is the standard one, bottom left. The collage of tiles is moved up to
// just under the title and scaled (--uc) to fit the height left, around the
// same horizontal centre as in the design.
// Below lg: the tiles fill a 2×2 grid under the title.
// Rendered inside NewLayout, over the washed-out background.

const HEADER = 42
// Bottom of the title, in design px below the header.
const TITLE_BOTTOM = 130 - HEADER
// The collage's bounding box in the design (tiles, labels and the eye).
const COLLAGE = { left: 357, top: 278, right: 1249, bottom: 1099 }
const COLLAGE_W = COLLAGE.right - COLLAGE.left
const COLLAGE_H = COLLAGE.bottom - COLLAGE.top
// Its centre x. A literal: Panda's build-time evaluator joins `a + b / 2`
// as strings inside a template literal.
const COLLAGE_CENTRE_X = 803
const GAP = 24 // px, under the title and at the bottom

const uw = (n: number) => `calc(${n} * var(--uw))`
const uc = (n: number) => `calc(${n} * var(--uc))`

export const NewArtAndCraftPage: Component = () => (
  <main class={styles.main}>
    <h1 class={styles.title}>art and craft</h1>
    <div class={styles.collage}>
      <For each={ArtAndCraftTiles}>{tile => <Tile tile={tile} />}</For>
      <Eye size={uc(106)} class={styles.eye} />
    </div>
    <BackButton />
  </main>
)

const Tile: Component<{ tile: ArtAndCraftTile }> = props => {
  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches
  const crop = () => `${props.tile.crop.x} ${props.tile.crop.y}`

  return (
    <figure
      class={styles.tile}
      style={{
        '--x': props.tile.x - COLLAGE.left,
        '--y': props.tile.y - COLLAGE.top,
        '--w': props.tile.width,
        '--h': props.tile.height,
      }}
    >
      <div class={styles.frame}>
        <video
          class={styles.media}
          style={{
            'object-position': crop(),
            'transform-origin': crop(),
            '--zoom': props.tile.crop.zoom,
          }}
          poster={props.tile.poster}
          muted
          loop
          playsinline
          autoplay={!reducedMotion}
          preload={reducedMotion ? 'none' : 'auto'}
          aria-hidden="true"
        >
          <source src={props.tile.video.webm} type="video/webm" />
          <source src={props.tile.video.mp4} type="video/mp4" />
        </video>
      </div>
      <figcaption
        class={styles.label}
        style={{
          color: props.tile.labelColor,
          'text-shadow': `4px 4px 0px ${props.tile.labelColor === 'black' ? 'white' : 'black'}`,
          '--lx': props.tile.labelX - props.tile.x,
          '--ly': props.tile.labelY - props.tile.y,
        }}
      >
        <For each={props.tile.label}>{line => <span>{line}</span>}</For>
      </figcaption>
      <A
        href={props.tile.href}
        class={styles.link}
        aria-label={props.tile.label.join(' ')}
      />
    </figure>
  )
}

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
    fontSize: '44px',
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
    // Below lg: a 2×2 grid filling the space under the title.
    position: 'absolute',
    left: '16px',
    right: '16px',
    top: 'var(--title-h)',
    // Clear of the back button.
    bottom: '84px',
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gridTemplateRows: '1fr 1fr',
    gap: '12px',
    lg: {
      display: 'block',
      right: 'auto',
      bottom: 'auto',
      width: uc(COLLAGE_W),
      height: uc(COLLAGE_H),
      // Same horizontal centre as the design; centred in the height left.
      left: `calc(${COLLAGE_CENTRE_X} * var(--uw) - ${COLLAGE_W} * var(--uc) / 2)`,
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
    lg: { transform: 'scale(var(--zoom))' },
  }),
  label: css({
    position: 'absolute',
    // Above every tile's video, so labels can overhang their neighbours.
    zIndex: 1,
    display: 'flex',
    flexDirection: 'column',
    fontFamily: 'Inter, sans-serif',
    fontWeight: 700,
    lineHeight: 'normal',
    whiteSpace: 'nowrap',
    left: '10px',
    top: '6px',
    fontSize: '28px',
    lg: {
      left: 'calc(var(--lx) * var(--uc))',
      top: 'calc(var(--ly) * var(--uc))',
      fontSize: uc(62.53),
    },
  }),
  eye: css({
    display: 'none!',
    lg: {
      display: 'block!',
      position: 'absolute!',
      zIndex: 2,
      left: uc(674 - COLLAGE.left),
      top: uc(762 - COLLAGE.top),
    },
  }),
}

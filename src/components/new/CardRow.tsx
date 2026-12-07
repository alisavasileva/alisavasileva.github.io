import {
  Component,
  createSignal,
  JSX,
  onCleanup,
  ParentComponent,
  Show,
} from 'solid-js'
import { css } from '@style/css'
import { seededBetween } from '@/utils/seededRandom'
import { cutBottomPolygon, CutShape } from './CutShape'

// One horizontal row of cards, as on /new/writings and /new/projects: it fills
// the page under the title down to the bottom (its scrollbar flush with it),
// the cards centred in it, each at a slight random tilt and offset seeded by
// the card. The cards are sized so a whole number fit plus part of the next,
// so a cut-off card shows the row scrolls; a mouse wheel scrolls it sideways.
//
//   <CardRow onScrollbarChange={...}>
//     <CardRowItem seed={url}><RowCard ... /></CardRowItem>
//     <CardRowItem seed={...} narrow><RowMoreCard ... /></CardRowItem>
//   </CardRow>

interface CardRowProps {
  /** The height of the row's scrollbar, e.g. to lift the back button. */
  onScrollbarChange?: (height: number) => void
}

export const CardRow: ParentComponent<CardRowProps> = props => {
  const [layout, setLayout] = createSignal<RowLayout>()

  // Re-fit the cards whenever the row changes size.
  let observer: ResizeObserver | undefined
  onCleanup(() => observer?.disconnect())
  const observeRow = (row: HTMLUListElement) => {
    observer?.disconnect()
    observer = new ResizeObserver(() => {
      const next = fitCards(row)
      setLayout(next)
      props.onScrollbarChange?.(next.scrollbar)
    })
    observer.observe(row)
  }

  // Mouse wheels only scroll vertically: turn that into sideways scrolling.
  const onWheel: JSX.EventHandler<HTMLUListElement, WheelEvent> = event => {
    if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
    const row = event.currentTarget
    if (row.scrollWidth <= row.clientWidth) return
    event.preventDefault()
    row.scrollLeft += event.deltaY
  }

  return (
    <ul
      ref={observeRow}
      class={styles.row}
      style={
        layout() && {
          '--card-width': `${layout()!.cardWidth}px`,
          '--gap': `${layout()!.gap}px`,
        }
      }
      onWheel={onWheel}
    >
      {props.children}
    </ul>
  )
}

/** A card's place in a CardRow. `narrow` for a smaller end card. */
export const CardRowItem: ParentComponent<{
  seed: string
  narrow?: boolean
}> = props => (
  <li
    class={`${styles.item} ${props.narrow ? styles.narrowItem : ''}`}
    style={scatter(props.seed)}
  >
    {props.children}
  </li>
)

interface RowCardProps {
  href: string
  image?: string
  imageAlt?: string
  /** A small line above the title, e.g. a date. */
  meta?: JSX.Element
  title: string
  description: string
  /** The red call to action at the bottom, e.g. "Read on Substack". */
  linkLabel: string
}

/**
 * A white card linking out: image, title, description and a red link, cut to
 * a slightly irregular polygon seeded by its link (see CutShape).
 */
export const RowCard: Component<RowCardProps> = props => (
  <CutShape seed={props.href}>
    <a
      href={props.href}
      target="_blank"
      rel="noopener noreferrer"
      class={styles.card}
    >
      <Show when={props.image}>
        <img
          src={props.image}
          alt={props.imageAlt ?? ''}
          loading="lazy"
          class={styles.image}
          style={{ 'clip-path': cutBottomPolygon(props.href) }}
        />
      </Show>
      <div class={styles.body}>
        <Show when={props.meta}>
          <span class={styles.meta}>{props.meta}</span>
        </Show>
        <h2 class={styles.name}>{props.title}</h2>
        <p class={styles.description}>{props.description}</p>
        <span class={styles.link}>{props.linkLabel} ↗</span>
      </div>
    </a>
  </CutShape>
)

/** The handwritten note at the end of a row, e.g. "read more on substack". */
export const RowMoreCard: Component<{ href: string; text: string }> = props => (
  <CutShape seed={props.href}>
    <a
      href={props.href}
      target="_blank"
      rel="noopener noreferrer"
      class={styles.more}
    >
      <span class={styles.moreText}>{props.text}</span>
      <img
        src="/new/arrow.svg"
        alt=""
        width="26.3469"
        height="23.2846"
        class={styles.moreArrow}
      />
    </a>
  </CutShape>
)

// A small random tilt and nudge per card, as CSS variables the card's
// transform reads, so hover can straighten it.
function scatter(seed: string): JSX.CSSProperties {
  const between = seededBetween(seed)
  return {
    '--rotate': `${between(-4, 4).toFixed(2)}deg`,
    '--x': `${between(-10, 10).toFixed(1)}px`,
    '--y': `${between(-28, 28).toFixed(1)}px`,
  }
}

interface RowLayout {
  cardWidth: number
  gap: number
  /** Height of the row's scrollbar. */
  scrollbar: number
}

const TARGET_CARD_WIDTH = 450
const MIN_CARD_WIDTH = 240
// How much of the next card shows at the right edge, as a share of a card.
const PEEK = 0.4
// A card's height as a share of its width, its text scaling with it (see
// styles.item), plus room for the tilt and the vertical nudge.
const CARD_HEIGHT_RATIO = 1.26
const NUDGE = 56

// Sizes the cards so a whole number of them fit in the row plus part of the
// next one, whatever the window width: a card cut off at the edge shows the
// row scrolls sideways. On short windows the cards shrink to fit the height.
function fitCards(row: HTMLUListElement): RowLayout {
  const style = getComputedStyle(row)
  const visible = row.clientWidth - parseFloat(style.paddingLeft)
  const height =
    row.clientHeight -
    parseFloat(style.paddingTop) -
    parseFloat(style.paddingBottom)
  const maxWidth = Math.max(
    MIN_CARD_WIDTH,
    Math.min(TARGET_CARD_WIDTH, (height - NUDGE) / CARD_HEIGHT_RATIO),
  )
  const gap = Math.min(40, Math.max(20, row.clientWidth * 0.028))
  const widthFor = (whole: number) => (visible - whole * gap) / (whole + PEEK)

  let whole = Math.max(1, Math.round(visible / (maxWidth + gap) - PEEK))
  while (widthFor(whole) > maxWidth) whole++
  return {
    cardWidth: widthFor(whole),
    gap,
    scrollbar: row.offsetHeight - row.clientHeight,
  }
}

const styles = {
  row: css({
    flex: 1,
    minHeight: 0,
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--gap, 40px)',
    overflowX: 'auto',
    overflowY: 'hidden',
    // The row runs to the bottom of the page, so its scrollbar sits flush
    // with it. The bottom padding keeps the cards clear of the back button.
    padding: '48px 26px 80px',
    overscrollBehaviorX: 'contain',
    scrollbarWidth: 'thin',
    // Keeps the trailing padding, which flex rows drop when they overflow.
    _after: {
      content: '""',
      flex: '0 0 1px',
      alignSelf: 'stretch',
    },
  }),
  item: css({
    flex: '0 0 var(--card-width, min(450px, 78vw))',
    // Text and spacing inside are sized in cqw, so they scale with the card
    // (the px values below are for a 300px card).
    containerType: 'inline-size',
    transform: 'translate(var(--x), var(--y)) rotate(var(--rotate))',
    transition: 'transform 0.25s ease',
    _hover: {
      zIndex: 1,
      transform: 'translate(var(--x), var(--y)) rotate(0deg) scale(1.03)',
    },
    _focusWithin: {
      zIndex: 1,
      transform: 'translate(var(--x), var(--y)) rotate(0deg) scale(1.03)',
    },
  }),
  narrowItem: css({
    flexBasis: 'calc(var(--card-width, min(450px, 78vw)) * 0.6)',
  }),
  card: css({
    display: 'flex',
    flexDirection: 'column',
    background: 'white',
    overflow: 'hidden',
    _focusVisible: { outline: 'none' },
  }),
  image: css({
    display: 'block',
    width: '100%',
    height: 'auto',
    aspectRatio: '16 / 9',
    objectFit: 'cover',
  }),
  body: css({
    display: 'flex',
    flexDirection: 'column',
    gap: 'max(8px, 2.667cqw)',
    // Wider at the sides and bottom than CutShape's cut (CUT_X, CUT_Y), so
    // the text is never cut.
    padding: 'max(14px, 5.333cqw) max(36px, 12cqw) max(36px, 12cqw)',
  }),
  meta: css({
    fontSize: 'max(13px, 4.667cqw)',
    opacity: 0.6,
  }),
  name: css({
    fontSize: 'max(18px, 6.667cqw)',
    fontWeight: 700,
  }),
  description: css({
    fontSize: 'max(15px, 5.333cqw)',
    lineHeight: '1.4',
  }),
  link: css({
    paddingTop: 'max(4px, 1.333cqw)',
    fontSize: 'max(13px, 4.667cqw)',
    fontWeight: 700,
    color: '#FF0000',
  }),
  more: css({
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '6cqw',
    // Clear of CutShape's cut on every side.
    padding: '16cqw 14cqw',
    background: 'white',
    textAlign: 'center',
    _focusVisible: { outline: 'none' },
  }),
  moreText: css({
    fontFamily: 'Koza, cursive',
    // As in NewHeader: Figma's "Regular" is wdth 0.
    fontVariationSettings: '"wdth" 0',
    fontSize: 'max(26px, 13cqw)',
    lineHeight: 1.1,
    color: '#FF0000',
  }),
  moreArrow: css({
    width: 'max(30px, 16cqw)',
    height: 'auto',
  }),
}

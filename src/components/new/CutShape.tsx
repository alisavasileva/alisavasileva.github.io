import { ParentComponent } from 'solid-js'
import { css } from '@style/css'
import { seededRandom } from '@/utils/seededRandom'

interface CutShapeProps {
  /** Seeds the shape, so the same thing is always cut the same way. */
  seed: string
  class?: string
}

/**
 * Cuts its content to a polygon close to its rectangle but a little off
 * (5 or 7 points, see cutPolygon), with solid shadows that follow the cut:
 * black to the bottom right, red to the top left. The cut stays within
 * CUT_X / CUT_Y of each side, so content with at least that much padding is
 * never cut into.
 *
 *   <CutShape seed={url}><a class="white card">…</a></CutShape>
 */
export const CutShape: ParentComponent<CutShapeProps> = props => (
  // The shadow is a drop-shadow on this wrapper, as the cut would clip a
  // box-shadow (or outline) on the shape itself.
  <div class={`${styles.shadow} ${props.class ?? ''}`}>
    <div class={styles.shape} style={{ 'clip-path': cutPolygon(props.seed) }}>
      {props.children}
    </div>
  </div>
)

// How far the cut may come in from each side, as a % of the width (left and
// right) and height (top and bottom). Content needs at least this much
// padding to stay uncut.
export const CUT_X = 11
export const CUT_Y = 8

/**
 * A CSS polygon() close to a rectangle but a little off: its four corners
 * pulled in a little, and one or three more points on its edges, some flush
 * with the edge and some pulled in, so it has 5 or 7 points.
 */
export function cutPolygon(seed: string): string {
  const random = seededRandom(`${seed}-cut`)
  const between = (min: number, max: number) => min + random() * (max - min)
  // Corners come in by a clear amount (never nearly flush), each by a
  // different amount, so every edge visibly slants.
  const inX = () => between(0.2, 1) * CUT_X
  const inY = () => between(0.2, 1) * CUT_Y
  const flushOrInX = () => (random() < 0.4 ? 0 : inX())
  const flushOrInY = () => (random() < 0.4 ? 0 : inY())
  const along = () => between(25, 75)

  // Which edges get an extra point: 0 top, 1 right, 2 bottom, 3 left.
  const extra = random() < 0.5 ? 1 : 3
  const edges = [0, 1, 2, 3].sort(() => random() - 0.5).slice(0, extra)

  // Clockwise from the top left corner.
  const points: [number, number][] = [[inX(), inY()]]
  if (edges.includes(0)) points.push([along(), flushOrInY()])
  points.push([100 - inX(), inY()])
  if (edges.includes(1)) points.push([100 - flushOrInX(), along()])
  points.push([100 - inX(), 100 - inY()])
  if (edges.includes(2)) points.push([100 - along(), 100 - flushOrInY()])
  points.push([inX(), 100 - inY()])
  if (edges.includes(3)) points.push([flushOrInX(), 100 - along()])

  const list = points.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`)
  return `polygon(${list.join(', ')})`
}

/**
 * A CSS polygon() for an image whose bottom edge is cut at an angle: each
 * bottom corner comes up by a different amount, and sometimes the edge
 * also turns a corner up into the image partway along.
 */
export function cutBottomPolygon(seed: string): string {
  const random = seededRandom(`${seed}-bottom`)
  const between = (min: number, max: number) => min + random() * (max - min)
  // One side comes up a lot and the other a little, so it clearly slants.
  const steep = between(12, 24)
  const shallow = between(0, 6)
  const [left, right] = random() < 0.5 ? [steep, shallow] : [shallow, steep]
  const points: [number, number][] = [
    [0, 0],
    [100, 0],
    [100, 100 - right],
  ]
  if (random() < 0.5) {
    // A corner pointing in, above the line between the two bottom corners.
    const x = between(30, 70)
    const lineAtX = left + ((right - left) * x) / 100
    points.push([x, 100 - lineAtX - between(8, 16)])
  }
  points.push([0, 100 - left])
  const list = points.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`)
  return `polygon(${list.join(', ')})`
}

const styles = {
  shadow: css({
    // Black to the bottom right, red to the top left. Each drop-shadow also
    // shadows the ones before it, but the red copy of the black lands right
    // behind the shape, so it's hidden.
    filter: 'drop-shadow(4px 4px 0 black) drop-shadow(-4px -4px 0 #FF0000)',
    _focusWithin: {
      outline: '2px solid #FF0000',
      outlineOffset: '6px',
    },
  }),
  shape: css({
    '& :focus-visible': { outline: 'none' },
  }),
}
